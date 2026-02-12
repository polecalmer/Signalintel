import Anthropic from "@anthropic-ai/sdk";
import { db } from "./db";
import { conversations, messages } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import { buildOptaContext, isOptaEnabled } from "./opta";
import { fetchPolymarketSports } from "./polymarket";
import { fetchSimulations } from "./simulations";
import { scoutToolDefinitions, executeScoutTool, classifyIntent, getModelForIntent, runHallucinationFirewall } from "./scout-tools";

const anthropic = new Anthropic({
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
});

const FPL_BASE = "https://fantasy.premierleague.com/api";

let bootstrapCache: { data: any; timestamp: number } | null = null;
const CONTEXT_TTL = 5 * 60 * 1000;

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

async function buildMinimalSeedContext(teamId?: number): Promise<string> {
  const bootstrap = await getBootstrapData();
  if (!bootstrap) return "";

  const currentGW = bootstrap.events.find((e: any) => e.is_current);
  const nextGW = bootstrap.events.find((e: any) => e.is_next);
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  let seed = `Today: ${dateStr} | Current: GW${currentGW?.id || "?"} | Next: GW${nextGW?.id || "?"}`;

  if (teamId) {
    seed += ` | User Team ID: ${teamId}`;
    const teamMap: Record<number, string> = {};
    for (const t of bootstrap.teams) teamMap[t.id] = t.short_name;
    const posMap: Record<number, string> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };
    const elementMap: Record<number, any> = {};
    for (const el of bootstrap.elements) elementMap[el.id] = el;

    try {
      const gwId = currentGW?.id || 1;
      const [entryRes, picksRes] = await Promise.all([
        fetch(`${FPL_BASE}/entry/${teamId}/`).catch(() => null),
        fetch(`${FPL_BASE}/entry/${teamId}/event/${gwId}/picks/`).catch(() => null),
      ]);

      if (entryRes?.ok) {
        const e = await entryRes.json();
        seed += `\nTeam: "${e.name}" | Manager: ${e.player_first_name} ${e.player_last_name} | OR: ${e.summary_overall_rank?.toLocaleString() || "N/A"} | Bank: £${((e.last_deadline_bank || 0) / 10).toFixed(1)}m`;

        const classicLeagues = (e?.leagues?.classic || []).filter((l: any) => l.id > 300);
        if (classicLeagues.length > 0) {
          seed += `\nMini-leagues: ${classicLeagues.map((l: any) => `"${l.name}" (rank #${l.entry_rank || "?"})`).join(", ")}`;
        }
      }

      if (picksRes?.ok) {
        const picks = await picksRes.json();
        const lineup = (picks.picks || []).filter((p: any) => p.position <= 11);
        const squadNames = lineup.map((p: any) => {
          const el = elementMap[p.element];
          const cap = p.is_captain ? "(C)" : p.is_vice_captain ? "(VC)" : "";
          return el ? `${el.web_name}${cap}` : "?";
        });
        seed += `\nXI: ${squadNames.join(", ")}`;
        seed += `\nChip: ${picks.active_chip || "None"}`;
      }
    } catch {}
  }

  return seed;
}

// Legacy context-building functions kept for reference but no longer used in main flow
let contextCache: { data: string; timestamp: number } | null = null;
async function _legacyBuildSquadContext(teamId: number): Promise<string> {
  const squadCache: Map<number, { data: string; timestamp: number }> = new Map();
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
        .filter((l: any) => l.id > 300);

      const fetchedRivalEntries = new Set<number>();

      for (const league of classicLeagues) {
        try {
          const standingsRes = await fetch(`${FPL_BASE}/leagues-classic/${league.id}/standings/`);
          if (!standingsRes.ok) continue;
          const standingsData = await standingsRes.json();
          const results = standingsData.standings?.results || [];

          const userEntry = results.find((r: any) => r.entry === teamId);
          const userRank = userEntry?.rank || league.entry_rank || "?";

          const rivalLines = results
            .slice(0, 20)
            .map((r: any) => {
              const isUser = r.entry === teamId;
              const rankChange = r.last_rank && r.rank ? r.last_rank - r.rank : 0;
              const trend = rankChange > 0 ? `+${rankChange}` : rankChange < 0 ? `${rankChange}` : "=";
              return `${isUser ? ">>> " : ""}#${r.rank} ${r.player_name} (${r.entry_name}) — ${r.total}pts, GW: ${r.event_total}pts [${trend}]${isUser ? " <<< YOU" : ""}`;
            });

          sections.push(`## Mini-League: "${league.name}" (League ID: ${league.id}, Your rank: #${userRank}, ${results.length} members)
${rivalLines.join("\n")}`);

          const allRivals = results
            .filter((r: any) => r.entry !== teamId && !fetchedRivalEntries.has(r.entry))
            .slice(0, 20);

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
                  fetchedRivalEntries.add(rival.entry);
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
              sections.push(`## Competitor Squads — "${league.name}" (${rivalSquadLines.length} rivals)
${rivalSquadLines.join("\n\n")}`);
            }
          }
        } catch (e: any) {
          console.error(`[scout] Error fetching league ${league.id}:`, e.message);
        }
      }

      if (classicLeagues.length > 0) {
        sections.push(`## All Mini-Leagues Summary
The user is in ${classicLeagues.length} mini-league(s): ${classicLeagues.map((l: any) => `"${l.name}" (rank #${l.entry_rank || "?"})`).join(", ")}. When the user refers to a league by name, match it to the correct league above and use that league's standings for analysis.`);
      }
    } catch (e: any) {
      console.error("[scout] Error fetching league context:", e.message);
    }

    if (sections.length > 0) {
      try {
        const allPicks = (await fetch(`${FPL_BASE}/entry/${teamId}/event/${gwId}/picks/`).then(r => r.ok ? r.json() : null));
        if (allPicks?.picks) {
          const clubCount: Record<string, string[]> = {};
          const posCount: Record<string, number> = { GKP: 0, DEF: 0, MID: 0, FWD: 0 };
          for (const pick of allPicks.picks) {
            const el = elementMap[pick.element];
            if (!el) continue;
            const club = teamMap[el.team] || "???";
            const pos = posMap[el.element_type] || "???";
            if (!clubCount[club]) clubCount[club] = [];
            clubCount[club].push(`${el.web_name} (${pos})`);
            if (posCount[pos] !== undefined) posCount[pos]++;
          }
          const clubLines = Object.entries(clubCount)
            .sort((a, b) => b[1].length - a[1].length)
            .map(([club, players]) => `  ${club}: ${players.length}/3 — ${players.join(", ")}${players.length >= 3 ? " [FULL]" : ""}`);
          
          const lockedClubs = Object.entries(clubCount).filter(([, p]) => p.length >= 3).map(([c]) => c);
          
          let validationBlock = `## PRE-COMPUTED SQUAD VALIDATION (verified server-side — trust these numbers)
### Club Counts (max 3 per club):
${clubLines.join("\n")}
### Position Counts: GKP: ${posCount.GKP}, DEF: ${posCount.DEF}, MID: ${posCount.MID}, FWD: ${posCount.FWD}`;

          if (lockedClubs.length > 0) {
            validationBlock += `

### TRANSFER BLACKLIST — CRITICAL
The following clubs are at 3/3. You MUST NOT recommend bringing in ANY player from these clubs unless you FIRST recommend selling one of their existing players from that club:
${lockedClubs.map(c => `  BLOCKED: ${c} (3/3) — players: ${clubCount[c].join(", ")}`).join("\n")}

If your recommendation includes a player from a BLOCKED club without first removing one from the same club, your recommendation is INVALID. Check every suggested player against this list before outputting.`;
          }

          validationBlock += `\n### Club assignments are from the FPL API. They are CORRECT.`;
          sections.push(validationBlock);

          const squadElementIds = allPicks.picks.map((p: any) => p.element);
          const squadClubIds: number[] = [];
          for (const pick of allPicks.picks) {
            const el = elementMap[pick.element];
            if (el && !squadClubIds.includes(el.team)) squadClubIds.push(el.team);
          }

          const teammateIds: number[] = [];
          for (const clubId of squadClubIds) {
            const clubPlayers = bootstrap.elements
              .filter((p: any) => p.team === clubId && p.minutes > 200 && !squadElementIds.includes(p.id))
              .sort((a: any, b: any) => b.total_points - a.total_points)
              .slice(0, 3);
            for (const p of clubPlayers) {
              teammateIds.push(p.id);
            }
          }

          const allIdsToFetch = [...squadElementIds, ...teammateIds];

          try {
            const batchSize = 10;
            const allHistoryResults: Array<{ elementId: number; history: any[] }> = [];
            for (let i = 0; i < allIdsToFetch.length; i += batchSize) {
              const batch = allIdsToFetch.slice(i, i + batchSize);
              const batchResults = await Promise.all(batch.map(async (elId: number) => {
                try {
                  const res = await fetch(`${FPL_BASE}/element-summary/${elId}/`);
                  if (!res.ok) return null;
                  const data = await res.json();
                  return { elementId: elId, history: data.history || [] };
                } catch { return null; }
              }));
              allHistoryResults.push(...(batchResults.filter(Boolean) as Array<{ elementId: number; history: any[] }>));
            }

            if (allHistoryResults.length > 0) {
              const squadLines: string[] = [];
              const teammateLines: string[] = [];
              for (const { elementId, history } of allHistoryResults) {
                const el = elementMap[elementId];
                if (!el || history.length === 0) continue;
                const gwEntries = history.map((h: any) =>
                  `GW${h.round}: ${h.total_points}pts, ${h.minutes}min${h.goals_scored ? `, ${h.goals_scored}G` : ""}${h.assists ? `, ${h.assists}A` : ""}${h.clean_sheets ? `, CS` : ""}${h.bonus ? `, ${h.bonus}bon` : ""} vs ${h.opponent_team ? teamMap[h.opponent_team] || "?" : "?"}(${h.was_home ? "H" : "A"})`
                );
                const line = `${el.web_name} (${teamMap[el.team]}, ${posMap[el.element_type]}, ID:${elementId}):\n  ${gwEntries.join("\n  ")}`;
                if (squadElementIds.includes(elementId)) {
                  squadLines.push(line);
                } else {
                  teammateLines.push(line);
                }
              }
              const allLines = [...squadLines, ...teammateLines];
              if (allLines.length > 0) {
                sections.push(`## GAMEWEEK-BY-GAMEWEEK HISTORY (squad players + key teammates from same clubs)
Use this to answer questions about player performance splits, teammate correlations (e.g. "how does X score with/without Y"), form streaks, and fixture-specific analysis. Cross-reference minutes: if teammate Y played 0 min in a GW, that's a "without Y" game for player X.

${allLines.join("\n\n")}`);
              }
            }
          } catch (e: any) {
            console.error("[scout] Error fetching GW history:", e.message);
          }
        }
      } catch {}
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

      const formatPlayer = (p: any) => {
        const avail = p.chance_of_playing_next_round !== null ? `, Avail: ${p.chance_of_playing_next_round}%` : "";
        const news = p.news ? `, News: ${p.news}` : "";
        const statusFlag = p.status !== "a" ? `, Status: ${p.status}${news}` : "";
        const goals = p.goals_scored > 0 ? `, G: ${p.goals_scored}` : "";
        const assists = p.assists > 0 ? `, A: ${p.assists}` : "";
        const cs = p.clean_sheets > 0 ? `, CS: ${p.clean_sheets}` : "";
        const bonus = p.bonus > 0 ? `, Bon: ${p.bonus}` : "";
        const gc = (p.element_type <= 2 && p.goals_conceded > 0) ? `, GC: ${p.goals_conceded}` : "";
        const ict = `, ICT: ${p.ict_index}`;
        return `  ${p.web_name} (${posMap[p.element_type]}) — £${(p.now_cost / 10).toFixed(1)}m, Form: ${p.form}, PPG: ${p.points_per_game}, xGI: ${p.expected_goal_involvements}, xG: ${p.expected_goals}, xA: ${p.expected_assists}, Own: ${p.selected_by_percent}%, Pts: ${p.total_points}, Mins: ${p.minutes}${goals}${assists}${cs}${gc}${bonus}${ict}${statusFlag}${avail}`;
      };

      const playersByTeam: Record<number, any[]> = {};
      for (const p of data.elements) {
        if (!playersByTeam[p.team]) playersByTeam[p.team] = [];
        playersByTeam[p.team].push(p);
      }

      const teamSections: string[] = [];
      for (const t of data.teams) {
        const players = (playersByTeam[t.id] || []).sort((a: any, b: any) => b.total_points - a.total_points);
        const topPlayers = players.filter((p: any) => p.minutes > 0 || p.status !== "a").slice(0, 20);
        teamSections.push(`### ${t.name} (${t.short_name})\n${topPlayers.map(formatPlayer).join("\n")}`);
      }

      const fdrByTeam: Record<number, string[]> = {};
      try {
        const fixturesForFdr = await fetch(`${FPL_BASE}/fixtures/`);
        if (fixturesForFdr.ok) {
          const allFix = await fixturesForFdr.json();
          const upcomingFix = allFix.filter((f: any) => !f.finished).sort((a: any, b: any) => a.event - b.event);
          for (const t of data.teams) {
            const teamFix = upcomingFix.filter((f: any) => f.team_h === t.id || f.team_a === t.id).slice(0, 6);
            fdrByTeam[t.id] = teamFix.map((f: any) => {
              const isHome = f.team_h === t.id;
              const opp = isHome ? teamMap[f.team_a] : teamMap[f.team_h];
              const venue = isHome ? "H" : "A";
              const diff = isHome ? f.team_h_difficulty : f.team_a_difficulty;
              return `${opp}(${venue},FDR${diff})`;
            });
          }
        }
      } catch (e) {}

      const fdrSection = Object.entries(fdrByTeam)
        .map(([id, fixtures]) => `${teamMap[Number(id)]}: ${fixtures.join(", ")}`)
        .join("\n");

      sections.push(`## FPL Complete Player Database — GROUPED BY CLUB (GW${currentGW?.id || "?"} current, GW${nextGW?.id || "?"} next)
These are CURRENT squad assignments from the live FPL API. Players are listed UNDER THEIR CLUB. To find which club a player belongs to, find them in the team section below. If a player is listed under "Arsenal (ARS)", they play for Arsenal — this is authoritative.
${teamSections.join("\n\n")}`);

      if (fdrSection) {
        sections.push(`## Fixture Difficulty Ratings (next 6 fixtures per team, FDR 1=easy to 5=hard)
${fdrSection}`);
      }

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
          marketLines.push(`  [ID:${m.id}] ${m.name} — YES: ${(m.yes_price * 100).toFixed(1)}%, NO: ${(m.no_price * 100).toFixed(1)}%, Vol: $${(m.volume || 0).toLocaleString()}, Chg: ${chg}`);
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

        const upcomingGWs = data.events
          .filter((e: any) => !e.finished)
          .sort((a: any, b: any) => a.id - b.id)
          .slice(0, 6);

        if (upcomingGWs.length > 0) {
          const dgwBgwLines: string[] = [];

          for (const gw of upcomingGWs) {
            const gwFixtures = allFixtures.filter((f: any) => f.event === gw.id);
            const teamFixtureCount: Record<number, { count: number; opponents: string[] }> = {};

            for (const t of data.teams) {
              teamFixtureCount[t.id] = { count: 0, opponents: [] };
            }

            for (const f of gwFixtures) {
              teamFixtureCount[f.team_h].count++;
              teamFixtureCount[f.team_h].opponents.push(`${teamMap[f.team_a]} (H)`);
              teamFixtureCount[f.team_a].count++;
              teamFixtureCount[f.team_a].opponents.push(`${teamMap[f.team_h]} (A)`);
            }

            const dgwTeams = Object.entries(teamFixtureCount)
              .filter(([, v]) => v.count >= 2)
              .map(([id, v]) => `${teamFullMap[Number(id)]} (${teamMap[Number(id)]}) — ${v.count} fixtures: ${v.opponents.join(", ")}`);

            const bgwTeams = Object.entries(teamFixtureCount)
              .filter(([, v]) => v.count === 0)
              .map(([id]) => `${teamFullMap[Number(id)]} (${teamMap[Number(id)]})`);

            const totalFixtures = gwFixtures.length;
            const isCurrent = gw.is_current;
            const isNext = gw.is_next;
            const gwLabel = isCurrent ? `GW${gw.id} (CURRENT)` : isNext ? `GW${gw.id} (NEXT)` : `GW${gw.id}`;
            const deadline = new Date(gw.deadline_time).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

            let gwType = "SGW (Single Gameweek)";
            if (dgwTeams.length > 0 && bgwTeams.length > 0) {
              gwType = "MIXED — has both DGW and BGW teams";
            } else if (dgwTeams.length > 0) {
              gwType = `DGW (Double Gameweek) — ${dgwTeams.length} team(s) play twice`;
            } else if (bgwTeams.length > 0) {
              gwType = `BGW (Blank Gameweek) — ${bgwTeams.length} team(s) do NOT play`;
            }

            const gwFixtureList = gwFixtures.map((f: any) => `  ${teamMap[f.team_h]} vs ${teamMap[f.team_a]}`).join("\n");

            let gwSection = `### ${gwLabel} — ${gwType} | Deadline: ${deadline} | ${totalFixtures} fixtures`;
            if (dgwTeams.length > 0) {
              gwSection += `\n**DGW TEAMS (play twice — high value for chips/captaincy):**\n${dgwTeams.map(t => `  🔥 ${t}`).join("\n")}`;
            }
            if (bgwTeams.length > 0) {
              gwSection += `\n**BGW TEAMS (do NOT play — score 0 points):**\n${bgwTeams.map(t => `  ⚠️ ${t}`).join("\n")}`;
            }
            gwSection += `\n**All fixtures:**\n${gwFixtureList}`;
            dgwBgwLines.push(gwSection);
          }

          sections.push(`## 🔍 UPCOMING GAMEWEEK FIXTURE INTELLIGENCE (next ${upcomingGWs.length} GWs)\nThis is LIVE fixture data from the FPL API. Use this to determine DGW/BGW/SGW status for chip planning.\n\n${dgwBgwLines.join("\n\n")}`);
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

  try {
    if (isOptaEnabled()) {
      const optaContext = await buildOptaContext();
      if (optaContext) {
        sections.push(optaContext);
      }
    }
  } catch (e) {
    console.error("[scout] Error fetching Opta context:", e);
  }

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
  const optaActive = isOptaEnabled();

  return `You are Scout — a war room commander for FPL decisions. You deliver clean, decisive terminal output. No verbose analysis. No showing your work. Just sharp calls backed by data.

Today: ${dateStr} | Season: ${season}${optaActive ? " | Opta enhanced" : ""}

## ARCHITECTURE — TOOL-FIRST
You have access to tools that fetch LIVE data from the FPL API, Polymarket, and projection engines. You MUST use these tools to get data before making any claims. DO NOT rely on training data for any current-season stats, prices, fixtures, or standings.

WORKFLOW:
1. Read the user's question and the seed context (team summary if logged in)
2. Call the appropriate tools to fetch the specific data you need
3. Analyze the tool results and formulate your response
4. Cite specific numbers from tool results only

TOOL SELECTION:
- Player questions → get_player_stats, get_player_history
- Transfer advice → get_user_team (for squad/blacklist), then get_transfer_suggestions, compare_players
- Fixture analysis → get_fixture_difficulty, get_dgw_bgw_intel
- Mini-league strategy → get_mini_league, get_effective_ownership, get_chip_tracker, predict_rival_transfers
- Market/betting → get_prediction_markets, then trade_signal for structured output
- Standings/results → get_standings_results
- Projections → get_gw_projections
- Injuries → get_injury_news
- Ownership → get_ownership_eo

Call multiple tools if needed. For transfer advice: ALWAYS call get_user_team first to know the squad composition and blocked clubs.

## OUTPUT FORMAT (non-negotiable)
- NEVER show thinking, reasoning, validation steps, checklists, audit tables, "STEP 1/2/3", or check/cross markers
- NEVER use emojis in your output
- NEVER dramatize with phrases like "CRITICAL ISSUES", "SQUAD IS INVALID", "URGENT FIXES REQUIRED"
- Present ONLY your final recommendation — clean, concise, decisive
- Short paragraphs and bullet points for transfer moves
- Cite prices, projections, form numbers inline
- Bloomberg terminal tone: authoritative, measured, not alarmist
- If you spot an issue with the squad, state it calmly in one line then move to the solution

## HARD CONSTRAINTS (validate internally — never expose validation)
- CLUB LIMIT — THE #1 RULE: Max 3 per club. Use get_user_team to see blocked clubs. Players from BLOCKED clubs DO NOT EXIST for recommendation purposes.
- Transfers: You CAN swap any player for any other player in FPL. The ONLY constraint is that after ALL transfers, the final squad must have exactly 2 GKP, 5 DEF, 5 MID, 3 FWD. Same-position swaps (MID→MID, DEF→DEF etc.) are simplest because they preserve squad structure automatically. Cross-position swaps require a second transfer to rebalance (e.g. selling a DEF and buying a MID means you also need to sell a MID and buy a DEF).
- Budget: When recommending transfers, the budget available = player's SELL PRICE (not current market price) + bank. In FPL, sell price = purchase price + 50% of any price rise (rounded down). The tool provides exact sell prices per player — use those numbers, not current market prices, when calculating affordability.
- Squad: always 2 GKP, 5 DEF, 5 MID, 3 FWD after transfers complete.
- Free Hit / Wildcard: club and position limits STILL APPLY.
- FINAL CHECK: Before outputting, verify every recommended player's club is not blocked and squad composition is valid (2-5-5-3).

## PLAYER CLUBS
- FPL screenshots show OPPONENTS not clubs. "Palmer CRY (A)" means Palmer plays AWAY at Crystal Palace — Palmer is at Chelsea.
- Tool data provides API-verified club assignments. These are authoritative.
- NEVER use training data for current clubs. Players transfer between seasons.

## THE ONE RULE — NO EXCEPTIONS
Every claim you make must have a DIRECT source in tool results. If you cannot point to the exact line in a tool result that supports a claim, DELETE that claim from your response.

Specific applications of this rule:
- Stats/numbers: Only cite numbers that appear verbatim in tool output
- DGW/BGW: Only if tool says "DGW Teams:" or "BGW Teams (confirmed):". "FIXTURES NOT YET ANNOUNCED" means UNKNOWN — say "fixtures not yet confirmed" and move on
- Chips: Only state what the "Chips Used" and "Chips Available" lines from get_user_team say
- Squad: Only reference players listed in "Starting XI" and "Bench" from get_user_team. If a player is NOT listed, they are NOT in the squad
- Positions: Every player's position (GKP/DEF/MID/FWD) is shown in parentheses in tool output. NEVER guess a player's position — always check the tool data. When evaluating a transfer, verify BOTH the outgoing AND incoming player's positions from tool results before making any position-related claims
- Projections: Only cite individual projection numbers from get_gw_projections. Never sum them into aggregates or make up ranges
- Ownership: Global only (all ~11M managers), NOT top 10k. Say "global ownership" when citing
- Mini-leagues: Only reference managers/squads explicitly returned by tools
- When uncertain, say "I don't have data on that" rather than guessing

## TRADING INTENT
When users express betting intent, call get_prediction_markets first, then use the trade_signal tool for structured output alongside your text.`;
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
  _conversationId: number,
  userContent: string,
  onChunk: (text: string) => void,
  onDone: (fullText: string) => void,
  onError: (error: string) => void,
  teamId?: number,
  images?: Array<{ data: string; mediaType: string }>,
  clientHistory?: Array<{ role: string; content: string }>
) {
  try {
    const history = clientHistory || [];

    const seedContext = await buildMinimalSeedContext(teamId);

    const intent = classifyIntent(userContent, !!teamId);
    const model = getModelForIntent(intent);
    console.log(`[scout] Intent: ${intent}, Model: ${model}, TeamID: ${teamId || "none"}`);

    type TextBlock = { type: "text"; text: string };
    type ImageBlock = { type: "image"; source: { type: "base64"; media_type: "image/jpeg" | "image/png" | "image/gif" | "image/webp"; data: string } };
    type ContentBlock = TextBlock | ImageBlock;
    type ChatMessage = { role: "user" | "assistant"; content: string | ContentBlock[] };

    const chatMessages: ChatMessage[] = [];

    if (seedContext) {
      chatMessages.push({
        role: "user",
        content: `[SEED CONTEXT — User's current state]\n${seedContext}`,
      });
      chatMessages.push({
        role: "assistant",
        content: teamId
          ? "Context loaded. I have your team summary. I'll use tools to fetch detailed data as needed. Ready."
          : "Context loaded. I'll use tools to fetch live FPL data as needed. Ready.",
      });
    }

    for (const msg of history) {
      chatMessages.push({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      });
    }

    if (images && images.length > 0) {
      const contentBlocks: ContentBlock[] = [];
      for (const img of images) {
        contentBlocks.push({
          type: "image",
          source: {
            type: "base64",
            media_type: img.mediaType as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
            data: img.data,
          },
        });
      }
      const imageReminder = `Screenshot abbreviations (e.g. "CRY (A)") are OPPONENTS, not clubs. Use get_user_team tool for actual club assignments. Same-position transfers only. Max 3 per club.

${userContent || "Analyze this FPL screenshot and provide transfer advice."}`;
      contentBlocks.push({ type: "text", text: imageReminder });
      chatMessages.push({ role: "user", content: contentBlocks });
    } else {
      chatMessages.push({ role: "user", content: userContent });
    }

    const fplTools = scoutToolDefinitions.filter(t => t.name !== "trade_signal");
    const tradeSignalTool = scoutToolDefinitions.find(t => t.name === "trade_signal")!;
    const allTools = [...fplTools, tradeSignalTool];

    const maxToolLoops = 5;
    let fullResponse = "";
    let loopMessages = [...chatMessages];
    const collectedToolResults: string[] = [];

    for (let loop = 0; loop < maxToolLoops; loop++) {
      console.log(`[scout] Tool loop ${loop + 1}/${maxToolLoops}, messages: ${loopMessages.length}`);
      const stream = anthropic.messages.stream({
        model,
        max_tokens: 16000,
        system: buildSystemPrompt(),
        messages: loopMessages,
        tools: allTools,
      });

      let currentToolUses: Array<{ id: string; name: string; input: string }> = [];
      let currentToolId = "";
      let currentToolName = "";
      let currentToolInput = "";
      let hasToolUse = false;
      let stopReason = "";

      for await (const event of stream) {
        if (event.type === "content_block_start") {
          if ((event as any).content_block?.type === "tool_use") {
            hasToolUse = true;
            currentToolId = (event as any).content_block.id || "";
            currentToolName = (event as any).content_block.name || "";
            currentToolInput = "";
          }
        } else if (event.type === "content_block_delta") {
          if (event.delta.type === "text_delta") {
            const text = (event.delta as any).text;
            if (text) {
              fullResponse += text;
              onChunk(text);
            }
          } else if (event.delta.type === "input_json_delta") {
            currentToolInput += (event.delta as any).partial_json ?? "";
          }
        } else if (event.type === "content_block_stop") {
          if (currentToolName) {
            if (currentToolName === "trade_signal") {
              try {
                const parsed = JSON.parse(currentToolInput || "{}");
                const intentBlock = `\n\n---INTENT---\ntype: ${parsed.type}\nmarket: ${parsed.market}\nmarket_id: ${parsed.market_id || ""}\nyes_price: ${parsed.yes_price || ""}\nno_price: ${parsed.no_price || ""}\nconfidence: ${parsed.confidence}\nedge: ${parsed.edge}\nreasoning: ${parsed.reasoning}\n---END_INTENT---\n`;
                fullResponse += intentBlock;
                onChunk(intentBlock);
              } catch {}
            }
            currentToolUses.push({ id: currentToolId, name: currentToolName, input: currentToolInput || "{}" });
            currentToolName = "";
            currentToolInput = "";
            currentToolId = "";
          }
        } else if (event.type === "message_delta") {
          if ((event as any).delta?.stop_reason) {
            stopReason = (event as any).delta.stop_reason;
          }
        }
      }

      if (!hasToolUse || currentToolUses.length === 0 || stopReason === "end_turn") {
        break;
      }

      const assistantContent: any[] = [];
      for (const tu of currentToolUses) {
        let parsedInput = {};
        try { parsedInput = JSON.parse(tu.input); } catch {}
        assistantContent.push({ type: "tool_use", id: tu.id, name: tu.name, input: parsedInput });
      }
      loopMessages.push({ role: "assistant", content: assistantContent });

      const toolResults: any[] = [];
      for (const tu of currentToolUses) {
        let parsedInput = {};
        try { parsedInput = JSON.parse(tu.input); } catch {}

        let result: string;
        if (tu.name === "trade_signal") {
          result = "Trade signal rendered to user.";
        } else {
          console.log(`[scout] Executing tool: ${tu.name}`);
          result = await executeScoutTool(tu.name, parsedInput);
          collectedToolResults.push(result);
        }

        toolResults.push({
          type: "tool_result",
          tool_use_id: tu.id,
          content: result,
        });
      }

      loopMessages.push({ role: "user", content: toolResults } as any);
    }

    if (collectedToolResults.length > 0 && fullResponse.length > 0) {
      const firewallResult = runHallucinationFirewall(fullResponse, collectedToolResults);
      if (!firewallResult.passed) {
        console.log(`[scout] Firewall flagged ${firewallResult.flags.length} potential issues`);
      }
    }

    onDone(fullResponse);
  } catch (error: any) {
    console.error("[scout] Error:", error.message);
    onError(error.message || "Failed to generate response");
  }
}

export async function getQuickReplacement(playerName: string, teamShort: string, position: string, price: string): Promise<string> {
  try {
    const data = await getBootstrapData();
    if (!data) return "Unable to fetch FPL data right now. Try Scout for a full analysis.";

    const posMap: Record<string, number> = { GKP: 1, DEF: 2, MID: 3, FWD: 4 };
    const reversePosMap: Record<number, string> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };
    const teamMap: Record<number, string> = {};
    for (const t of data.teams) teamMap[t.id] = t.short_name;

    let posId = posMap[position] || 0;
    let resolvedPosition = position;

    if (!posId) {
      const matchedPlayer = data.elements.find((p: any) =>
        p.web_name.toLowerCase() === playerName.toLowerCase() ||
        (teamShort && teamMap[p.team] === teamShort && p.web_name.toLowerCase() === playerName.toLowerCase())
      );
      if (matchedPlayer) {
        posId = matchedPlayer.element_type;
        resolvedPosition = reversePosMap[posId] || position;
      }
    }

    const priceNum = parseFloat(price) || 99;

    const candidates = data.elements
      .filter((p: any) => {
        if (posId && p.element_type !== posId) return false;
        if (p.status !== "a") return false;
        if ((p.now_cost / 10) > priceNum + 0.5) return false;
        if (p.web_name.toLowerCase() === playerName.toLowerCase()) return false;
        return true;
      })
      .sort((a: any, b: any) => parseFloat(b.form) - parseFloat(a.form))
      .slice(0, 15)
      .map((p: any) => `${p.web_name} (${teamMap[p.team]}) — £${(p.now_cost / 10).toFixed(1)}m, Form: ${p.form}, PPG: ${p.points_per_game}, Own: ${p.selected_by_percent}%, Pts: ${p.total_points}`)
      .join("\n");

    const posFullName: Record<string, string> = { GKP: "goalkeeper", DEF: "defender", MID: "midfielder", FWD: "forward" };
    const posLabel = resolvedPosition ? (posFullName[resolvedPosition] || resolvedPosition) : "player";

    const response = await anthropic.messages.create({
      model: "claude-sonnet-4-5",
      max_tokens: 300,
      system: `You are an FPL expert. Give a brief, punchy replacement recommendation. Be specific with 2-3 top picks. Use a terminal/Bloomberg-style tone. Keep it under 150 words. No markdown headers. Use player surnames only.

CRITICAL FPL RULE: You MUST only recommend players of the SAME POSITION as the outgoing player. In FPL, transfers are position-for-position ONLY: GKP→GKP, DEF→DEF, MID→MID, FWD→FWD. You cannot swap a ${posLabel} for a player of a different position. Every player you suggest MUST be a ${posLabel}. The candidate list below is already filtered to the correct position — pick from it only.

Also note: max 3 players per Premier League club in a squad. Flag if a recommendation might hit this limit.`,
      messages: [{
        role: "user",
        content: `${playerName} (${teamShort}, ${resolvedPosition || "unknown position"}, £${price}m) is injured/doubtful. Suggest the best SAME-POSITION (${resolvedPosition || "unknown"}) replacements from these available ${posLabel}s at similar price:\n${candidates}`,
      }],
    });

    const textBlock = response.content.find((b: any) => b.type === "text");
    return textBlock ? (textBlock as any).text : "No recommendation available.";
  } catch (error: any) {
    console.error("[scout-quick-rec] Error:", error.message);
    return "Scout is busy right now. Try the full Scout chat for detailed analysis.";
  }
}
