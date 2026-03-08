import type { Express } from "express";
import { createServer, type Server } from "http";
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { z } from "zod";
import { storage } from "./storage";
import { fetchPolymarketSports, fetchPolymarketMarketById, fetchPriceHistory } from "./polymarket";
import {
  createBuilderHeaders,
  validateBuilderEnv,
  getAccountStatus,
  saveSafeAddress,
  saveApiCredentials,
  markApprovalsComplete,
  getStoredCredentials,
  postOrderForUser,
  getOpenOrdersForUser,
  getTradesForUser,
  cancelOrderForUser,
  cancelAllOrdersForUser,
} from "./polymarket-trading";
import { fetchFPLLeague, fetchFPLPlayers, fetchFPLIntelligence, fetchFPLTeam, fetchFPLResearch, fetchSquadImpact, fetchPLStandings, fetchTeamSeasonPoints, fetchFPLManagerProfile } from "./fpl";
import { fetchSimulations } from "./simulations";
import { computeEdgeSignals } from "./edge-engine";
import {
  streamScoutResponse,
  streamSynthesizedResponse,
  generateContextPanel,
} from "./scout";
import { trackVisitor, heartbeat, getStatus } from "./status";
import { insertTradeSchema } from "@shared/schema";
import Anthropic from "@anthropic-ai/sdk";
import { executeScoutTool } from "./scout-tools";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { authStorage } from "./replit_integrations/auth/storage";
import { requirePrivyAuth, type AuthenticatedRequest } from "./privy-auth";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const MAX_IMAGE_SIZE_BYTES = 4 * 1024 * 1024;
const MAX_HISTORY_LENGTH = 50;
const MAX_CONTENT_LENGTH = 10000;

function sanitizeHistoryRole(role: string): "user" | "assistant" {
  if (role === "assistant") return "assistant";
  return "user";
}

function sanitizeHistory(
  history: unknown
): Array<{ role: "user" | "assistant"; content: string }> {
  if (!Array.isArray(history)) return [];
  return history
    .slice(-MAX_HISTORY_LENGTH)
    .filter(
      (msg: any) =>
        msg &&
        typeof msg.content === "string" &&
        typeof msg.role === "string" &&
        (msg.role === "user" || msg.role === "assistant")
    )
    .map((msg: any) => ({
      role: sanitizeHistoryRole(msg.role),
      content: msg.content.slice(0, MAX_CONTENT_LENGTH),
    }));
}

function sanitizeString(input: unknown, maxLen = 500): string {
  if (typeof input !== "string") return "";
  return input.slice(0, maxLen).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "");
}

const ADMIN_TOKEN_EXPIRY = 24 * 60 * 60 * 1000; // 24 hours

function generateAdminToken(): string {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret || secret.length < 8) throw new Error("ADMIN_PASSWORD not configured or too short");
  const payload = JSON.stringify({ exp: Date.now() + ADMIN_TOKEN_EXPIRY, nonce: randomBytes(8).toString("hex") });
  const sig = createHmac("sha256", secret).update(payload).digest("hex");
  return Buffer.from(payload).toString("base64") + "." + sig;
}

function verifyAdminToken(token: string): boolean {
  const secret = process.env.ADMIN_PASSWORD;
  if (!secret || secret.length < 8 || !token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  try {
    const payload = Buffer.from(parts[0], "base64").toString();
    const expectedSig = createHmac("sha256", secret).update(payload).digest("hex");
    const actualSig = parts[1];
    if (expectedSig.length !== actualSig.length) return false;
    const isValid = timingSafeEqual(
      Buffer.from(expectedSig, "hex"),
      Buffer.from(actualSig, "hex")
    );
    if (!isValid) return false;
    const data = JSON.parse(payload);
    if (Date.now() > data.exp) return false;
    return true;
  } catch {
    return false;
  }
}

function requireAdmin(req: any, res: any, next: any) {
  const token = req.headers["x-admin-token"];
  if (!verifyAdminToken(token as string)) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  await setupAuth(app);
  registerAuthRoutes(app);

  app.get("/api/config", (_req, res) => {
    res.json({
      privyAppId: process.env.NEXT_PUBLIC_PRIVY_APP_ID || "",
    });
  });

  app.get("/api/players", async (_req, res) => {
    try {
      const allPlayers = await storage.getPlayers();
      res.json(allPlayers);
    } catch (error: any) {
      console.error("[players] Error:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get("/api/players/:id", async (req, res) => {
    try {
      const player = await storage.getPlayer(req.params.id);
      if (!player) return res.status(404).json({ message: "Player not found" });
      res.json(player);
    } catch (error: any) {
      console.error("[players] Error:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get("/api/fixtures", async (req, res) => {
    try {
      const gw = req.query.gameweek ? parseInt(req.query.gameweek as string) : undefined;
      const allFixtures = await storage.getFixtures(gw);
      res.json(allFixtures);
    } catch (error: any) {
      console.error("[fixtures] Error:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get("/api/markets", async (req, res) => {
    try {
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
    } catch (error: any) {
      console.error("[markets] Error:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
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
    try {
      const allOrders = await storage.getOrders(req.params.id);
      res.json(allOrders);
    } catch (error: any) {
      console.error("[orders] Error:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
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

  app.get("/api/teams/:name/season-points", async (req, res) => {
    try {
      const teamName = decodeURIComponent(req.params.name);
      const data = await fetchTeamSeasonPoints(teamName);
      res.json(data);
    } catch (error: any) {
      if (error.message?.includes("not found")) {
        res.status(404).json({ message: error.message });
      } else {
        console.error("[fpl] Error fetching team season points:", error.message);
        res.status(500).json({ message: "Failed to fetch season points" });
      }
    }
  });

  app.post("/api/markets/:id/analysis", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const privyId = req.privyUserId!;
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

      const marketPrompt = `Analyze this prediction market. Call ALL required tools FIRST, then write your analysis using ONLY the data returned by tools. Zero tolerance for fabricated numbers.

STEP 1 — CALL THESE TOOLS (mandatory before writing anything):
1. get_standings_results — league table
2. get_fixture_difficulty — for BOTH teams involved (if applicable)
3. get_prediction_markets — related markets
4. get_injury_news — injuries/suspensions

MARKET DETAILS:
- Name: ${sanitizeString(market.name, 200)}
- Event: ${sanitizeString(market.event_title || "N/A", 200)}
- Current YES Price: ${yesPercent}% (implied probability)
- Current NO Price: ${noPercent}%
- Volume: $${(market.volume || 0).toLocaleString()}
- 24h Change: ${sanitizeString(market.change_pct || "0%", 20)}
- End Date: ${market.end_date || "N/A"}
- Description: ${sanitizeString(market.description || "N/A", 500)}

STEP 2 — WRITE YOUR ANALYSIS using this structure:

## CURRENT STATE
- Quote EXACT standings positions, points, GD from get_standings_results output
- Quote EXACT upcoming fixtures with GW numbers from get_fixture_difficulty output
- Games played/remaining: calculate from "P:" field in standings (38 total in PL season, remaining = 38 - played)
- Points gap: calculate ONLY from the exact "Pts:" values in standings output. Do NOT guess or round.

## IS ${yesPercent}% MISPRICED?
- What does this implied probability require to hit?
- Cross-reference with fixture difficulty data from tools
- Verdict: MISPRICED / FAIR / GENEROUS — citing tool data only

## KEY FIXTURES (from get_fixture_difficulty output ONLY)
- List fixtures EXACTLY as returned by the tool (GW number, opponent, H/A, FDR)
- DO NOT add fixtures, change GW numbers, or assign dates that weren't in tool output

## TRADE STRATEGY
- Entry, targets, stops with price levels
- Key catalyst fixtures (reference ONLY fixtures from tool data)

## VERDICT
- Value bet, momentum trade, or avoid
- The edge, citing specific tool-returned data

ABSOLUTE RULES — VIOLATIONS WILL BE FLAGGED:
1. Points totals: ONLY from "Pts:" field in standings. If Arsenal has Pts:65 and City has Pts:60, the gap is exactly 5. Do not state any other number.
2. Games remaining: ONLY calculated as 38 minus the "P:" (played) field in standings.
3. GW numbers for fixtures: ONLY from "GW[X]:" lines in get_fixture_difficulty output. Never assign a GW number to a fixture unless the tool returned it.
4. Win/loss records: ONLY from "W:", "D:", "L:" fields in standings. Never fabricate streaks like "3 draws + 1 loss in 6 games".
5. DO NOT fabricate: correlation values, sigma values, "form leads price" claims, specific match results, historical narratives.
6. If you need a number and no tool returned it, write "data not available" — never invent a plausible number.
7. Monte Carlo / model probability: NEVER state "X% probability" unless project_league_table was called and returned it. Do NOT invent model probabilities.
8. Price history: NEVER state "peaked at Xc in GW Y" or "corrected from Xc". No tool returns historical price series.
9. Games in hand: NEVER claim a team has "a game in hand" unless the P: (played) values differ between teams in standings.
10. Projected gaps: NEVER state "could extend gap to X pts". Only state CURRENT gap from standings.
11. Overpricing multiples: NEVER state "X.XXx overpriced" unless compute_expected_value returned a model probability to compare against.

Bloomberg terminal tone. Call trade_signal with your structured recommendation.`;

      let ended = false;
      const safeEnd = () => {
        if (!ended) { ended = true; clearInterval(mktKeepalive); try { res.end(); } catch {} }
      };

      const mktKeepalive = setInterval(() => {
        if (!ended) { try { res.write(":keepalive\n\n"); } catch {} }
      }, 8000);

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
      clearInterval(mktKeepalive);
      safeEnd();
    } catch (error: any) {
      console.error("[market-analysis] Error:", error.message);
      if (!res.headersSent) {
        res.status(500).json({ message: "Failed to generate analysis" });
      } else {
        try {
          res.write(`data: ${JSON.stringify({ type: "error", error: "Analysis failed" })}\n\n`);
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

  app.get("/api/trades", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId as string;
      const allTrades = await storage.getTrades(userId);
      res.json(allTrades);
    } catch (error: any) {
      console.error("[trades] Error fetching trades:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post("/api/trades", isAuthenticated, async (req, res) => {
    try {
      const sessionUserId = (req.session as any).userId as string;
      const parsed = insertTradeSchema.parse({ ...req.body, user_id: sessionUserId });
      const trade = await storage.createTrade(parsed);
      res.status(201).json(trade);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ message: "Invalid trade data", errors: error.errors });
      }
      res.status(400).json({ message: "Failed to create trade" });
    }
  });

  app.get("/api/positions", isAuthenticated, async (req, res) => {
    try {
      const userId = (req.session as any).userId as string;
      const allPositions = await storage.getPositions(userId);
      res.json(allPositions);
    } catch (error: any) {
      console.error("[positions] Error fetching positions:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  async function resolveUserIdFromToken(req: AuthenticatedRequest): Promise<{ userId: string; privyId: string } | null> {
    const privyId = req.privyUserId;
    if (!privyId) return null;
    const user = await authStorage.getUserByPrivyId(privyId);
    if (!user) return null;
    return { userId: user.id, privyId };
  }

  async function getUserUsdcBalance(privyId: string): Promise<number> {
    const user = await authStorage.getUserByPrivyId(privyId);
    const walletAddress = user?.walletAddress || undefined;
    const userId = user?.id;
    if (!userId) return 0;
    const status = await getAccountStatus(userId, walletAddress);

    const USDC_BRIDGED = "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174";
    const USDC_NATIVE = "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359";
    const SELECTOR = "0x70a08231";
    const rpcUrl = process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com";
    const httpRpc = rpcUrl.startsWith("wss") ? rpcUrl.replace("wss://", "https://") : rpcUrl;

    const queryBalance = async (address: string, token: string): Promise<bigint> => {
      try {
        const padded = address.slice(2).toLowerCase().padStart(64, "0");
        const r = await fetch(httpRpc, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", method: "eth_call", params: [{ to: token, data: SELECTOR + padded }, "latest"], id: 1 }),
        });
        const d = await r.json();
        return BigInt(d.result || "0x0");
      } catch { return BigInt(0); }
    };

    const addresses = [status.safeAddress, status.eoaAddress].filter(Boolean) as string[];
    if (addresses.length === 0) return 0;

    const results = await Promise.all(
      addresses.flatMap(addr => [queryBalance(addr, USDC_BRIDGED), queryBalance(addr, USDC_NATIVE)])
    );

    let total = BigInt(0);
    for (const r of results) total += r;
    return Number(total) / 1e6;
  }

  app.get("/api/polymarket/account-status", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const auth = await resolveUserIdFromToken(req);
      if (!auth) return res.status(401).json({ error: "Not authenticated" });
      const user = await authStorage.getUserByPrivyId(auth.privyId);
      const walletAddress = user?.walletAddress || undefined;
      const status = await getAccountStatus(auth.userId, walletAddress);
      res.json(status);
    } catch (error: any) {
      console.error("[polymarket-status] Error:", error.message);
      res.status(500).json({ error: "Failed to get account status" });
    }
  });

  app.post("/api/polymarket/save-safe", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const auth = await resolveUserIdFromToken(req);
      if (!auth) return res.status(401).json({ error: "Not authenticated" });
      const { eoaAddress, safeAddress } = req.body;
      if (!eoaAddress || !safeAddress) {
        return res.status(400).json({ error: "Missing eoaAddress or safeAddress" });
      }
      await saveSafeAddress(auth.userId, eoaAddress, safeAddress);
      res.json({ success: true });
    } catch (error: any) {
      console.error("[polymarket-save-safe] Error:", error.message);
      res.status(500).json({ error: "Failed to save safe address" });
    }
  });

  app.post("/api/polymarket/save-credentials", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const auth = await resolveUserIdFromToken(req);
      if (!auth) return res.status(401).json({ error: "Not authenticated" });
      const { apiKey, apiSecret, apiPassphrase } = req.body;
      if (!apiKey || !apiSecret || !apiPassphrase) {
        return res.status(400).json({ error: "Missing API credentials" });
      }
      await saveApiCredentials(auth.userId, apiKey, apiSecret, apiPassphrase);
      res.json({ success: true });
    } catch (error: any) {
      console.error("[polymarket-save-creds] Error:", error.message);
      res.status(500).json({ error: "Failed to save credentials" });
    }
  });

  app.get("/api/polymarket/credentials-status", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const auth = await resolveUserIdFromToken(req);
      if (!auth) return res.status(401).json({ error: "Not authenticated" });
      const creds = await getStoredCredentials(auth.userId);
      res.json({ hasCredentials: !!creds });
    } catch (error: any) {
      console.error("[polymarket-creds-status] Error:", error.message);
      res.status(500).json({ error: "Failed to check credentials" });
    }
  });

  app.post("/api/polymarket/order", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const auth = await resolveUserIdFromToken(req);
      if (!auth) return res.status(401).json({ error: "Not authenticated" });
      const { signedOrder, orderType } = req.body;
      if (!signedOrder) return res.status(400).json({ error: "Missing signed order" });
      const result = await postOrderForUser(auth.userId, signedOrder, orderType);

      if (result && typeof result === "object") {
        const r = result as any;
        const errorField = r.error || r.errorMsg || r.error_msg || r.message;
        if (errorField && typeof errorField === "string") {
          if (errorField.toLowerCase().includes("restricted") || errorField.toLowerCase().includes("geoblock")) {
            return res.status(403).json({ error: "Trading is restricted from this region by Polymarket" });
          }
          return res.status(400).json({ error: `Order failed: ${errorField}` });
        }
        if (r.status === "REJECTED" || r.status === "rejected") {
          return res.status(400).json({ error: `Order rejected: ${errorField || r.status || "Unknown reason"}` });
        }
      }

      res.json(result);
    } catch (error: any) {
      console.error("[polymarket-order] Error:", error.message);
      const msg = error.message || "Unknown error";
      const safeMsg = msg.includes("setup incomplete") || msg.includes("not derived") || msg.includes("not found")
        ? msg : `Order failed: ${msg}`;
      res.status(500).json({ error: safeMsg });
    }
  });

  app.get("/api/polymarket/orders", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const auth = await resolveUserIdFromToken(req);
      if (!auth) return res.status(401).json({ error: "Not authenticated" });
      const orders = await getOpenOrdersForUser(auth.userId);
      res.json(orders);
    } catch (error: any) {
      console.error("[polymarket-orders] Error:", error.message);
      res.status(500).json({ error: error.message || "Failed to fetch orders" });
    }
  });

  app.get("/api/polymarket/trades", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const auth = await resolveUserIdFromToken(req);
      if (!auth) return res.status(401).json({ error: "Not authenticated" });
      const trades = await getTradesForUser(auth.userId);
      res.json(trades);
    } catch (error: any) {
      console.error("[polymarket-trades] Error:", error.message);
      res.status(500).json({ error: error.message || "Failed to fetch trades" });
    }
  });

  app.delete("/api/polymarket/order/:orderId", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const auth = await resolveUserIdFromToken(req);
      if (!auth) return res.status(401).json({ error: "Not authenticated" });
      const { orderId } = req.params;
      if (!orderId) return res.status(400).json({ error: "Missing order ID" });
      const result = await cancelOrderForUser(auth.userId, orderId);
      res.json(result);
    } catch (error: any) {
      console.error("[polymarket-cancel] Error:", error.message);
      res.status(500).json({ error: error.message || "Failed to cancel order" });
    }
  });

  app.delete("/api/polymarket/orders", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const auth = await resolveUserIdFromToken(req);
      if (!auth) return res.status(401).json({ error: "Not authenticated" });
      const result = await cancelAllOrdersForUser(auth.userId);
      res.json(result);
    } catch (error: any) {
      console.error("[polymarket-cancel-all] Error:", error.message);
      res.status(500).json({ error: error.message || "Failed to cancel orders" });
    }
  });

  app.post("/api/polymarket/mark-approvals", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const auth = await resolveUserIdFromToken(req);
      if (!auth) return res.status(401).json({ error: "Not authenticated" });
      await markApprovalsComplete(auth.userId);
      res.json({ success: true });
    } catch (error: any) {
      console.error("[polymarket-approvals] Error:", error.message);
      res.status(500).json({ error: "Failed to mark approvals" });
    }
  });

  app.get("/api/polymarket/balance", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const auth = await resolveUserIdFromToken(req);
      if (!auth) return res.status(401).json({ error: "Not authenticated" });
      const user = await authStorage.getUserByPrivyId(auth.privyId);
      const walletAddress = user?.walletAddress || undefined;
      const status = await getAccountStatus(auth.userId, walletAddress);

      const USDC_BRIDGED = "0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174";
      const USDC_NATIVE = "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359";
      const SELECTOR = "0x70a08231";
      const rpcUrl = process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com";
      const httpRpc = rpcUrl.startsWith("wss") ? rpcUrl.replace("wss://", "https://") : rpcUrl;

      const queryBalance = async (address: string, token: string): Promise<bigint> => {
        try {
          const padded = address.slice(2).toLowerCase().padStart(64, "0");
          const r = await fetch(httpRpc, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ jsonrpc: "2.0", method: "eth_call", params: [{ to: token, data: SELECTOR + padded }, "latest"], id: 1 }),
          });
          const d = await r.json();
          return BigInt(d.result || "0x0");
        } catch { return BigInt(0); }
      };

      const addresses = [status.safeAddress, status.eoaAddress].filter(Boolean) as string[];
      if (addresses.length === 0) return res.json({ usdc: "0", usdcFormatted: "0.00", safeAddress: null, eoaAddress: null });

      const results = await Promise.all(
        addresses.flatMap(addr => [queryBalance(addr, USDC_BRIDGED), queryBalance(addr, USDC_NATIVE)])
      );

      const safeBalBridged = status.safeAddress ? results[0] : BigInt(0);
      const safeBalNative = status.safeAddress ? results[1] : BigInt(0);
      const eoaIdx = status.safeAddress ? 2 : 0;
      const eoaBalBridged = status.eoaAddress ? results[eoaIdx] || BigInt(0) : BigInt(0);
      const eoaBalNative = status.eoaAddress ? results[eoaIdx + 1] || BigInt(0) : BigInt(0);

      const safeTotal = safeBalBridged + safeBalNative;
      const eoaTotal = eoaBalBridged + eoaBalNative;
      const total = safeTotal + eoaTotal;

      res.json({
        usdc: total.toString(),
        usdcFormatted: (Number(total) / 1e6).toFixed(2),
        safe: { address: status.safeAddress, usdc: (Number(safeTotal) / 1e6).toFixed(2) },
        eoa: { address: status.eoaAddress, usdc: (Number(eoaTotal) / 1e6).toFixed(2) },
      });
    } catch (error: any) {
      console.error("[polymarket-balance] Error:", error.message);
      res.status(500).json({ error: "Failed to fetch balance" });
    }
  });

  app.get("/api/polymarket/config", (_req, res) => {
    res.json({
      enabled: validateBuilderEnv(),
      rpcUrl: process.env.POLYGON_RPC_URL || null,
      chainId: 137,
    });
  });

  app.get("/api/polymarket/test-credentials", async (_req, res) => {
    try {
      if (!validateBuilderEnv()) {
        return res.json({ ok: false, error: "Builder credentials not configured" });
      }
      const { buildHmacSignature } = await import("@polymarket/builder-signing-sdk");
      const key = process.env.POLYMARKET_BUILDER_API_KEY!;
      let secret = process.env.POLYMARKET_BUILDER_SECRET!;
      let passphrase = process.env.POLYMARKET_BUILDER_PASSPHRASE!;
      if (secret && passphrase && !secret.endsWith("=") && passphrase.endsWith("=")) {
        [secret, passphrase] = [passphrase, secret];
      }

      const signRequest = (method: string, rpath: string, body?: string) => {
        const ts = Date.now().toString();
        const sig = buildHmacSignature(secret, parseInt(ts), method, rpath, body);
        return {
          POLY_BUILDER_SIGNATURE: sig,
          POLY_BUILDER_TIMESTAMP: ts,
          POLY_BUILDER_API_KEY: key,
          POLY_BUILDER_PASSPHRASE: passphrase,
        };
      };

      const headers = signRequest("GET", "/time");
      console.log("[polymarket-test] Testing credentials against CLOB /time...");
      console.log("[polymarket-test] Headers:", JSON.stringify(headers));

      const clobResp = await fetch("https://clob.polymarket.com/time", {
        method: "GET",
        headers: {
          ...headers,
          "content-type": "application/json",
        },
      });
      const clobBody = await clobResp.text();
      console.log(`[polymarket-test] CLOB /time: ${clobResp.status} ${clobBody}`);

      const relayHeaders = signRequest("GET", "/health");
      const relayResp = await fetch("https://relayer-v2.polymarket.com/health", {
        method: "GET",
        headers: {
          ...relayHeaders,
          "content-type": "application/json",
        },
      });
      const relayBody = await relayResp.text();
      console.log(`[polymarket-test] Relay /health: ${relayResp.status} ${relayBody}`);

      const testSubmitBody = JSON.stringify({ from: "0x0000000000000000000000000000000000000000" });
      const submitHeaders = signRequest("POST", "/submit", testSubmitBody);
      const submitResp = await fetch("https://relayer-v2.polymarket.com/submit", {
        method: "POST",
        headers: {
          ...submitHeaders,
          "content-type": "application/json",
        },
        body: testSubmitBody,
      });
      const submitBody = await submitResp.text();
      console.log(`[polymarket-test] Relay /submit (dummy): ${submitResp.status} ${submitBody}`);

      const clobOrderHeaders = signRequest("GET", "/auth/api-key");
      const clobOrderResp = await fetch("https://clob.polymarket.com/auth/api-key", {
        method: "GET",
        headers: {
          ...clobOrderHeaders,
          "content-type": "application/json",
        },
      });
      const clobOrderBody = await clobOrderResp.text();
      console.log(`[polymarket-test] CLOB /auth/api-key: ${clobOrderResp.status} ${clobOrderBody}`);

      const nonceHeaders = signRequest("GET", "/nonce");
      const nonceResp = await fetch("https://relayer-v2.polymarket.com/nonce?address=0x0000000000000000000000000000000000000000&type=SAFE", {
        method: "GET",
        headers: {
          ...nonceHeaders,
          "content-type": "application/json",
        },
      });
      const nonceBody = await nonceResp.text();
      console.log(`[polymarket-test] Relay /nonce: ${nonceResp.status} ${nonceBody}`);

      res.json({
        clob: { status: clobResp.status, body: clobBody },
        relayHealth: { status: relayResp.status, body: relayBody },
        relaySubmit: { status: submitResp.status, body: submitBody },
        clobAuthApiKey: { status: clobOrderResp.status, body: clobOrderBody },
        relayNonce: { status: nonceResp.status, body: nonceBody },
        keyPrefix: process.env.POLYMARKET_BUILDER_API_KEY?.substring(0, 8) + "...",
      });
    } catch (error: any) {
      console.error("[polymarket-test] Error:", error.message);
      res.status(500).json({ error: error.message });
    }
  });

  function collectClientHeaders(req: any): Record<string, string> {
    const headers: Record<string, string> = {};
    for (const [key, val] of Object.entries(req.headers)) {
      if (typeof val !== "string") continue;
      const k = key.toLowerCase();
      if (
        k.startsWith("poly") ||
        k === "x-poly-address" ||
        k === "authorization" ||
        k === "accept" ||
        k === "user-agent"
      ) {
        headers[k] = val;
      }
    }
    return headers;
  }

  function getRawBody(req: any): string | undefined {
    if (req.rawBody) return req.rawBody.toString("utf-8");
    if (req.body && typeof req.body === "object" && Object.keys(req.body).length > 0) {
      return JSON.stringify(req.body);
    }
    return undefined;
  }

  async function proxyWithBuilderSigning(
    upstreamBase: string,
    req: any,
    res: any,
    label: string,
  ) {
    const upstreamPath = req.url;
    const targetUrl = `${upstreamBase}${upstreamPath}`;
    const method = req.method;

    const headers: Record<string, string> = {};
    const ct = req.headers["content-type"];
    if (ct) headers["content-type"] = ct;
    else if (method !== "GET" && method !== "HEAD") headers["content-type"] = "application/json";

    // Do NOT pass through client-sent poly_* headers - all signing is server-side only

    let bodyStr: string | undefined;
    if (method !== "GET" && method !== "HEAD") {
      bodyStr = getRawBody(req);
    }

    if (validateBuilderEnv()) {
      const pathOnly = upstreamPath.split("?")[0];
      const builderHeaders = createBuilderHeaders(method, pathOnly, bodyStr);
      Object.assign(headers, builderHeaders);
      console.log(`[${label}] Signed ${method} ${pathOnly} (body: ${bodyStr ? bodyStr.length : 0} bytes, rawBody: ${req.rawBody ? "yes" : "no"}, ts: ${builderHeaders.POLY_BUILDER_TIMESTAMP})`);
    }

    if (method !== "GET") {
      console.log(`[${label}] ${method} ${targetUrl} (body: ${bodyStr ? bodyStr.length : 0} bytes, body preview: ${bodyStr ? bodyStr.slice(0, 200) : "none"})`);
    } else {
      console.log(`[${label}] ${method} ${targetUrl} (no body)`);
    }

    const fetchOpts: RequestInit = { method, headers };
    if (bodyStr) fetchOpts.body = bodyStr;

    try {
      const upstream = await fetch(targetUrl, fetchOpts);
      const contentType = upstream.headers.get("content-type") || "";
      if (!upstream.ok) {
        const errorBody = await upstream.text();
        console.error(`[${label}] Upstream ${upstream.status}:`, errorBody);
        res.status(upstream.status);
        if (contentType) res.set("content-type", contentType);
        res.send(errorBody);
        return;
      }
      res.status(upstream.status);
      if (contentType) res.set("content-type", contentType);
      if (contentType.includes("json")) {
        const jsonData = await upstream.json();
        if (method !== "GET") {
          console.log(`[${label}] Response ${upstream.status}:`, JSON.stringify(jsonData).slice(0, 300));
        }
        res.json(jsonData);
      } else {
        const textData = await upstream.text();
        if (method !== "GET") {
          console.log(`[${label}] Response ${upstream.status}:`, textData.slice(0, 300));
        }
        res.send(textData);
      }
    } catch (error: any) {
      console.error(`[${label}] Error:`, error.message);
      res.status(502).json({ error: `${label} proxy error`, detail: error.message });
    }
  }

  app.use("/api/polymarket/relay", async (req: any, res, next) => {
    await proxyWithBuilderSigning(
      "https://relayer-v2.polymarket.com",
      req, res,
      "polymarket-relay-proxy",
    );
  });

  // CLOB proxy removed — all CLOB operations go through explicit authenticated endpoints
  // (POST /api/polymarket/order, GET /api/polymarket/orders, etc.)

  app.get("/api/fpl/players", async (_req, res) => {
    try {
      const data = await fetchFPLPlayers();
      res.json(data);
    } catch (error: any) {
      console.error("[fpl] Error fetching players:", error.message);
      res.status(500).json({ message: "Failed to fetch FPL player data" });
    }
  });

  const fplCache: Record<string, { data: any; ts: number }> = {};
  const FPL_CACHE_TTL = 5 * 60 * 1000;

  app.get("/api/fpl/top-players", async (_req, res) => {
    try {
      if (fplCache["top-players"] && Date.now() - fplCache["top-players"].ts < FPL_CACHE_TTL) {
        return res.json(fplCache["top-players"].data);
      }
      const data = await fetchFPLPlayers();
      const topPlayers = data.players
        .filter(p => p.minutes > 0)
        .sort((a, b) => b.form - a.form)
        .slice(0, 15)
        .map(p => ({
          name: p.name,
          team: p.team_short,
          position: p.position,
          form: p.form,
          total_points: p.total_points,
          ownership_pct: p.ownership_pct,
          price: p.price,
          transfers_in_event: p.transfers_in,
        }));
      fplCache["top-players"] = { data: topPlayers, ts: Date.now() };
      res.json(topPlayers);
    } catch (error: any) {
      console.error("[fpl] Error fetching top players:", error.message);
      res.status(500).json({ message: "Failed to fetch top FPL players" });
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

  app.get("/api/fpl/manager/:id", async (req, res) => {
    try {
      const teamId = parseInt(req.params.id);
      if (isNaN(teamId) || teamId < 1) return res.status(400).json({ message: "Invalid team ID" });
      const data = await fetchFPLManagerProfile(teamId);
      res.json(data);
    } catch (error: any) {
      console.error("[fpl] Error fetching manager profile:", error.message);
      if (error.message.includes("not found")) {
        return res.status(404).json({ message: "FPL manager not found." });
      }
      res.status(500).json({ message: "Failed to fetch manager profile" });
    }
  });

  app.get("/api/fpl/standings", async (_req, res) => {
    try {
      const data = await fetchPLStandings();
      res.json(data);
    } catch (error: any) {
      console.error("[fpl] Error fetching standings:", error.message);
      res.status(500).json({ message: "Failed to fetch PL standings" });
    }
  });

  app.get("/api/league-standings/:league", async (req, res) => {
    try {
      const league = req.params.league;
      const slugMap: Record<string, string> = {
        "epl": "premier-league",
        "laliga": "la-liga",
        "seriea": "serie-a",
      };
      const slug = slugMap[league];
      if (!slug) return res.status(400).json({ message: "Unsupported league" });

      const response = await fetch(`https://biwenger.as.com/api/v2/competitions/${slug}/standings`, {
        headers: { "User-Agent": "Mozilla/5.0", "Accept": "application/json" },
      });
      if (!response.ok) throw new Error(`Biwenger returned ${response.status}`);
      const data = await response.json() as any;
      const teams = (data?.data?.teams || []).map((t: any) => ({
        position: t.position,
        name: t.team?.name || "Unknown",
        played: (t.won || 0) + (t.lost || 0) + (t.tied || 0),
        won: t.won || 0,
        drawn: t.tied || 0,
        lost: t.lost || 0,
        gf: t.scored || 0,
        ga: t.against || 0,
        gd: (t.scored || 0) - (t.against || 0),
        points: t.points || 0,
      }));
      res.json({ league, teams });
    } catch (error: any) {
      console.error("[standings] Error:", error.message);
      res.status(500).json({ message: "Failed to fetch standings" });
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

  app.get("/api/fpl/ownership-slopes", async (req, res) => {
    try {
      const teamsParam = req.query.teams as string | undefined;
      const filterTeams = teamsParam ? teamsParam.split(",").map(t => t.trim()).filter(Boolean) : [];
      const cacheKey = `slopes-${filterTeams.sort().join(",")}`;
      if (fplCache[cacheKey] && Date.now() - fplCache[cacheKey].ts < FPL_CACHE_TTL) {
        return res.json(fplCache[cacheKey].data);
      }

      const { players } = await fetchFPLPlayers();

      const teamGroups: Record<string, typeof players> = {};
      for (const p of players) {
        const key = p.team_short;
        if (!teamGroups[key]) teamGroups[key] = [];
        teamGroups[key].push(p);
      }

      const result: Array<{
        team: string;
        ownership_slope: number;
        transfer_momentum: number;
        signal: string;
        players: Array<{ name: string; ownership_pct: number; transfers_in: number; transfers_out: number }>;
      }> = [];

      for (const [teamShort, teamPlayers] of Object.entries(teamGroups)) {
        if (filterTeams.length > 0 && !filterTeams.some(ft => ft.toUpperCase() === teamShort.toUpperCase())) continue;

        const sorted = [...teamPlayers].sort((a, b) => b.ownership_pct - a.ownership_pct).slice(0, 8);

        let totalTransfersIn = 0;
        let totalTransfersOut = 0;
        let totalOwnership = 0;

        for (const p of sorted) {
          totalTransfersIn += p.transfers_in;
          totalTransfersOut += p.transfers_out;
          totalOwnership += p.ownership_pct;
        }

        const netTransfers = totalTransfersIn - totalTransfersOut;
        const transferRatio = totalTransfersOut > 0 ? totalTransfersIn / totalTransfersOut : totalTransfersIn > 0 ? 2 : 1;
        const ownershipSlope = Math.round((transferRatio - 1) * 1000) / 1000;
        const transferMomentum = netTransfers;

        let signal = "NEUTRAL";
        if (ownershipSlope > 0.5 && netTransfers > 0) signal = "STRONG ACCUMULATION";
        else if (ownershipSlope > 0.2 && netTransfers > 0) signal = "ACCUMULATING";
        else if (ownershipSlope < -0.5 && netTransfers < 0) signal = "HEAVY DISTRIBUTION";
        else if (ownershipSlope < -0.2 && netTransfers < 0) signal = "DISTRIBUTING";

        result.push({
          team: teamShort,
          ownership_slope: ownershipSlope,
          transfer_momentum: transferMomentum,
          signal,
          players: sorted.slice(0, 5).map(p => ({
            name: p.name,
            ownership_pct: p.ownership_pct,
            transfers_in: p.transfers_in,
            transfers_out: p.transfers_out,
          })),
        });
      }

      result.sort((a, b) => b.ownership_slope - a.ownership_slope);
      fplCache[cacheKey] = { data: result, ts: Date.now() };
      res.json(result);
    } catch (error: any) {
      console.error("[fpl] Error fetching ownership slopes:", error.message);
      res.status(500).json({ message: "Failed to fetch ownership slopes" });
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


  app.post("/api/scout/execute-trade", requirePrivyAuth, async (req: AuthenticatedRequest, res) => {
    try {
      const executeTradeSchema = z.object({
        market_name: z.string().min(1).max(500),
        side: z.enum(["yes", "no"]),
        amount: z.union([z.string(), z.number()]).transform(v => parseFloat(String(v))),
        edge: z.string().max(50).optional(),
        confidence: z.string().max(50).optional(),
        source_conversation_id: z.union([z.string(), z.number()]).optional(),
      });

      const parsed = executeTradeSchema.parse(req.body);
      if (isNaN(parsed.amount) || parsed.amount <= 0) {
        return res.status(400).json({ message: "Amount must be a positive number" });
      }

      const balance = await getUserUsdcBalance(req.privyUserId!);
      if (parsed.amount > balance) {
        return res.status(400).json({ message: `Insufficient balance. Available: $${balance.toFixed(2)}` });
      }

      const marketSearch = parsed.market_name.toLowerCase();
      const allMarkets = await storage.getMarkets();
      let matchedMarket = allMarkets.find(m => m.name.toLowerCase().includes(marketSearch));

      let marketId: string;
      let price: number;
      if (matchedMarket) {
        marketId = matchedMarket.id;
        price = parsed.side === "yes" 
          ? (matchedMarket.yes_price ?? 0.5) 
          : (matchedMarket.no_price ?? 0.5);
      } else {
        const newMarket = await storage.createMarket({
          name: parsed.market_name,
          category: "scout",
          volume: 0,
          change_pct: parsed.edge || "+0%",
          status: "active",
          yes_price: 0.5,
          no_price: 0.5,
          created_at: new Date(),
          expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        });
        marketId = newMarket.id;
        price = 0.5;
      }

      // System user for Scout AI automated trades
      const existingUser = await storage.getLegacyUserByUsername("scout-trader");
      let userId: string;
      if (!existingUser) {
        const created = await storage.createLegacyUser({ username: "scout-trader", password: crypto.randomUUID() });
        userId = created.id;
      } else {
        userId = existingUser.id;
      }

      const trade = await storage.createTrade({
        user_id: userId,
        market_id: marketId,
        side: parsed.side,
        type: "market",
        price: price,
        amount: Math.round(parsed.amount),
        total: parsed.amount * price,
        created_at: new Date(),
      });

      const estPayout = parsed.side === "yes"
        ? parsed.amount / price
        : parsed.amount / (1 - price);

      res.status(201).json({
        trade,
        market_name: parsed.market_name,
        side: parsed.side,
        amount: parsed.amount,
        edge: parsed.edge || null,
        confidence: parsed.confidence || null,
        est_payout: parseFloat(estPayout.toFixed(2)),
        source: parsed.source_conversation_id ? `scout:${parsed.source_conversation_id}` : "scout",
      });
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ message: "Invalid trade parameters" });
      }
      console.error("[scout-trade] Error:", error.message);
      res.status(500).json({ message: "Failed to execute trade" });
    }
  });

  app.post("/api/scout/quick-rec", async (req, res) => {
    try {
      const quickRecSchema = z.object({
        playerName: z.string().min(1).max(100),
        teamShort: z.string().max(10).optional(),
        position: z.string().max(20).optional(),
        price: z.union([z.string(), z.number()]).optional(),
      });

      const parsed = quickRecSchema.parse(req.body);

      const recPrompt = `${sanitizeString(parsed.playerName, 100)} (${sanitizeString(parsed.teamShort || "unknown", 10)}, ${sanitizeString(parsed.position || "unknown", 20)}, £${parsed.price || "6.0"}m) is injured or doubtful. Give a brief, punchy replacement recommendation with 2-3 top picks at similar price and SAME position. Use get_player_stats and get_injury_news tools to verify data. Keep it under 150 words. No markdown headers. Use player surnames only. Bloomberg terminal tone.`;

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
      if (error.name === "ZodError") {
        return res.status(400).json({ message: "Invalid request parameters" });
      }
      console.error("[quick-rec] Error:", error.message);
      res.status(500).json({ message: "Failed to get recommendation" });
    }
  });

  app.post("/api/scout/chat", async (req, res) => {
    try {
      const { content, teamId, images, history, privyId, mode } = req.body;

      const hasImages = Array.isArray(images) && images.length > 0;

      const safeContent = sanitizeString(content, MAX_CONTENT_LENGTH);
      if (!safeContent.trim() && !hasImages) {
        return res.status(400).json({ message: "Content or image required" });
      }

      const parsedTeamId = teamId ? parseInt(teamId) : undefined;

      let validatedImages: Array<{ data: string; mediaType: string }> | undefined;
      if (hasImages) {
        validatedImages = images
          .filter((img: any) => {
            if (!img.data || typeof img.data !== "string") return false;
            if (!img.mediaType || !ALLOWED_IMAGE_TYPES.includes(img.mediaType)) return false;
            const estimatedBytes = (img.data.length * 3) / 4;
            if (estimatedBytes > MAX_IMAGE_SIZE_BYTES) return false;
            return true;
          })
          .slice(0, 5)
          .map((img: any) => ({
            data: img.data,
            mediaType: img.mediaType,
          }));
        if (validatedImages.length === 0) validatedImages = undefined;
      }

      const clientHistory = sanitizeHistory(history);

      res.setHeader("Content-Type", "text/event-stream");
      res.setHeader("Cache-Control", "no-cache");
      res.setHeader("Connection", "keep-alive");
      res.setHeader("X-Accel-Buffering", "no");
      res.flushHeaders();

      const keepalive = setInterval(() => {
        try { res.write(":keepalive\n\n"); } catch {}
      }, 8000);

      const onChunk = (text: string) => { try { res.write(`data: ${JSON.stringify({ type: "chunk", text })}\n\n`); } catch {} };
      const onDone = (fullText: string) => {
        clearInterval(keepalive);
        try {
          res.write(`data: ${JSON.stringify({ type: "done", text: fullText })}\n\n`);
          res.end();
        } catch {}
      };
      const onError = (error: string) => {
        clearInterval(keepalive);
        try {
          res.write(`data: ${JSON.stringify({ type: "error", text: error })}\n\n`);
          res.end();
        } catch {}
      };
      const validTeamId = parsedTeamId && !isNaN(parsedTeamId) ? parsedTeamId : undefined;

      if (mode === "signal") {
        await streamSynthesizedResponse(
          0,
          safeContent || "",
          onChunk,
          onDone,
          onError,
          validTeamId,
          validatedImages,
          clientHistory
        );
      } else {
        const scoutMode = mode === "moneyball" ? "moneyball" as const : mode === "coach" ? "coach" as const : "scout" as const;
        await streamScoutResponse(
          0,
          safeContent || "",
          onChunk,
          onDone,
          onError,
          validTeamId,
          validatedImages,
          clientHistory,
          scoutMode
        );
      }
      clearInterval(keepalive);
    } catch (error: any) {
      if (!res.headersSent) {
        res.status(500).json({ message: "Failed to process chat" });
      }
    }
  });

  app.post("/api/scout/context-panel", async (req, res) => {
    try {
      const { messages, mode } = req.body;
      if (!Array.isArray(messages) || messages.length < 2) {
        return res.json({ market_id: null, market_reason: "", tables: [{ type: "epl_standings", title: "Premier League" }], data_points: [] });
      }
      const safeMessages = messages.slice(-8).map((m: any) => ({
        role: String(m.role || "user"),
        content: String(m.content || "").slice(0, 2000),
      }));
      const result = await generateContextPanel(safeMessages, mode || "scout");
      res.json(result);
    } catch (error: any) {
      console.error("[context-panel] Error:", error.message);
      res.json({ market_id: null, market_reason: "", tables: [{ type: "epl_standings", title: "Premier League" }], data_points: [] });
    }
  });

  app.post("/api/status/track", async (req, res) => {
    try {
      const sessionId = sanitizeString(req.body.sessionId, 100) || "unknown";
      const page = sanitizeString(req.body.page, 200) || "/";
      const ua = req.headers["user-agent"] || "";
      const ip = req.ip || "unknown";
      await trackVisitor(sessionId, page, ua, ip);
      res.json({ ok: true });
    } catch (error: any) {
      console.error("[status] Error tracking:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post("/api/status/heartbeat", (req, res) => {
    try {
      const sessionId = sanitizeString(req.body.sessionId, 100) || "unknown";
      heartbeat(sessionId);
      res.json({ ok: true });
    } catch (error: any) {
      console.error("[status] Error heartbeat:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post("/api/admin/login", (req, res) => {
    try {
      const { password } = req.body;
      const adminPassword = process.env.ADMIN_PASSWORD;
      if (!adminPassword || adminPassword.length < 8) return res.status(500).json({ message: "Admin password not configured" });
      if (typeof password !== "string" || password.length > 200 || password.length < 1) {
        return res.status(400).json({ message: "Invalid password format" });
      }
      const pwBuf = Buffer.from(password);
      const adminBuf = Buffer.from(adminPassword);
      if (pwBuf.length === adminBuf.length && timingSafeEqual(pwBuf, adminBuf)) {
        return res.json({ ok: true, token: generateAdminToken() });
      }
      return res.status(401).json({ message: "Invalid password" });
    } catch (error: any) {
      console.error("[admin] Error:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get("/api/status", requireAdmin, async (_req, res) => {
    try {
      res.json(await getStatus());
    } catch (error: any) {
      console.error("[status] Error:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  const signalSchema = z.object({
    marketId: z.string().min(1),
    fingerprint: z.string().min(8).max(64),
    signal: z.enum(["yes_too_low", "yes_too_high"]),
  });

  app.post("/api/signals", async (req, res) => {
    try {
      const parsed = signalSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Invalid signal data" });
      const { marketId, fingerprint, signal } = parsed.data;
      const vote = await storage.createOrUpdateSignal(marketId, fingerprint, signal);
      res.json(vote);
    } catch (error: any) {
      console.error("[signals] Error creating signal:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get("/api/signals/agg", async (req, res) => {
    try {
      const ids = (req.query.marketIds as string || "").split(",").filter(Boolean);
      if (ids.length === 0) return res.json({});
      const aggs = await storage.getSignalAggs(ids.slice(0, 50));
      res.json(aggs);
    } catch (error: any) {
      console.error("[signals] Error fetching aggregates:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get("/api/signals/me", async (req, res) => {
    try {
      const fp = req.query.fingerprint as string;
      if (!fp) return res.json({ user: null, votes: [] });
      const [user, votes] = await Promise.all([
        storage.getSignalUser(fp),
        storage.getUserSignals(fp),
      ]);
      res.json({ user: user || null, votes });
    } catch (error: any) {
      console.error("[signals] Error fetching user signals:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.get("/api/signals/leaderboard", async (req, res) => {
    try {
      const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);
      const leaders = await storage.getLeaderboard(limit);
      res.json(leaders);
    } catch (error: any) {
      console.error("[signals] Error fetching leaderboard:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  const feedbackSchema = z.object({
    category: z.enum(["bug", "feature", "general", "design"]),
    message: z.string().min(1).max(2000),
    page: z.string().max(200).optional(),
    rating: z.number().int().min(1).max(5).optional(),
    userId: z.string().max(200).optional(),
    email: z.string().max(200).optional(),
  });

  app.post("/api/feedback", async (req, res) => {
    try {
      const parsed = feedbackSchema.safeParse(req.body);
      if (!parsed.success) return res.status(400).json({ message: "Invalid feedback data" });
      const entry = await storage.createFeedback(parsed.data);
      res.json({ success: true, id: entry.id });
    } catch (error: any) {
      console.error("[feedback] Error saving feedback:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  const MAX_CACHE_ENTRIES = 100;
  const mispricingCache = new Map<string, { data: any; ts: number }>();
  const MISPRICING_TTL = 10 * 60 * 1000;

  const ordinal = (n: number): string => {
    const s = ["th", "st", "nd", "rd"];
    const v = n % 100;
    return s[(v - 20) % 10] || s[v] || s[0];
  };

  app.post("/api/markets/mispricing-insights", async (req, res) => {
    try {
      const mispricingSchema = z.object({
        categories: z.array(z.object({
          id: z.string().max(50),
          title: z.string().max(100),
          markets: z.array(z.object({
            name: z.string().max(100),
            yes_price: z.number().min(0).max(100),
          })).max(20),
        })).min(1).max(10),
      });

      const parsed = mispricingSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid input" });
      }
      const { categories } = parsed.data;

      const cacheKey = categories
        .map(c => `${c.id}:${c.markets.map(m => `${m.name}=${m.yes_price}`).join(",")}`)
        .join("|");

      const cached = mispricingCache.get(cacheKey);
      if (cached && Date.now() - cached.ts < MISPRICING_TTL) {
        return res.json(cached.data);
      }

      const standingsData = await executeScoutTool("get_standings_results", {}).catch(() => null);

      interface ParsedStanding {
        position: number;
        name: string;
        played: number;
        won: number;
        drawn: number;
        lost: number;
        pts: number;
      }

      const parsedStandings: ParsedStanding[] = [];
      if (typeof standingsData === "string") {
        const lines = standingsData.split("\n").filter((l: string) => /^\d+\./.test(l.trim()));
        for (const line of lines) {
          const m = line.match(/^(\d+)\.\s+(.+?)\s+—\s+P:(\d+)\s+W:(\d+)\s+D:(\d+)\s+L:(\d+).*?Pts:(\d+)/);
          if (m) {
            parsedStandings.push({
              position: parseInt(m[1]),
              name: m[2].trim(),
              played: parseInt(m[3]),
              won: parseInt(m[4]),
              drawn: parseInt(m[5]),
              lost: parseInt(m[6]),
              pts: parseInt(m[7]),
            });
          }
        }
      }

      const findTeamStanding = (marketName: string): ParsedStanding | null => {
        const lower = marketName.toLowerCase();
        for (const s of parsedStandings) {
          const sLower = s.name.toLowerCase();
          if (sLower === lower || sLower.includes(lower) || lower.includes(sLower) ||
              sLower.split(" ").some((w: string) => w.length > 3 && lower.includes(w)) ||
              lower.split(" ").some((w: string) => w.length > 3 && sLower.includes(w))) {
            return s;
          }
        }
        return null;
      };

      const leaderPts = parsedStandings.length > 0 ? parsedStandings[0].pts : 0;
      const zone4th = parsedStandings.length >= 4 ? parsedStandings[3].pts : 0;
      const zone5th = parsedStandings.length >= 5 ? parsedStandings[4].pts : 0;
      const zone17th = parsedStandings.length >= 17 ? parsedStandings[16].pts : 0;
      const zone18th = parsedStandings.length >= 18 ? parsedStandings[17].pts : 0;

      const insights: any[] = [];

      for (const cat of categories) {
        const teamsWithData = cat.markets
          .map(m => ({ ...m, standing: findTeamStanding(m.name) }))
          .filter(t => t.standing !== null) as Array<{ name: string; yes_price: number; standing: NonNullable<ReturnType<typeof findTeamStanding>> }>;

        if (teamsWithData.length === 0) continue;

        let best: { team: string; price: number; insight: string; reasoning: string; score: number } | null = null;

        if (cat.id === "title-race") {
          for (const t of teamsWithData) {
            const gap = leaderPts - t.standing.pts;
            const expectedPrice = t.standing.position === 1 ? 70 : Math.max(1, 50 - gap * 4);
            const diff = expectedPrice - t.yes_price;
            if (diff > 0 && (!best || diff > best.score)) {
              const pos = `${t.standing.position}${ordinal(t.standing.position)}`;
              best = {
                team: t.name,
                price: t.yes_price,
                insight: t.standing.position === 1
                  ? `${t.name} leading the league but priced at just ${t.yes_price}%.`
                  : `${t.name} only ${gap} points behind the leaders but priced at just ${t.yes_price}%.`,
                reasoning: `Close to leaders, very low price.`,
                score: diff,
              };
            }
          }
        } else if (cat.id === "top4-race") {
          for (const t of teamsWithData) {
            const behindFourth = zone4th - t.standing.pts;
            const aboveFifth = t.standing.pts - zone5th;
            const pos = `${t.standing.position}${ordinal(t.standing.position)}`;

            if (t.standing.position <= 4) {
              const expectedMin = 40;
              const diff = expectedMin - t.yes_price;
              if (diff > 0 && (!best || diff > best.score)) {
                best = {
                  team: t.name,
                  price: t.yes_price,
                  insight: `${t.name} sitting ${pos}, ${aboveFifth} points above 5th, yet ${t.yes_price}% priced.`,
                  reasoning: `Currently in top four, low price.`,
                  score: diff,
                };
              }
            } else if (t.standing.position >= 5 && t.standing.position <= 8) {
              const diff = t.yes_price - (Math.max(5, 30 - behindFourth * 3));
              if (diff > 10 && (!best || t.yes_price > (best?.price || 0))) {
                best = {
                  team: t.name,
                  price: t.yes_price,
                  insight: `${t.name} sitting ${pos}, ${behindFourth} behind 4th, yet ${t.yes_price}% priced.`,
                  reasoning: `Outside top four, still highly priced.`,
                  score: diff,
                };
              }
            }
          }
        } else if (cat.id === "relegation") {
          for (const t of teamsWithData) {
            const aboveDrop = t.standing.pts - zone18th;
            const belowSafety = zone17th - t.standing.pts;
            const pos = `${t.standing.position}${ordinal(t.standing.position)}`;

            if (t.standing.position <= 14 && t.yes_price >= 10) {
              const score = t.yes_price - 5;
              if (!best || score > best.score) {
                best = {
                  team: t.name,
                  price: t.yes_price,
                  insight: `${t.name} ${pos} place, ${aboveDrop} points above the drop — ${t.yes_price}% seems high.`,
                  reasoning: `${pos} place team, low relegation odds.`,
                  score,
                };
              }
            } else if (t.standing.position >= 18 && t.yes_price <= 60) {
              const score = 70 - t.yes_price;
              if (!best || score > best.score) {
                best = {
                  team: t.name,
                  price: t.yes_price,
                  insight: `${t.name} in ${pos} place, ${belowSafety} points from safety — only ${t.yes_price}% priced.`,
                  reasoning: `Bottom placed, priced like safe team.`,
                  score,
                };
              }
            }
          }
        }

        if (best) {
          insights.push({
            categoryId: cat.id,
            team: best.team,
            currentPrice: best.price,
            direction: cat.id === "relegation" ? (best.price > 30 ? "overvalued" : "undervalued") : "undervalued",
            insight: best.insight,
            reasoning: best.reasoning,
          });
        }
      }

      const result = { insights };
      if (mispricingCache.size >= MAX_CACHE_ENTRIES) {
        const oldest = mispricingCache.keys().next().value;
        if (oldest) mispricingCache.delete(oldest);
      }
      mispricingCache.set(cacheKey, { data: result, ts: Date.now() });

      res.json(result);
    } catch (error: any) {
      console.error("[mispricing] Error generating insights:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  return httpServer;
}
