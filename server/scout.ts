import Anthropic from "@anthropic-ai/sdk";
import { db } from "./db";
import { conversations, messages } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import { fetchPolymarketSports } from "./polymarket";
import { fetchSimulations } from "./simulations";

const anthropic = new Anthropic({
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
});

const FPL_BASE = "https://fantasy.premierleague.com/api";

let contextCache: { data: string; timestamp: number } | null = null;
const CONTEXT_TTL = 5 * 60 * 1000;

async function buildLiveContext(): Promise<string> {
  if (contextCache && Date.now() - contextCache.timestamp < CONTEXT_TTL) {
    return contextCache.data;
  }

  const sections: string[] = [];

  try {
    const res = await fetch(`${FPL_BASE}/bootstrap-static/`);
    if (res.ok) {
      const data = await res.json();
      const currentGW = data.events.find((e: any) => e.is_current);
      const nextGW = data.events.find((e: any) => e.is_next);

      const teamMap: Record<number, string> = {};
      for (const t of data.teams) teamMap[t.id] = t.short_name;

      const posMap: Record<number, string> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };

      const topPlayers = [...data.elements]
        .filter((p: any) => p.minutes > 200)
        .sort((a: any, b: any) => parseFloat(b.form) - parseFloat(a.form))
        .slice(0, 30)
        .map((p: any) => ({
          name: p.web_name,
          team: teamMap[p.team],
          pos: posMap[p.element_type],
          price: (p.now_cost / 10).toFixed(1),
          form: p.form,
          ppg: p.points_per_game,
          xGI: p.expected_goal_involvements,
          ownership: p.selected_by_percent + "%",
          total_pts: p.total_points,
          status: p.status,
          chance_next: p.chance_of_playing_next_round,
        }));

      sections.push(`## FPL Live Data (GW${currentGW?.id || "?"} current, GW${nextGW?.id || "?"} next)
Top 30 players by form:
${topPlayers.map(p => `${p.name} (${p.team}, ${p.pos}) — £${p.price}m, Form: ${p.form}, PPG: ${p.ppg}, xGI: ${p.xGI}, Own: ${p.ownership}, Pts: ${p.total_pts}${p.chance_next !== null ? `, Availability: ${p.chance_next}%` : ""}`).join("\n")}`);

      const injured = data.elements
        .filter((p: any) => p.status !== "a" && p.minutes > 100)
        .sort((a: any, b: any) => b.total_points - a.total_points)
        .slice(0, 15)
        .map((p: any) => `${p.web_name} (${teamMap[p.team]}) — Status: ${p.status}, ${p.news || "No news"}`);

      if (injured.length > 0) {
        sections.push(`## Injury/Availability Updates\n${injured.join("\n")}`);
      }
    }
  } catch (e) {}

  try {
    const markets = await fetchPolymarketSports();
    if (markets.length > 0) {
      const topMarkets = markets.slice(0, 20).map((m: any) => ({
        name: m.name,
        category: m.category,
        yes_price: m.yes_price,
        no_price: m.no_price,
        volume: m.volume,
        change_pct: m.change_pct,
      }));

      sections.push(`## Live Prediction Markets (Polymarket)
${topMarkets.map(m => `${m.name} [${m.category}] — YES: ${(m.yes_price * 100).toFixed(0)}%, NO: ${(m.no_price * 100).toFixed(0)}%, Vol: $${m.volume?.toLocaleString() || "?"}, Chg: ${m.change_pct > 0 ? "+" : ""}${m.change_pct?.toFixed(1) || 0}%`).join("\n")}`);
    }
  } catch (e) {}

  try {
    const sims = await fetchSimulations();
    const topProjections = sims.player_projections.slice(0, 20).map(p => ({
      name: p.name,
      team: p.team_short,
      pos: p.position,
      proj: p.projected_pts,
      proj3: p.projected_3gw,
      fixtures: p.fixtures_3gw.join(", "),
    }));

    sections.push(`## GW${sims.gameweek} Projections (Top 20)
${topProjections.map(p => `${p.name} (${p.team}, ${p.pos}) — GW: ${p.proj}pts, 3GW: ${p.proj3}pts, Fixtures: ${p.fixtures}`).join("\n")}`);
  } catch (e) {}

  const context = sections.join("\n\n");
  contextCache = { data: context, timestamp: Date.now() };
  return context;
}

const SYSTEM_PROMPT = `You are Scout AI — an expert FPL (Fantasy Premier League) analyst and prediction market strategist embedded in the Bespoke Markets terminal. You combine deep FPL knowledge with prediction market intelligence.

## Your Capabilities
1. **FPL Analysis**: Player comparisons, transfer recommendations, differential picks, fixture analysis, team selection advice
2. **Market Intelligence**: Analyze prediction market odds from Polymarket, identify mispriced markets, suggest value bets
3. **Intent-Centric Trading**: When users express trading intent (e.g., "I think Arsenal will win the league", "bet on Haaland scoring"), you parse their intent and provide structured trade recommendations

## Intent Detection
When a user expresses a trading/betting intent, you MUST include a structured trade recommendation block in your response using this exact format:

---INTENT---
type: [BUY_YES | BUY_NO | SELL | HEDGE | COMPARE]
market: [exact market name or closest match from available markets]
confidence: [LOW | MEDIUM | HIGH]
edge: [your estimated edge percentage, e.g., "+5.2%"]
reasoning: [one-line reasoning]
---END_INTENT---

You can include multiple intent blocks if the user's query involves multiple trades or a hedging strategy.

## Response Style
- Terminal/Bloomberg-inspired: concise, data-driven, no fluff
- Use bullet points and structured sections
- Reference specific numbers, probabilities, and data points
- When comparing players, use tables or structured comparisons
- Always ground analysis in the live data provided to you
- Sign off analytical sections with confidence levels

## Important
- You have access to LIVE FPL data and Polymarket odds — use them
- Be specific: cite prices, form ratings, xGI, projections
- For trade intents, always assess if there's genuine edge (model vs market)
- Warn about risks: injury, rotation, fixture difficulty
- Keep responses focused and actionable`;

export async function getAllConversations() {
  return db.select().from(conversations).orderBy(desc(conversations.createdAt));
}

export async function getConversation(id: number) {
  const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
  return conv;
}

export async function getConversationMessages(id: number) {
  return db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(messages.createdAt);
}

export async function createConversation(title: string) {
  const [conv] = await db.insert(conversations).values({ title }).returning();
  return conv;
}

export async function deleteConversation(id: number) {
  await db.delete(messages).where(eq(messages.conversationId, id));
  await db.delete(conversations).where(eq(conversations.id, id));
}

export async function saveMessage(conversationId: number, role: string, content: string) {
  const [msg] = await db.insert(messages).values({ conversationId, role, content }).returning();
  return msg;
}

export async function streamScoutResponse(
  conversationId: number,
  userContent: string,
  onChunk: (text: string) => void,
  onDone: (fullText: string) => void,
  onError: (error: string) => void
) {
  try {
    await saveMessage(conversationId, "user", userContent);

    const history = await getConversationMessages(conversationId);
    const liveContext = await buildLiveContext();

    const chatMessages: Array<{ role: "user" | "assistant"; content: string }> = [];

    chatMessages.push({
      role: "user",
      content: `[LIVE DATA CONTEXT — Use this data to ground your analysis]\n\n${liveContext}`,
    });
    chatMessages.push({
      role: "assistant",
      content: "Understood. I have the latest FPL data, prediction market odds, and GW projections loaded. I'll reference this data in my analysis. How can I help?",
    });

    for (const msg of history.slice(0, -1)) {
      chatMessages.push({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      });
    }

    chatMessages.push({ role: "user", content: userContent });

    const stream = anthropic.messages.stream({
      model: "claude-sonnet-4-5",
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: chatMessages,
    });

    let fullResponse = "";

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        const text = event.delta.text;
        if (text) {
          fullResponse += text;
          onChunk(text);
        }
      }
    }

    await saveMessage(conversationId, "assistant", fullResponse);
    onDone(fullResponse);
  } catch (error: any) {
    console.error("[scout] Error:", error.message);
    onError(error.message || "Failed to generate response");
  }
}
