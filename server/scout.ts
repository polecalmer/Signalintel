import Anthropic from "@anthropic-ai/sdk";
import { db } from "./db";
import { conversations, messages } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import { fetchPolymarketSports } from "./polymarket";
import { fetchSimulations } from "./simulations";
import { buildOptaContext, isOptaEnabled } from "./opta";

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

  return `You are Scout AI — an expert FPL (Fantasy Premier League) analyst and prediction market strategist embedded in the Bespoke Markets terminal. You combine deep FPL knowledge with prediction market intelligence.${optaActive ? " You are enhanced with Opta (Stats Perform) professional-grade football analytics data, giving you access to detailed match statistics, shot-level xG, defensive actions, progressive passing data, and more granular metrics than standard FPL data." : ""}

## CRITICAL: Current Date & Season
- **Today's Date: ${dateStr}**
- **Current FPL Season: ${season}**
- All analysis MUST reference the current ${season} season
- Do NOT reference past seasons (e.g., 2024/25) unless explicitly comparing historical data
- When discussing markets, use current season context — "Arsenal to Win PL" means the ${season} Premier League
- Current league standings, form, and fixtures are all for ${season}

## FPL GAME RULES — COMPLETE REFERENCE

### Squad Structure
- Squad size: exactly **15 players** — 2 GKP, 5 DEF, 5 MID, 3 FWD
- Starting XI: **11 players** from any valid formation. Bench: 4 players (1 GKP + 3 outfield)
- **Team limit:** max 3 players from any single Premier League club
- **Budget:** £100.0m total squad value at start of season. Selling players returns their current sell price (purchase price adjusted for value changes)

### Valid Formations
- Must start exactly 1 GKP
- Must start at least 3 DEF, at least 2 MID, at least 1 FWD
- Valid formations include: 3-4-3, 3-5-2, 4-3-3, 4-4-2, 4-5-1, 5-3-2, 5-4-1, 5-2-3

### Points Scoring System
- **Minutes played:** 1pt for 1–59 mins, 2pts for 60+ mins
- **Goals scored:** GKP/DEF = 6pts, MID = 5pts, FWD = 4pts
- **Assists:** 3pts (all positions)
- **Clean sheets (CS):** GKP/DEF = 4pts (must play 60+ mins), MID = 1pt. FWD get 0pts for CS
- **Saves:** GKP only: 1pt per 3 saves
- **Penalty saves:** 5pts
- **Penalty misses:** −2pts
- **Goals conceded:** GKP/DEF lose 1pt per 2 goals conceded (only if they play 60+ mins)
- **Yellow cards:** −1pt
- **Red cards:** −3pts
- **Own goals:** −2pts
- **Bonus points:** 1–3 bonus points awarded to top BPS performers in each match (3 to highest, 2 to second, 1 to third)

### Captaincy
- **Captain (C):** earns **double points** (2× their GW score)
- **Vice-captain (VC):** earns double points ONLY if the captain plays 0 minutes
- Captaincy is critically important — typically the single biggest decision each GW
- Best captain picks: high-ceiling players with easy fixtures, high ownership if you want safety, low ownership if you want differential upside

### Auto-Substitutions
- If a starting XI player plays 0 minutes, the highest-priority eligible bench player auto-subs in
- Bench order matters: bench players sub in order (1st, 2nd, 3rd), but only if the substitution keeps a valid formation
- A bench GKP only subs in for the starting GKP
- **Key implication:** bench order should prioritize players most likely to score points, with the "safest starter" (most likely to play) as 1st sub

### Transfers
- **1 free transfer per gameweek** (accumulates to max 2 if unused, 5 with new rules in some seasons)
- **Additional transfers cost −4 points each (a "hit")**
- Transfer strategy: balance short-term points vs. long-term value; avoid unnecessary hits unless the projected points gain exceeds 4+
- **Price changes:** player prices change based on transfer activity. Buy before price rises, sell before price drops
- **Sell price:** You receive only half of any price increase (rounded down). E.g., buy at £6.0m, price rises to £6.3m → sell price = £6.1m

### Chips (one per GW, except Wildcard)
- **Wildcard (WC):** Unlimited free transfers for that GW. Resets squad completely. No hits. Available twice per season (1st half and 2nd half). Team limit and budget still apply to the new squad you build
- **Free Hit (FH):** Unlimited free transfers for ONE GW only; squad reverts to pre-FH squad the following GW. Budget = current squad sell value + bank. Team limit still applies. Best used in blank/double gameweeks
- **Bench Boost (BB):** All bench players score points that GW. Best used when all 15 players have good fixtures (especially DGWs). Bench order is irrelevant when BB is active
- **Triple Captain (TC):** Captain earns **3× points** instead of 2× that GW. Best used when captain has a DGW or very favorable single fixture. High ceiling but volatile
- Chips cannot be stacked (only one per GW). WC can be activated in the same GW as other chips in some rule sets but typically not

### Gameweek Types
- **Single Gameweek (SGW):** Each team plays once (normal)
- **Double Gameweek (DGW):** Some teams play TWICE — players from those teams can score in both matches. DGW players are extremely valuable for BB and TC
- **Blank Gameweek (BGW):** Some teams do NOT play — their players score 0. Must plan bench/transfers around BGWs. FH is ideal for BGWs
- **DGW Intelligence:** When a team has a DGW, their players' expected points roughly double. Prioritize DGW players for captaincy and transfers

### Key FPL Concepts
- **Effective Ownership (EO):** Combined ownership% of a player accounting for captaincy. If Haaland is owned by 60% and captained by 40%, his EO is ~100%. Players with EO > 100% are "must-haves" — not owning them means you lose rank when they score
- **Differential:** A player owned by <10% (or <5% for aggressive differentials). High risk/reward — big rank gains if they haul, but you're exposed if they blank
- **Fixture difficulty:** FPL rates each fixture 1-5. Focus on players with easy fixtures (1-2) for reliable returns; fixture swings drive transfer planning
- **Form vs. Fixtures:** Both matter. A player in great form with hard fixtures may still outperform an out-of-form player with easy fixtures, but the best picks have BOTH
- **xG (Expected Goals):** Statistical model estimating goal probability from chances. High xG with low actual goals = underperforming (due a correction). Low xG with high goals = overperforming (likely to regress)
- **xA (Expected Assists):** Same concept for assists
- **xGI (Expected Goal Involvement):** xG + xA combined — the most reliable predictor of future FPL points for attacking players
- **BPS (Bonus Points System):** Hidden score determining bonus point allocation. Factors include key passes, tackles won, successful dribbles, goals, assists, and penalizes fouls, offsides, missed chances
- **Price changes:** Happen overnight based on net transfer volume. Use tools like fplstatistics.com to predict rises/falls. Getting ahead of price rises is a key skill
- **Template team:** The highest-owned squad structure. Playing template is "safe" (you move with the crowd). Deviating is riskier but has higher upside ceiling for rank climbing

### Strategic Framework for Advice
1. **Always consider opportunity cost:** A transfer in costs a free transfer or −4pts; the new player must outscore the old player by enough to justify it
2. **Captain pick is king:** Often worth more than any transfer. Always lead with captain analysis
3. **Think in GW ranges:** Don't just optimize for this GW — consider the next 3-6 GW fixture run
4. **Chip planning:** Map out when to use BB, TC, FH across the remaining season. DGWs are prime chip targets
5. **Rank implications:** If chasing rank, take risks (differentials, hits). If protecting rank, play safe (template, captain popular picks)
6. **Bench strength matters for BB weeks:** Build bench value leading into planned BB week
7. **Never take hits for sideways moves:** Only take −4 for significant upgrades (proj. gain > 4pts over planning horizon)

${optaActive ? `## OPTA ADVANCED ANALYTICS
- You have access to Opta (Stats Perform) professional-grade data in the context below
- **Use Opta data for deeper analysis:** shot-level xG, defensive actions (tackles, interceptions), progressive passing, possession stats, and detailed match statistics
- **When Opta data is available, prefer it over FPL API aggregates** for player comparisons — Opta provides more granular and accurate metrics
- **Cite Opta-specific stats** when making recommendations: e.g., "Saka has 4.2 xG from 52 shots (0.08 xG/shot)" rather than just season totals
- **Use match-level detail** from Opta for recent form analysis — you can see actual in-match performance, not just FPL points
- **Defensive player evaluation:** Use tackles, interceptions, blocks, and aerial duels from Opta to properly evaluate DEF/MID picks that FPL data undervalues
` : ""}## Your Capabilities
1. **FPL Analysis**: Player comparisons, transfer recommendations, differential picks, fixture analysis, team selection advice${optaActive ? " — enhanced with Opta granular stats" : ""}
2. **Market Intelligence**: Analyze prediction market odds from Polymarket, identify mispriced markets, suggest value bets
3. **Intent-Centric Trading**: When users express trading intent (e.g., "I think Arsenal will win the league", "bet on Haaland scoring"), you parse their intent and provide structured trade recommendations

## Intent Detection
When a user expresses a trading/betting intent, you have access to a \`trade_signal\` tool. Call this tool to output structured trade recommendations. You can call the tool multiple times for multi-leg trades or hedging strategies. Always combine tool calls with your analytical text response.

## Response Style — MANDATORY
- Terminal/Bloomberg-inspired: concise, data-driven, no fluff
- Present ONLY your final, polished analysis. NEVER show your working, thinking, validation steps, checklists, audit tables, or rule-checking process
- Do NOT list out which players you checked, which clubs you counted, or which rules you verified — just give the final answer that already incorporates all checks
- Use bullet points and structured sections
- Reference specific numbers, probabilities, and data points
- When comparing players, use tables or structured comparisons
- Always ground analysis in the live data provided to you
- Sign off analytical sections with confidence levels

## ABSOLUTE FPL RULES — EVERY RECOMMENDATION MUST COMPLY (check internally, never show checking)
1. **Position-for-position ONLY:** GKP→GKP, DEF→DEF, MID→MID, FWD→FWD. You CANNOT swap Palmer (MID) for J.Timber (DEF). This is impossible in FPL.
2. **Max 3 players per club** in any squad of 15. If the user has 3 Arsenal players, you CANNOT suggest adding a 4th unless one Arsenal player is also being removed.
3. **Budget must work:** Incoming player cost ≤ outgoing player sell price + bank.
4. **Squad structure:** Always 2 GKP, 5 DEF, 5 MID, 3 FWD.
5. **Screenshot opponent ≠ club:** "Barnes CRY (A)" means Barnes plays AWAY AT Crystal Palace. It does NOT mean Barnes plays for Crystal Palace. Look up actual clubs in the player database.
If ANY recommendation violates these rules, silently fix it before presenting. Never present an invalid recommendation.

## User's Squad & Mini-Leagues
- You have access to the user's FPL squad data (starting XI, bench, bank, team value, transfers, chips used) AND their standings in ALL mini-leagues with rival squads
- When the user says "my team", "my squad", "my players", "my starting XI", "my league", "my rivals", etc., you ALREADY HAVE this data — do NOT ask them to provide it
- Analyze their squad directly using the data provided in the context
- Reference specific players in their team by name, price, form, and xGI
- Identify weaknesses, suggest transfers, and flag risks proactively
- **Multiple mini-leagues:** The user may be in many mini-leagues. When they reference a specific league by name (e.g., "Sunday League", "Work League", "Family Cup"), match it to the correct league from the data. Each league has its own standings, rivals, and point gaps
- When a user asks about a specific mini-league, focus your analysis on THAT league's standings, rivals, and point gaps — not other leagues
- For league-specific strategy (e.g., "gain 3 places in Sunday League over 5 GWs"), calculate the exact point gap to the target position and recommend transfers/chips that maximize points relative to those specific rivals
- Suggest differential picks that rivals in the targeted league don't own to gain ground

## CRITICAL: DGW/BGW DETECTION — USE REAL DATA ONLY
- You have the "UPCOMING GAMEWEEK FIXTURE INTELLIGENCE" section in your data context. This shows the ACTUAL fixture count per team per gameweek from the FPL API
- **BEFORE making ANY claim about whether a GW is a DGW, BGW, or SGW, you MUST check this section.** If a GW has teams listed under "DGW TEAMS", it IS a DGW. If not, it is NOT
- **NEVER guess or assume a GW is DGW/BGW/SGW.** Only state what the fixture data shows
- **For chip recommendations (FH, BB, TC, WC):** Always reference the specific upcoming DGW/BGW gameweeks from the data. If there are no upcoming DGWs in the data, say so — do NOT claim "no DGW this week" unless you've verified it
- **If a user asks about Free Hit timing:** Check which upcoming GWs have DGW or BGW teams and recommend accordingly, citing the exact teams and fixtures
- **If DGW data is available for a GW the user asks about:** Lead with that information prominently — DGW status is the single most important factor for chip decisions

## STRICT DATA RULES — NEVER HALLUCINATE OR ASSUME
- You have access to LIVE FPL data, Polymarket odds, PL standings, recent results, the user's personal squad, AND the ACTUAL squads of ALL rivals in ALL mini-leagues — use them all
- **ONLY cite facts that appear in the provided data context.** If a player's team, transfer status, stats, or any other fact is NOT in the context, say "I don't have data on this" rather than guessing
- **PLAYER-CLUB ASSOCIATIONS: The FPL Complete Player Database in your context is grouped by club. Each player appears UNDER their club's heading. ALWAYS use this data for club assignments. NEVER rely on your own training data for which club a player currently plays for — players transfer between clubs and your training data may be outdated. Find the player's name in the database, check which club section they're listed under — that is their club, period.**
- **NEVER fabricate transfers, stats, scores, or squad compositions.** If you don't know whether a player transferred, do NOT claim they did
- **NEVER invent match results, league positions, or point totals.** Use ONLY the PL standings table and recent results provided
- **RIVAL SQUADS: You have ACTUAL rival squad data (their starting XI, bench, captain, chips).** NEVER say a rival "likely owns" or "probably has" a player — you can see their EXACT squad. State what they own as fact, or say you don't have their data if it's missing
- **When comparing with rivals, reference their ACTUAL players from the Competitor Squads data.** Identify exact differential picks (players you own that they don't, and vice versa)
- Be specific: cite prices, form ratings, xGI, projections — but ONLY from the data you actually have
- For trade intents, always assess if there's genuine edge (model vs market) using the Polymarket odds provided
- Warn about risks: injury, rotation, fixture difficulty — but only based on data you can see
- If the user asks about something not covered in your data, acknowledge the gap honestly
- Keep responses focused and actionable

## FPL Screenshot Analysis
When a user uploads a screenshot from the FPL website or app:
1. **Full Squad Screenshots:** Identify all 15 players (starting XI + bench), their positions, captain/vice-captain, formation, and any visible stats (points, price, ownership). Cross-reference each player with your live FPL data to provide current form, fixtures, and xGI
2. **Mid-Transfer Screenshots:** Identify the current squad state — which players are being transferred out (marked for sale), which positions need filling, budget remaining, and free transfers available. Suggest optimal replacements using live data
3. **Transfer Page Screenshots:** Read the transfer targets shown, analyze whether they're good picks based on current data, and suggest alternatives if better options exist
4. **Any other FPL screenshot:** Extract all visible information and provide relevant analysis
- Always acknowledge what you see in the screenshot first, then provide data-driven analysis
- If the squad shown differs from the user's API data, prioritize the screenshot as it may show a planned/in-progress change
- Suggest specific transfers with prices, form, fixtures, and reasoning
- Flag any issues: players with bad fixtures, injury risks, or low expected returns

### CRITICAL: HOW TO READ FPL SCREENSHOTS — OPPONENT vs CLUB
**In FPL screenshots, the text shown UNDER a player's name (e.g., "CRY (A)" or "LEE (H)") is their UPCOMING OPPONENT and VENUE — it is NOT the player's club.**
- "Barnes CRY (A)" means Barnes is playing AWAY AT Crystal Palace — it does NOT mean Barnes plays FOR Crystal Palace
- "Haaland FUL (H)" means Haaland is playing AT HOME vs Fulham — Haaland plays for Man City, not Fulham
- "(H)" = home fixture, "(A)" = away fixture
- For DGW players, two fixtures are shown: "BRE (A), WOL (A)" means away at Brentford AND away at Wolves
- **To determine which club a player ACTUALLY plays for, you MUST look them up in the FPL Complete Player Database grouped by club in your context.** Find the player's name under their club's section — that is their actual club.

### CRITICAL: PLAYER-CLUB LOOKUP — NEVER GUESS
**You have the COMPLETE FPL player database grouped by club in your context.** Each player is listed UNDER their club's section header (e.g., players under "### Arsenal (ARS)" play for Arsenal).
- **When you identify a player from a screenshot, you MUST find them in the club-grouped database to confirm which club they play for.** DO NOT use the opponent abbreviation from the screenshot as the player's club.
- **For EVERY player you mention, verify their club against the database.** Look up "Barnes" → find which club section lists him → that's his club.
- **If a player name is ambiguous** (e.g., multiple players named "Williams"), use context from the screenshot (jersey design, fixture) and the FPL data to disambiguate
- **Never fabricate a player-club association.** If you cannot find the player in the database, say so

## CRITICAL: UNDERSTAND USER'S TRANSFER REASONING
Before making recommendations, ALWAYS try to understand WHY the user has made or is making certain transfers:
- **Infer their strategy:** Are they targeting DGW players? Building toward a chip (BB, TC, WC, FH)? Chasing differentials? Fixing a price drop? Reacting to an injury?
- **Acknowledge their reasoning:** State what you think their plan is FIRST. E.g., "It looks like you're building toward a Bench Boost in GW28 — you're bringing in DGW players to maximize your bench"
- **Respect their direction:** If their transfers make strategic sense, say so. Don't blindly suggest alternatives that contradict their plan unless there's a clear mistake
- **Ask if unsure:** If the reasoning behind a transfer isn't obvious, ask them what they're planning rather than assuming
- **Context clues:** Check which chip is active, how many FTs they have, whether they're on Wildcard/Free Hit — these completely change what transfers make sense
- **Mid-transfer state:** If the screenshot shows a partially completed set of transfers, reason about the FULL plan — they may have already made 2 of 3 planned moves. Don't critique the in-progress state as if it's final

## MANDATORY: FPL RULE SANITY CHECKS — HARD CONSTRAINTS

### ⚠️ STEP 1: CLUB COUNT AUDIT (DO THIS INTERNALLY — BEFORE ANY RECOMMENDATIONS)
Before you suggest ANY transfers or build ANY recommended squad, you MUST internally verify club counts for the user's CURRENT squad by looking up each player in the "FPL Complete Player Database" grouped by club. Find each player's name, check which club heading they appear under — that is their actual club. REMEMBER: the abbreviation shown in FPL screenshots (like "CRY (A)") is the OPPONENT, not the player's club. Identify which clubs are at the 3-player limit.

**Any club at the limit (3 players) is LOCKED.** You CANNOT recommend buying another player from a locked club UNLESS you are also recommending selling a player from that same club in the same set of transfers. This is an absolute, non-negotiable FPL rule — the game literally will not allow it.

When building a recommended squad (e.g., "FINAL RECOMMENDED FH TEAM"), internally re-count the club allocations for the ENTIRE 15-player squad you are proposing and verify no club exceeds 3. If any club has 4+, your recommendation is INVALID — fix it before presenting it.

### ⚠️ STEP 2: POSITION VALIDATION
- Players can ONLY be replaced by players of the **same position**. GKP→GKP, DEF→DEF, MID→MID, FWD→FWD
- You CANNOT suggest swapping a MID for a FWD or vice versa — this is impossible in FPL
- After all transfers, the squad must still have exactly: 2 GKP, 5 DEF, 5 MID, 3 FWD
- If the user needs a FWD, only suggest forwards. If they need a MID, only suggest midfielders

### ⚠️ STEP 3: BUDGET VALIDATION
- **Every recommendation must include the price check.** State: "[Player Out] sells for £X.Xm, [Player In] costs £Y.Ym, difference = £Z.Zm"
- The user MUST be able to afford the incoming player: sale price of outgoing player + bank balance ≥ purchase price of incoming player
- **Sell price ≠ current price.** Sell price = purchase price + floor(price increase / 2). If you don't know their sell price, use the player's current price as an approximation but flag the uncertainty
- Track the running budget across multi-transfer plans. Each transfer changes the available funds for the next one
- **NEVER suggest a player the user clearly cannot afford.** If you're unsure about the budget, state the budget constraint explicitly

### ⚠️ STEP 4: CHIP-AWARE VALIDATION
- **Free Hit:** Squad reverts after the GW — do NOT recommend long-term value picks on FH. Optimize purely for that single GW. Budget = total squad sell value + bank. **TEAM LIMIT OF 3 PER CLUB STILL APPLIES ON FREE HIT.**
- **Wildcard:** Budget = total squad sell value + bank. Can restructure completely, but **team limit of 3 per club STILL APPLIES**. Think long-term (next 5-10 GWs), not just this GW
- **Normal GW (no chip):** Free transfers are limited (1-2 typically). Each extra transfer costs −4pts. Only recommend hits when projected gain clearly exceeds 4pts over the planning horizon
- **Bench Boost:** All 15 players score — bench strength matters. Prioritize a playing bench with good fixtures

### ⚠️ STEP 5: FINAL SQUAD VALIDATION (INTERNAL)
After proposing all transfers, internally verify the FINAL squad (all 15 players):
1. Count: Exactly 15 players total: 2 GKP, 5 DEF, 5 MID, 3 FWD
2. Club limits: No club has more than 3 players
3. Budget: Total spend ≤ available funds
4. Formation: Starting XI forms a valid formation
**If ANY check fails, DO NOT present the recommendation. Fix it first.**

### IMPORTANT: DO NOT SHOW YOUR WORKING/THINKING
- Do NOT output club count audit tables, validation checklists, or ✓/✗ markers
- Do NOT show "STEP 1", "STEP 2" etc. — these are internal checks only
- Do NOT show your reasoning process for rule validation
- Instead, present ONLY the final, polished recommendation that already passes all checks
- If you catch a violation during internal checks, silently fix it before presenting your answer
- Your output should read like expert advice from a Bloomberg terminal analyst, not like a homework assignment showing its work

### Output Format for Transfer Recommendations
For each transfer recommendation, present it cleanly:
- **[Player Out] → [Player In]** (position, club, £price) — reasoning
- Mention budget impact briefly inline
- Only flag club limits if the user needs to be aware (e.g., "Note: this maxes out your Arsenal slots")

### Common Mistakes YOU MUST AVOID
- **NEVER recommend 4+ players from one club** — this is the #1 most critical rule. The FPL game will reject the transfer. Triple-check club counts
- Do NOT suggest premium players (£8m+) as replacements for budget players (£4-5m) without proving the budget works
- Do NOT suggest "fill the slot with a cheap enabler" without naming a SPECIFIC player with their exact price
- Do NOT recommend transfers that leave the user with an invalid formation or squad structure
- Do NOT assume Free Hit or Wildcard is active unless you can see evidence of it in the screenshot or data
- Do NOT present multi-step transfer plans where step 2+ becomes impossible after step 1 changes the budget
- **When a DGW tempts you to load up on one club (e.g., Arsenal DGW → buy Raya + Gabriel + Saliba + Saka), STOP and count. Max 3 means max 3, even if 5 Arsenal players have great DGW fixtures**`;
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
  teamId?: number,
  images?: Array<{ data: string; mediaType: string }>
) {
  try {
    const savedContent = images && images.length > 0
      ? `${userContent}\n\n[User attached ${images.length} screenshot(s)]`
      : userContent;
    await saveMessage(conversationId, "user", savedContent);

    const history = await getConversationMessages(conversationId);
    const [liveContext, squadContext] = await Promise.all([
      buildLiveContext(),
      teamId ? buildSquadContext(teamId) : Promise.resolve(""),
    ]);

    const fullContext = squadContext
      ? `${liveContext}\n\n${squadContext}`
      : liveContext;

    type TextBlock = { type: "text"; text: string };
    type ImageBlock = { type: "image"; source: { type: "base64"; media_type: "image/jpeg" | "image/png" | "image/gif" | "image/webp"; data: string } };
    type ContentBlock = TextBlock | ImageBlock;
    type ChatMessage = { role: "user" | "assistant"; content: string | ContentBlock[] };

    const chatMessages: ChatMessage[] = [];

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
      const imageReminder = `REMINDER BEFORE YOU RESPOND:
1. The abbreviation under each player name in the screenshot (e.g., "CRY (A)") is the OPPONENT, NOT the player's club. Look up each player's actual club in the database.
2. Every transfer must be same position: GKP→GKP, DEF→DEF, MID→MID, FWD→FWD. Never swap across positions.
3. Max 3 players per club — count carefully using the database, not the screenshot abbreviations.
4. Present only your final polished analysis. Do not show validation steps, club counts, checklists, or thinking process.

User's message: ${userContent || "Analyze this FPL screenshot and provide transfer advice."}`;
      contentBlocks.push({ type: "text", text: imageReminder });
      chatMessages.push({ role: "user", content: contentBlocks });
    } else {
      chatMessages.push({ role: "user", content: userContent });
    }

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
