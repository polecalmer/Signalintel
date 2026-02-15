import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { fetchPolymarketSports, fetchPolymarketMarketById, fetchPriceHistory } from "./polymarket";
import { fetchFPLLeague, fetchFPLPlayers, fetchFPLIntelligence, fetchFPLTeam, fetchFPLResearch, fetchSquadImpact } from "./fpl";
import { fetchSimulations } from "./simulations";
import { computeEdgeSignals } from "./edge-engine";
import {
  streamScoutResponse,
} from "./scout";
import { trackVisitor, heartbeat, getStatus } from "./status";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.get("/api/players", async (_req, res) => {
    const allPlayers = await storage.getPlayers();
    res.json(allPlayers);
  });

  app.get("/api/players/:id", async (req, res) => {
    const player = await storage.getPlayer(req.params.id);
    if (!player) return res.status(404).json({ message: "Player not found" });
    res.json(player);
  });

  app.get("/api/fixtures", async (req, res) => {
    const gw = req.query.gameweek ? parseInt(req.query.gameweek as string) : undefined;
    const allFixtures = await storage.getFixtures(gw);
    res.json(allFixtures);
  });

  app.get("/api/markets", async (req, res) => {
    const category = req.query.category as string | undefined;
    const markets = await fetchPolymarketSports();

    if (markets.length === 0) {
      console.warn("[markets] Polymarket returned empty");
      return res.json([]);
    }

    const filtered = category
      ? markets.filter(m => m.category === category)
      : markets;

    res.json(filtered);
  });

  app.get("/api/markets/:id", async (req, res) => {
    try {
      const market = await fetchPolymarketMarketById(req.params.id);
      if (market) return res.json(market);
    } catch (error) {
      console.error("[markets] Error fetching market by id:", error);
    }

    return res.status(404).json({ message: "Market not found" });
  });

  app.get("/api/markets/:id/orders", async (req, res) => {
    const allOrders = await storage.getOrders(req.params.id);
    res.json(allOrders);
  });

  app.get("/api/markets/:id/price-history", async (req, res) => {
    try {
      const interval = (req.query.interval as string) || "1D";
      const history = await fetchPriceHistory(req.params.id, interval);
      res.json(history);
    } catch (error: any) {
      console.error("[markets] Error fetching price history:", error.message);
      res.status(500).json({ message: "Failed to fetch price history" });
    }
  });

  app.post("/api/markets/:id/analysis", async (req, res) => {
    try {
      const market = await fetchPolymarketMarketById(req.params.id);
      if (!market) return res.status(404).json({ message: "Market not found" });

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders();
      res.write(": ping\n\n");

      const yesPercent = market.yes_price;
      const noPercent = market.no_price;

      const marketPrompt = `Evaluate whether this prediction market is accurately priced. You MUST call tools first, then ONLY cite data that appears in tool results.

REQUIRED DATA GATHERING (call ALL relevant tools):
1. get_standings_results — league table position, form, points, goal difference
2. get_fixture_difficulty — upcoming fixture schedule and difficulty ratings
3. get_prediction_markets — cross-reference with other related markets
4. get_player_stats — key players' form, fitness, and availability (search for 2-3 star players on the relevant team)
5. get_injury_news — check for injuries/suspensions affecting the team
6. get_gw_projections — projected performance data if available
7. get_dgw_bgw_intel — check for double/blank gameweek impacts

MARKET DETAILS:
- Name: ${market.name}
- Event: ${market.event_title || "N/A"}
- Current YES Price: ${yesPercent}% (implied probability)
- Current NO Price: ${noPercent}%
- Volume: $${(market.volume || 0).toLocaleString()}
- 24h Change: ${market.change_pct || "0%"}
- End Date: ${market.end_date || "N/A"}
- Description: ${market.description || "N/A"}

ANTI-HALLUCINATION RULES (CRITICAL — violations will be flagged):
- You may ONLY cite statistics, numbers, standings positions, points totals, goal differences, form ratings, and player data that appear VERBATIM in your tool results.
- If a tool did not return a specific number, DO NOT invent it. Say "data unavailable" instead.
- DO NOT fabricate win/loss records, historical stats, or match results that were not in tool output.
- DO NOT use phrases like "historically tend to", "traditionally strong", "known for being" — these are narrative fabrication.
- Every number you cite must have a source in your tool data. If you cannot trace a stat back to a tool result, delete it.

OUTPUT FORMAT (strict — no deviations):
- Start IMMEDIATELY with **VERDICT:** — no preamble, no "let me gather data", no thinking out loud, no "here's my analysis". Your very first words must be the verdict.
- **VERDICT** (one line: FAIRLY PRICED / YES OVERPRICED / YES UNDERPRICED / NO OVERPRICED / NO UNDERPRICED)
- **KEY STATS** (bullet points — ONLY stats from tool results)
- **ANALYSIS** (2-3 short paragraphs cross-referencing tool data)
- **FAIR VALUE ESTIMATE** (probability range with reasoning)
- Max 400 words. Bloomberg terminal tone. Do NOT output anything before the verdict.`;

      let ended = false;
      const safeEnd = () => {
        if (!ended) { ended = true; try { res.end(); } catch {} }
      };

      await streamScoutResponse(
        0,
        marketPrompt,
        (text) => {
          if (!ended) {
            try { res.write(`data: ${JSON.stringify({ type: "chunk", text })}\n\n`); } catch {}
          }
        },
        (fullText) => {
          if (!ended) {
            try { res.write(`data: ${JSON.stringify({ type: "done", text: fullText })}\n\n`); } catch {}
          }
          safeEnd();
        },
        (error) => {
          if (!ended) {
            try { res.write(`data: ${JSON.stringify({ type: "error", error })}\n\n`); } catch {}
          }
          safeEnd();
        }
      );
      safeEnd();
    } catch (error: any) {
      console.error("[market-analysis] Error:", error.message);
      if (!res.headersSent) {
        res.status(500).json({ message: "Failed to generate analysis" });
      } else {
        try {
          res.write(`data: ${JSON.stringify({ type: "error", error: error.message || "Analysis failed" })}\n\n`);
          res.end();
        } catch {}
      }
    }
  });

  app.get("/api/simulations", async (_req, res) => {
    try {
      const data = await fetchSimulations();
      res.json(data);
    } catch (error: any) {
      console.error("[simulations] Error:", error.message);
      res.status(500).json({ message: "Failed to run simulations" });
    }
  });

  app.get("/api/edge-signals", async (_req, res) => {
    try {
      const signals = await computeEdgeSignals();
      res.json(signals);
    } catch (error: any) {
      console.error("[edge] Error computing edge signals:", error.message);
      res.status(500).json({ message: "Failed to compute edge signals" });
    }
  });

  app.get("/api/trades", async (req, res) => {
    const userId = req.query.userId as string | undefined;
    const allTrades = await storage.getTrades(userId);
    res.json(allTrades);
  });

  app.post("/api/trades", async (req, res) => {
    try {
      const trade = await storage.createTrade(req.body);
      res.status(201).json(trade);
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  app.get("/api/positions", async (req, res) => {
    const userId = req.query.userId as string;
    if (!userId) return res.status(400).json({ message: "userId is required" });
    const allPositions = await storage.getPositions(userId);
    res.json(allPositions);
  });

  app.get("/api/fpl/players", async (_req, res) => {
    try {
      const data = await fetchFPLPlayers();
      res.json(data);
    } catch (error: any) {
      console.error("[fpl] Error fetching players:", error.message);
      res.status(500).json({ message: "Failed to fetch FPL player data" });
    }
  });

  app.get("/api/fpl/league/:id", async (req, res) => {
    try {
      const leagueId = parseInt(req.params.id);
      if (isNaN(leagueId)) return res.status(400).json({ message: "Invalid league ID" });
      const data = await fetchFPLLeague(leagueId);
      res.json(data);
    } catch (error: any) {
      console.error("[fpl] Error fetching league:", error.message);
      res.status(500).json({ message: "Failed to fetch FPL league data" });
    }
  });

  app.get("/api/fpl/team/:id", async (req, res) => {
    try {
      const teamId = parseInt(req.params.id);
      if (isNaN(teamId) || teamId < 1) return res.status(400).json({ message: "Invalid team ID" });
      const data = await fetchFPLTeam(teamId);
      res.json(data);
    } catch (error: any) {
      console.error("[fpl] Error fetching team:", error.message);
      if (error.message.includes("not found")) {
        return res.status(404).json({ message: "FPL team not found. Please check your Team ID." });
      }
      res.status(500).json({ message: "Failed to fetch FPL team data" });
    }
  });

  app.get("/api/fpl/intelligence", async (_req, res) => {
    try {
      const data = await fetchFPLIntelligence();
      res.json(data);
    } catch (error: any) {
      console.error("[fpl] Error fetching intelligence:", error.message);
      res.status(500).json({ message: "Failed to fetch FPL intelligence feed" });
    }
  });

  app.get("/api/fpl/research", async (_req, res) => {
    try {
      const data = await fetchFPLResearch();
      res.json(data);
    } catch (error: any) {
      console.error("[fpl] Error fetching research:", error.message);
      res.status(500).json({ message: "Failed to fetch research data" });
    }
  });

  app.get("/api/fpl/squad-impact/:teamId", async (req, res) => {
    try {
      const teamId = parseInt(req.params.teamId);
      if (isNaN(teamId) || teamId < 1) return res.status(400).json({ message: "Invalid team ID" });
      const data = await fetchSquadImpact(teamId);
      res.json(data);
    } catch (error: any) {
      console.error("[fpl] Error fetching squad impact:", error.message);
      res.status(500).json({ message: "Failed to fetch squad impact data" });
    }
  });

  app.get("/api/fpl/scout-prompts", async (req, res) => {
    try {
      const teamId = req.query.teamId ? parseInt(req.query.teamId as string) : undefined;
      const { generateScoutPrompts } = await import("./fpl");
      const prompts = await generateScoutPrompts(teamId && !isNaN(teamId) ? teamId : undefined);
      res.json({ prompts });
    } catch (error: any) {
      console.error("[fpl] Error generating scout prompts:", error.message);
      res.json({ prompts: [
        "Which prediction markets have edge right now?",
        "Best differentials under 10% ownership to target?",
        "Compare the top premium midfielders for the next 3 GWs",
        "Build me a wildcard team for the next 5 GWs",
      ]});
    }
  });

  app.get("/api/opta/status", async (_req, res) => {
    const { isOptaEnabled } = await import("./opta");
    res.json({ enabled: isOptaEnabled(), message: isOptaEnabled() ? "Opta API connected" : "Opta API key not configured — using FPL API data only" });
  });


  app.post("/api/scout/execute-trade", async (req, res) => {
    try {
      const { market_name, side, amount, edge, confidence, source_conversation_id } = req.body;
      if (!market_name || !side || !amount) {
        return res.status(400).json({ message: "market_name, side, and amount are required" });
      }

      const amountNum = parseFloat(amount);
      if (isNaN(amountNum) || amountNum <= 0) {
        return res.status(400).json({ message: "Amount must be a positive number" });
      }

      const price = side === "yes" ? 0.5 : 0.5;

      const marketSearch = market_name.toLowerCase();
      const allMarkets = await storage.getMarkets();
      let matchedMarket = allMarkets.find(m => m.name.toLowerCase().includes(marketSearch));

      let marketId: string;
      if (matchedMarket) {
        marketId = matchedMarket.id;
      } else {
        const newMarket = await storage.createMarket({
          name: market_name,
          category: "scout",
          volume: 0,
          change_pct: edge || "+0%",
          status: "active",
          yes_price: 0.5,
          no_price: 0.5,
          created_at: new Date(),
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        });
        marketId = newMarket.id;
      }

      const existingUser = await storage.getUserByUsername("scout-trader");
      let userId: string;
      if (!existingUser) {
        const created = await storage.createUser({ username: "scout-trader", password: crypto.randomUUID() });
        userId = created.id;
      } else {
        userId = existingUser.id;
      }

      const trade = await storage.createTrade({
        user_id: userId,
        market_id: marketId,
        side: side,
        type: "market",
        price: price,
        amount: Math.round(amountNum),
        total: amountNum * price,
        created_at: new Date(),
      });

      const estPayout = side === "yes"
        ? amountNum / price
        : amountNum / (1 - price);

      res.status(201).json({
        trade,
        market_name,
        side,
        amount: amountNum,
        edge: edge || null,
        confidence: confidence || null,
        est_payout: parseFloat(estPayout.toFixed(2)),
        source: source_conversation_id ? `scout:${source_conversation_id}` : "scout",
      });
    } catch (error: any) {
      console.error("[scout-trade] Error:", error.message);
      res.status(500).json({ message: "Failed to execute trade" });
    }
  });

  app.post("/api/scout/quick-rec", async (req, res) => {
    try {
      const { playerName, teamShort, position, price } = req.body;
      if (!playerName) return res.status(400).json({ message: "playerName required" });

      const recPrompt = `${playerName} (${teamShort || "unknown"}, ${position || "unknown"}, £${price || "6.0"}m) is injured or doubtful. Give a brief, punchy replacement recommendation with 2-3 top picks at similar price and SAME position. Use get_player_stats and get_injury_news tools to verify data. Keep it under 150 words. No markdown headers. Use player surnames only. Bloomberg terminal tone.`;

      let fullText = "";
      await streamScoutResponse(
        0,
        recPrompt,
        (text) => { fullText += text; },
        (finalText) => { fullText = finalText; },
        (error) => { fullText = `Scout is busy right now. Try the full Scout chat for detailed analysis. (${error})`; }
      );

      res.json({ recommendation: fullText });
    } catch (error: any) {
      console.error("[quick-rec] Error:", error.message);
      res.status(500).json({ message: "Failed to get recommendation" });
    }
  });

  app.post("/api/scout/chat", async (req, res) => {
    try {
      const { content, teamId, images, history } = req.body;
      const hasImages = Array.isArray(images) && images.length > 0;
      if (!content?.trim() && !hasImages) return res.status(400).json({ message: "Content or image required" });

      const parsedTeamId = teamId ? parseInt(teamId) : undefined;
      const validatedImages = hasImages
        ? images.filter((img: any) => img.data && img.mediaType).slice(0, 5)
        : undefined;
      const clientHistory = Array.isArray(history) ? history : [];

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      await streamScoutResponse(
        0,
        content || "",
        (text) => res.write(`data: ${JSON.stringify({ type: "chunk", text })}\n\n`),
        (fullText) => {
          res.write(`data: ${JSON.stringify({ type: "done", text: fullText })}\n\n`);
          res.end();
        },
        (error) => {
          res.write(`data: ${JSON.stringify({ type: "error", text: error })}\n\n`);
          res.end();
        },
        parsedTeamId && !isNaN(parsedTeamId) ? parsedTeamId : undefined,
        validatedImages,
        clientHistory
      );
    } catch (error: any) {
      if (!res.headersSent) {
        res.status(500).json({ message: "Failed to process chat" });
      }
    }
  });

  app.post("/api/status/track", async (req, res) => {
    const sessionId = req.body.sessionId || "unknown";
    const page = req.body.page || "/";
    const ua = req.headers["user-agent"] || "";
    const ip = req.ip || "unknown";
    await trackVisitor(sessionId, page, ua, ip);
    res.json({ ok: true });
  });

  app.post("/api/status/heartbeat", (req, res) => {
    const sessionId = req.body.sessionId || "unknown";
    heartbeat(sessionId);
    res.json({ ok: true });
  });

  app.post("/api/admin/login", (req, res) => {
    const { password } = req.body;
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminPassword) return res.status(500).json({ message: "Admin password not configured" });
    if (password === adminPassword) {
      return res.json({ ok: true });
    }
    return res.status(401).json({ message: "Invalid password" });
  });

  app.get("/api/status", async (_req, res) => {
    res.json(await getStatus());
  });

  return httpServer;
}
