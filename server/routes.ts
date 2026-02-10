import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { fetchPolymarketSports, fetchPolymarketMarketById, fetchPriceHistory } from "./polymarket";
import { fetchFPLLeague, fetchFPLPlayers, fetchFPLIntelligence, fetchFPLTeam, fetchFPLResearch, fetchSquadImpact } from "./fpl";
import { fetchSimulations } from "./simulations";
import { computeEdgeSignals } from "./edge-engine";
import {
  getAllConversations,
  getConversation,
  getConversationMessages,
  createConversation,
  deleteConversation,
  streamScoutResponse,
} from "./scout";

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

  app.get("/api/opta/status", async (_req, res) => {
    const { isOptaEnabled } = await import("./opta");
    res.json({ enabled: isOptaEnabled(), message: isOptaEnabled() ? "Opta API connected" : "Opta API key not configured — using FPL API data only" });
  });

  app.get("/api/scout/conversations", async (_req, res) => {
    try {
      const convs = await getAllConversations();
      res.json(convs);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch conversations" });
    }
  });

  app.get("/api/scout/conversations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id as string);
      const conv = await getConversation(id);
      if (!conv) return res.status(404).json({ message: "Not found" });
      const msgs = await getConversationMessages(id);
      res.json({ ...conv, messages: msgs });
    } catch (error: any) {
      res.status(500).json({ message: "Failed to fetch conversation" });
    }
  });

  app.post("/api/scout/conversations", async (req, res) => {
    try {
      const { title } = req.body;
      const conv = await createConversation(title || "New Chat");
      res.status(201).json(conv);
    } catch (error: any) {
      res.status(500).json({ message: "Failed to create conversation" });
    }
  });

  app.delete("/api/scout/conversations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id as string);
      await deleteConversation(id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ message: "Failed to delete conversation" });
    }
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
        const created = await storage.createUser({ username: "scout-trader", password: "internal" });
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

      const { getQuickReplacement } = await import("./scout");
      const recommendation = await getQuickReplacement(
        playerName,
        teamShort || "",
        position || "",
        price || "6.0"
      );
      res.json({ recommendation });
    } catch (error: any) {
      console.error("[quick-rec] Error:", error.message);
      res.status(500).json({ message: "Failed to get recommendation" });
    }
  });

  app.post("/api/scout/chat/:id", async (req, res) => {
    try {
      const conversationId = parseInt(req.params.id as string);
      const { content, teamId, images } = req.body;
      const hasImages = Array.isArray(images) && images.length > 0;
      if (!content?.trim() && !hasImages) return res.status(400).json({ message: "Content or image required" });

      const parsedTeamId = teamId ? parseInt(teamId) : undefined;
      const validatedImages = hasImages
        ? images.filter((img: any) => img.data && img.mediaType).slice(0, 5)
        : undefined;

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");

      await streamScoutResponse(
        conversationId,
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
        validatedImages
      );
    } catch (error: any) {
      if (!res.headersSent) {
        res.status(500).json({ message: "Failed to process chat" });
      }
    }
  });

  return httpServer;
}
