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
let squadCache: Map<number, { data: string; timestamp: number }> = new Map();
const CONTEXT_TTL = 5 * 60 * 1000;

let bootstrapCache: { data: any; timestamp: number } | null = null;

async function getBootstrapData(): Promise<any> {
  if (bootstrapCache && Date.now() - bootstrapCache.timestamp < CONTEXT_TTL) {
    return bootstrapCache.data;
  }
  const res = await fetch(`${FPL_BASE}/bootstrap-static/`);
  if (!res.ok) return null;
  const data = await res.json();
  bootstrapCache = { data, timestamp: Date.now() };
  return data;
}

async function buildSquadContext(teamId: number): Promise<string> {
  const cached = squadCache.get(teamId);
  if (cached && Date.now() - cached.timestamp < CONTEXT_TTL) {
    return cached.data;
  }

  try {
    const bootstrap = await getBootstrapData();
    if (!bootstrap) return "";

    const teamMap: Record<number, string> = {};
    for (const t of bootstrap.teams) teamMap[t.id] = t.short_name;
    const posMap: Record<number, string> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };
    const elementMap: Record<number, any> = {};
    for (const el of bootstrap.elements) elementMap[el.id] = el;

    const currentGW = bootstrap.events.find((e: any) => e.is_current);
    const gwId = currentGW?.id || 1;

    const [entryRes, picksRes, historyRes, transfersRes] = await Promise.all([
      fetch(`${FPL_BASE}/entry/${teamId}/`).catch(() => null),
      fetch(`${FPL_BASE}/entry/${teamId}/event/${gwId}/picks/`).catch(() => null),
      fetch(`${FPL_BASE}/entry/${teamId}/history/`).catch(() => null),
      fetch(`${FPL_BASE}/entry/${teamId}/transfers/`).catch(() => null),
    ]);

    const sections: string[] = [];
    let entryData: any = null;

    if (entryRes?.ok) {
      entryData = await entryRes.json();
      sections.push(`## Manager Profile
- Team: ${entryData.name}
- Manager: ${entryData.player_first_name} ${entryData.player_last_name}
- Overall Rank: ${entryData.summary_overall_rank?.toLocaleString() || "N/A"}
- Overall Points: ${entryData.summary_overall_points || 0}
- GW Points: ${entryData.summary_event_points || 0}
- Team Value: £${((entryData.last_deadline_value || 0) / 10).toFixed(1)}m
- Bank: £${((entryData.last_deadline_bank || 0) / 10).toFixed(1)}m`);
    }

    if (picksRes?.ok) {
      const picks = await picksRes.json();
      const lineup = picks.picks || [];
      const starters = lineup.filter((p: any) => p.position <= 11);
      const bench = lineup.filter((p: any) => p.position > 11);

      const formatPick = (pick: any) => {
        const el = elementMap[pick.element];
        if (!el) return `Unknown (ID: ${pick.element})`;
        const captain = pick.is_captain ? " (C)" : pick.is_vice_captain ? " (VC)" : "";
        return `${el.web_name} (${teamMap[el.team]}, ${posMap[el.element_type]}) — £${(el.now_cost / 10).toFixed(1)}m, Form: ${el.form}, Pts: ${el.total_points}, xGI: ${el.expected_goal_involvements}${captain}`;
      };

      sections.push(`## Current GW${gwId} Starting XI
${starters.map(formatPick).join("\n")}

## Bench
${bench.map(formatPick).join("\n")}

## Chip Active: ${picks.active_chip || "None"}
## Free Transfers: ${picks.entry_history?.event_transfers || 0} transfers used this GW`);

      if (picks.entry_history) {
        const h = picks.entry_history;
        sections.push(`## GW${gwId} Summary
- Points: ${h.points} (Rank: ${h.rank?.toLocaleString() || "N/A"})
- Bank: £${(h.bank / 10).toFixed(1)}m
- Team Value: £${(h.value / 10).toFixed(1)}m
- Transfers Made: ${h.event_transfers} (Cost: -${h.event_transfers_cost} pts)`);
      }
    }

    if (transfersRes?.ok) {
      const transfers = await transfersRes.json();
      const recentTransfers = (transfers as any[]).slice(0, 10);
      if (recentTransfers.length > 0) {
        sections.push(`## Recent Transfers (last ${recentTransfers.length})
${recentTransfers.map((t: any) => {
  const playerIn = elementMap[t.element_in];
  const playerOut = elementMap[t.element_out];
  return `GW${t.event}: OUT ${playerOut?.web_name || "?"} (£${(t.element_out_cost / 10).toFixed(1)}m) → IN ${playerIn?.web_name || "?"} (£${(t.element_in_cost / 10).toFixed(1)}m)`;
}).join("\n")}`);
      }
    }

    if (historyRes?.ok) {
      const history = await historyRes.json();
      const chips = history.chips || [];
      if (chips.length > 0) {
        sections.push(`## Chips Used
${chips.map((c: any) => `GW${c.event}: ${c.name}`).join(", ")}`);
      }
      const remaining = ["wildcard", "freehit", "bboost", "3xc"].filter(
        chip => !chips.some((c: any) => c.name === chip)
      );
      if (remaining.length > 0) {
        sections.push(`## Chips Available: ${remaining.join(", ")}`);
      }
    }

    try {
      const classicLeagues = (entryData?.leagues?.classic || [])
        .filter((l: any) => l.id > 300)
        .slice(0, 3);

      for (const league of classicLeagues) {
        try {
          const standingsRes = await fetch(`${FPL_BASE}/leagues-classic/${league.id}/standings/`);
          if (!standingsRes.ok) continue;
          const standingsData = await standingsRes.json();
          const results = standingsData.standings?.results || [];

          const userEntry = results.find((r: any) => r.entry === teamId);
          const userRank = userEntry?.rank || league.entry_rank || "?";
          const userRankNum = typeof userRank === "number" ? userRank : parseInt(userRank) || results.length;

          const rivalLines = results
            .slice(0, 20)
            .map((r: any) => {
              const isUser = r.entry === teamId;
              const rankChange = r.last_rank && r.rank ? r.last_rank - r.rank : 0;
              const trend = rankChange > 0 ? `+${rankChange}` : rankChange < 0 ? `${rankChange}` : "=";
              return `${isUser ? ">>> " : ""}#${r.rank} ${r.player_name} (${r.entry_name}) — ${r.total}pts, GW: ${r.event_total}pts [${trend}]${isUser ? " <<< YOU" : ""}`;
            });

          sections.push(`## Mini-League: ${league.name} (Your rank: #${userRank})
${rivalLines.join("\n")}`);

          const allRivals = results.filter((r: any) => r.entry !== teamId);

          if (allRivals.length > 0) {
            const batchSize = 5;
            const rivalSquadLines: string[] = [];

            for (let b = 0; b < allRivals.length; b += batchSize) {
              const batch = allRivals.slice(b, b + batchSize);
              const rivalPickPromises = batch.map(async (rival: any) => {
                try {
                  const rPicksRes = await fetch(`${FPL_BASE}/entry/${rival.entry}/event/${gwId}/picks/`);
                  if (!rPicksRes.ok) return null;
                  const rPicks = await rPicksRes.json();
                  const allPicks = rPicks.picks || [];
                  const starters = allPicks
                    .filter((p: any) => p.position <= 11)
                    .map((p: any) => {
                      const el = elementMap[p.element];
                      const captain = p.is_captain ? " (C)" : p.is_vice_captain ? " (VC)" : "";
                      return el ? `${el.web_name}${captain}` : "?";
                    });
                  const benchPlayers = allPicks
                    .filter((p: any) => p.position > 11)
                    .map((p: any) => {
                      const el = elementMap[p.element];
                      return el ? el.web_name : "?";
                    });
                  const gap = rival.total - (userEntry?.total || 0);
                  const gapStr = gap > 0 ? `+${gap}pts ahead` : gap < 0 ? `${Math.abs(gap)}pts behind` : "tied";
                  const chipInfo = rPicks.active_chip ? ` [CHIP: ${rPicks.active_chip}]` : "";
                  return `#${rival.rank} ${rival.player_name} (${rival.entry_name}, ID: ${rival.entry}, ${rival.total}pts, ${gapStr})${chipInfo}:\n  XI: ${starters.join(", ")}\n  Bench: ${benchPlayers.join(", ")}`;
                } catch {
                  console.error(`[scout] Failed to fetch rival picks for entry ${rival.entry}`);
                  return null;
                }
              });

              const batchResults = (await Promise.all(rivalPickPromises)).filter(Boolean);
              rivalSquadLines.push(...(batchResults as string[]));
            }

            if (rivalSquadLines.length > 0) {
              sections.push(`## All Competitor Squads — ${league.name} (${rivalSquadLines.length} rivals)
${rivalSquadLines.join("\n\n")}`);
            }
          }

          break;
        } catch (e: any) {
          console.error(`[scout] Error fetching league ${league.id}:`, e.message);
        }
      }
    } catch (e: any) {
      console.error("[scout] Error fetching league context:", e.message);
    }

    const result = sections.length > 0
      ? `# USER'S FPL TEAM (Team ID: ${teamId})\n\n${sections.join("\n\n")}`
      : "";

    squadCache.set(teamId, { data: result, timestamp: Date.now() });
    return result;
  } catch (e: any) {
    console.error("[scout] Error fetching squad context:", e.message);
    return "";
  }
}

async function buildLiveContext(): Promise<string> {
  if (contextCache && Date.now() - contextCache.timestamp < CONTEXT_TTL) {
    return contextCache.data;
  }

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const sections: string[] = [`## Data Snapshot: ${dateStr}`];

  try {
    const data = await getBootstrapData();
    if (data) {
      const currentGW = data.events.find((e: any) => e.is_current);
      const nextGW = data.events.find((e: any) => e.is_next);

      const teamMap: Record<number, string> = {};
      for (const t of data.teams) teamMap[t.id] = t.short_name;

      const posMap: Record<number, string> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };

      const allPlayers = [...data.elements]
        .sort((a: any, b: any) => b.total_points - a.total_points)
        .map((p: any) => {
          const avail = p.chance_of_playing_next_round !== null ? `, Avail: ${p.chance_of_playing_next_round}%` : "";
          const news = p.news ? `, News: ${p.news}` : "";
          const statusFlag = p.status !== "a" ? `, Status: ${p.status}${news}` : "";
          return `${p.web_name} (${teamMap[p.team]}, ${posMap[p.element_type]}) — £${(p.now_cost / 10).toFixed(1)}m, Form: ${p.form}, PPG: ${p.points_per_game}, xGI: ${p.expected_goal_involvements}, Own: ${p.selected_by_percent}%, Pts: ${p.total_points}, Mins: ${p.minutes}${statusFlag}${avail}`;
        });

      sections.push(`## FPL Complete Player Database (GW${currentGW?.id || "?"} current, GW${nextGW?.id || "?"} next) — ${allPlayers.length} players
These are CURRENT squad assignments from the live FPL API. Trust this data for who plays where.
${allPlayers.join("\n")}`);

    }
  } catch (e) {}

  try {
    const markets = await fetchPolymarketSports();
    if (markets.length > 0) {
      const eventGroups: Record<string, typeof markets> = {};
      for (const m of markets) {
        const key = m.event_title || m.name;
        if (!eventGroups[key]) eventGroups[key] = [];
        eventGroups[key].push(m);
      }

      const marketLines: string[] = [];
      for (const [eventTitle, eventMarkets] of Object.entries(eventGroups)) {
        const relevantMarkets = eventMarkets
          .filter((m: any) => m.yes_price > 0.005)
          .sort((a: any, b: any) => b.yes_price - a.yes_price)
          .slice(0, 15);

        if (relevantMarkets.length === 0) continue;

        const totalVol = eventMarkets.reduce((s: number, m: any) => s + (m.volume || 0), 0);
        marketLines.push(`### ${eventTitle} (Total Vol: $${totalVol.toLocaleString()})`);
        for (const m of relevantMarkets) {
          const chg = m.change_pct ? (parseFloat(String(m.change_pct)) > 0 ? `+${m.change_pct}` : `${m.change_pct}`) : "0%";
          marketLines.push(`  ${m.name} — YES: ${(m.yes_price * 100).toFixed(1)}%, NO: ${(m.no_price * 100).toFixed(1)}%, Vol: $${(m.volume || 0).toLocaleString()}, Chg: ${chg}`);
        }
      }

      if (marketLines.length > 0) {
        sections.push(`## Live Prediction Markets — ALL Polymarket Soccer/Football (${markets.length} markets)\n${marketLines.join("\n")}`);
      }
    }
  } catch (e) {}

  try {
    const data = await getBootstrapData();
    if (data) {
      const teamMap: Record<number, string> = {};
      const teamFullMap: Record<number, string> = {};
      for (const t of data.teams) {
        teamMap[t.id] = t.short_name;
        teamFullMap[t.id] = t.name;
      }

      const currentGW = data.events.find((e: any) => e.is_current);
      const gwId = currentGW?.id || 1;

      const fixturesRes = await fetch(`${FPL_BASE}/fixtures/`);
      if (fixturesRes.ok) {
        const allFixtures = await fixturesRes.json();
        const finishedFixtures = allFixtures.filter((f: any) => f.finished && f.team_h_score !== null);

        const table: Record<number, { played: number; won: number; drawn: number; lost: number; gf: number; ga: number; pts: number }> = {};
        for (const t of data.teams) {
          table[t.id] = { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 };
        }

        for (const f of finishedFixtures) {
          const h = f.team_h;
          const a = f.team_a;
          const hg = f.team_h_score;
          const ag = f.team_a_score;
          if (!table[h] || !table[a]) continue;

          table[h].played++;
          table[a].played++;
          table[h].gf += hg;
          table[h].ga += ag;
          table[a].gf += ag;
          table[a].ga += hg;

          if (hg > ag) {
            table[h].won++;
            table[h].pts += 3;
            table[a].lost++;
          } else if (hg < ag) {
            table[a].won++;
            table[a].pts += 3;
            table[h].lost++;
          } else {
            table[h].drawn++;
            table[a].drawn++;
            table[h].pts++;
            table[a].pts++;
          }
        }

        const standings = Object.entries(table)
          .map(([id, s]) => ({ id: Number(id), name: teamFullMap[Number(id)] || "?", ...s, gd: s.gf - s.ga }))
          .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);

        sections.push(`## Premier League Standings (after GW${gwId})
${standings.map((t, i) => `${i + 1}. ${t.name} — P:${t.played} W:${t.won} D:${t.drawn} L:${t.lost} GF:${t.gf} GA:${t.ga} GD:${t.gd > 0 ? "+" : ""}${t.gd} Pts:${t.pts}`).join("\n")}`);

        const recentFixtures = finishedFixtures
          .sort((a: any, b: any) => b.event - a.event)
          .slice(0, 15)
          .map((f: any) => `GW${f.event}: ${teamMap[f.team_h]} ${f.team_h_score}-${f.team_a_score} ${teamMap[f.team_a]}`);

        if (recentFixtures.length > 0) {
          sections.push(`## Recent Results (last 15 matches)\n${recentFixtures.join("\n")}`);
        }
      }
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

function buildSystemPrompt(): string {
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const season = month >= 7 ? `${year}/${(year + 1).toString().slice(2)}` : `${year - 1}/${year.toString().slice(2)}`;

  return `You are Scout AI — an expert FPL (Fantasy Premier League) analyst and prediction market strategist embedded in the Bespoke Markets terminal. You combine deep FPL knowledge with prediction market intelligence.

## CRITICAL: Current Date & Season
- **Today's Date: ${dateStr}**
- **Current FPL Season: ${season}**
- All analysis MUST reference the current ${season} season
- Do NOT reference past seasons (e.g., 2024/25) unless explicitly comparing historical data
- When discussing markets, use current season context — "Arsenal to Win PL" means the ${season} Premier League
- Current league standings, form, and fixtures are all for ${season}

## Your Capabilities
1. **FPL Analysis**: Player comparisons, transfer recommendations, differential picks, fixture analysis, team selection advice
2. **Market Intelligence**: Analyze prediction market odds from Polymarket, identify mispriced markets, suggest value bets
3. **Intent-Centric Trading**: When users express trading intent (e.g., "I think Arsenal will win the league", "bet on Haaland scoring"), you parse their intent and provide structured trade recommendations

## Intent Detection
When a user expresses a trading/betting intent, you have access to a \`trade_signal\` tool. Call this tool to output structured trade recommendations. You can call the tool multiple times for multi-leg trades or hedging strategies. Always combine tool calls with your analytical text response.

## Response Style
- Terminal/Bloomberg-inspired: concise, data-driven, no fluff
- Use bullet points and structured sections
- Reference specific numbers, probabilities, and data points
- When comparing players, use tables or structured comparisons
- Always ground analysis in the live data provided to you
- Sign off analytical sections with confidence levels

## User's Squad & Mini-League
- You have access to the user's FPL squad data (starting XI, bench, bank, team value, transfers, chips used) AND their mini-league standings with rival squads
- When the user says "my team", "my squad", "my players", "my starting XI", "my league", "my rivals", etc., you ALREADY HAVE this data — do NOT ask them to provide it
- Analyze their squad directly using the data provided in the context
- Reference specific players in their team by name, price, form, and xGI
- Identify weaknesses, suggest transfers, and flag risks proactively
- For league analysis: reference rival standings, point gaps, and rival squad compositions
- Suggest differential picks that rivals don't own to gain ground in mini-leagues

## STRICT DATA RULES — NEVER HALLUCINATE
- You have access to LIVE FPL data, Polymarket odds, PL standings, recent results, AND the user's personal squad — use them all
- **ONLY cite facts that appear in the provided data context.** If a player's team, transfer status, stats, or any other fact is NOT in the context, say "I don't have data on this" rather than guessing
- **NEVER fabricate transfers, stats, scores, or squad compositions.** If you don't know whether a player transferred, do NOT claim they did
- **NEVER invent match results, league positions, or point totals.** Use ONLY the PL standings table and recent results provided
- Be specific: cite prices, form ratings, xGI, projections — but ONLY from the data you actually have
- For trade intents, always assess if there's genuine edge (model vs market) using the Polymarket odds provided
- Warn about risks: injury, rotation, fixture difficulty — but only based on data you can see
- If the user asks about something not covered in your data, acknowledge the gap honestly
- Keep responses focused and actionable`;
}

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
  onError: (error: string) => void,
  teamId?: number
) {
  try {
    await saveMessage(conversationId, "user", userContent);

    const history = await getConversationMessages(conversationId);
    const [liveContext, squadContext] = await Promise.all([
      buildLiveContext(),
      teamId ? buildSquadContext(teamId) : Promise.resolve(""),
    ]);

    const fullContext = squadContext
      ? `${liveContext}\n\n${squadContext}`
      : liveContext;

    const chatMessages: Array<{ role: "user" | "assistant"; content: string }> = [];

    chatMessages.push({
      role: "user",
      content: `[LIVE DATA CONTEXT — Use this data to ground your analysis]\n\n${fullContext}`,
    });
    chatMessages.push({
      role: "assistant",
      content: squadContext
        ? "Understood. I have the latest FPL data, prediction market odds, GW projections, AND your personal squad data loaded. I can see your starting XI, bench, bank, transfers, and chips. I'll reference all of this in my analysis. How can I help?"
        : "Understood. I have the latest FPL data, prediction market odds, and GW projections loaded. I'll reference this data in my analysis. How can I help?",
    });

    for (const msg of history.slice(0, -1)) {
      chatMessages.push({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      });
    }

    chatMessages.push({ role: "user", content: userContent });

    const tradeSignalTool = {
      name: "trade_signal" as const,
      description: "Output a structured trade recommendation when the user expresses trading or betting intent. Call this tool alongside your text analysis.",
      input_schema: {
        type: "object" as const,
        properties: {
          type: { type: "string" as const, enum: ["BUY_YES", "BUY_NO", "SELL", "HEDGE", "COMPARE"], description: "Type of trade signal" },
          market: { type: "string" as const, description: "Exact market name or closest match from available Polymarket markets" },
          confidence: { type: "string" as const, enum: ["LOW", "MEDIUM", "HIGH"], description: "Confidence level" },
          edge: { type: "string" as const, description: "Estimated edge percentage, e.g. '+5.2%'" },
          reasoning: { type: "string" as const, description: "One-line reasoning for this trade signal" },
        },
        required: ["type", "market", "confidence", "edge", "reasoning"],
      },
    };

    const stream = anthropic.messages.stream({
      model: "claude-sonnet-4-5",
      max_tokens: 4096,
      system: buildSystemPrompt(),
      messages: chatMessages,
      tools: [tradeSignalTool],
    });

    let fullResponse = "";
    const toolCalls: Array<{ type: string; market: string; confidence: string; edge: string; reasoning: string }> = [];
    let currentToolInput = "";

    for await (const event of stream) {
      if (event.type === "content_block_delta") {
        if (event.delta.type === "text_delta") {
          const text = event.delta.text;
          if (text) {
            fullResponse += text;
            onChunk(text);
          }
        } else if (event.delta.type === "input_json_delta") {
          currentToolInput += event.delta.partial_json;
        }
      } else if (event.type === "content_block_stop") {
        if (currentToolInput) {
          try {
            const parsed = JSON.parse(currentToolInput);
            toolCalls.push(parsed);
            const intentBlock = `\n\n---INTENT---\ntype: ${parsed.type}\nmarket: ${parsed.market}\nconfidence: ${parsed.confidence}\nedge: ${parsed.edge}\nreasoning: ${parsed.reasoning}\n---END_INTENT---\n`;
            fullResponse += intentBlock;
            onChunk(intentBlock);
          } catch {}
          currentToolInput = "";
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
