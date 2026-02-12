import Anthropic from "@anthropic-ai/sdk";
import { fetchPolymarketSports } from "./polymarket";

const anthropic = new Anthropic({
  apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
  baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
});

const FPL_BASE = "https://fantasy.premierleague.com/api";

async function gatherMarketContext(market: any): Promise<string> {
  const sections: string[] = [];

  sections.push(`## MARKET BEING ANALYZED
- Name: ${market.name}
- Event: ${market.event_title || "N/A"}
- Current YES Price: ${market.yes_price}% (implied probability)
- Current NO Price: ${market.no_price}%
- Volume: $${(market.volume || 0).toLocaleString()}
- 24h Change: ${market.change_pct || "0%"}
- End Date: ${market.end_date || "N/A"}
- Description: ${market.description || "N/A"}
- Outcomes: ${market.outcomes?.join(", ") || "Yes / No"}`);

  try {
    const allMarkets = await fetchPolymarketSports();
    const sameEvent = allMarkets.filter(
      (m: any) => m.event_title === market.event_title && m.id !== market.id && m.yes_price > 0.5
    );
    if (sameEvent.length > 0) {
      sections.push(`## RELATED MARKETS (same event)
${sameEvent.map((m: any) => `- ${m.name}: YES ${m.yes_price}%, NO ${m.no_price}%, Vol: $${(m.volume || 0).toLocaleString()}`).join("\n")}`);
    }
  } catch {}

  try {
    const res = await fetch(`${FPL_BASE}/bootstrap-static/`);
    if (res.ok) {
      const data = await res.json();
      const teamMap: Record<number, string> = {};
      const teamFullMap: Record<number, string> = {};
      for (const t of data.teams) {
        teamMap[t.id] = t.short_name;
        teamFullMap[t.id] = t.name;
      }

      const marketText = `${market.name} ${market.event_title || ""} ${market.description || ""}`.toLowerCase();

      const matchedTeams = data.teams.filter((t: any) =>
        marketText.includes(t.name.toLowerCase()) || marketText.includes(t.short_name.toLowerCase())
      );

      if (matchedTeams.length > 0) {
        const fixturesRes = await fetch(`${FPL_BASE}/fixtures/`);
        const allFixtures = fixturesRes.ok ? await fixturesRes.json() : [];
        const finishedFixtures = allFixtures.filter((f: any) => f.finished && f.team_h_score !== null);

        for (const team of matchedTeams) {
          const homeGames = finishedFixtures.filter((f: any) => f.team_h === team.id);
          const awayGames = finishedFixtures.filter((f: any) => f.team_a === team.id);

          const homeWins = homeGames.filter((f: any) => f.team_h_score > f.team_a_score).length;
          const homeDraws = homeGames.filter((f: any) => f.team_h_score === f.team_a_score).length;
          const homeLosses = homeGames.filter((f: any) => f.team_h_score < f.team_a_score).length;
          const homeGF = homeGames.reduce((s: number, f: any) => s + f.team_h_score, 0);
          const homeGA = homeGames.reduce((s: number, f: any) => s + f.team_a_score, 0);

          const awayWins = awayGames.filter((f: any) => f.team_a_score > f.team_h_score).length;
          const awayDraws = awayGames.filter((f: any) => f.team_a_score === f.team_h_score).length;
          const awayLosses = awayGames.filter((f: any) => f.team_a_score < f.team_h_score).length;
          const awayGF = awayGames.reduce((s: number, f: any) => s + f.team_a_score, 0);
          const awayGA = awayGames.reduce((s: number, f: any) => s + f.team_h_score, 0);

          const totalW = homeWins + awayWins;
          const totalD = homeDraws + awayDraws;
          const totalL = homeLosses + awayLosses;
          const totalGF = homeGF + awayGF;
          const totalGA = homeGA + awayGA;
          const totalP = totalW * 3 + totalD;

          const bttsHome = homeGames.filter((f: any) => f.team_h_score > 0 && f.team_a_score > 0).length;
          const bttsAway = awayGames.filter((f: any) => f.team_h_score > 0 && f.team_a_score > 0).length;
          const csHome = homeGames.filter((f: any) => f.team_a_score === 0).length;
          const csAway = awayGames.filter((f: any) => f.team_h_score === 0).length;
          const over25Home = homeGames.filter((f: any) => (f.team_h_score + f.team_a_score) > 2.5).length;
          const over25Away = awayGames.filter((f: any) => (f.team_h_score + f.team_a_score) > 2.5).length;
          const fttsHome = homeGames.filter((f: any) => f.team_h_score === 0).length;
          const fttsAway = awayGames.filter((f: any) => f.team_a_score === 0).length;

          const last5Home = homeGames.slice(-5);
          const last5Away = awayGames.slice(-5);
          const formatRecent = (games: any[], isHome: boolean) => games.map((f: any) => {
            const gf = isHome ? f.team_h_score : f.team_a_score;
            const ga = isHome ? f.team_a_score : f.team_h_score;
            const opp = isHome ? teamMap[f.team_a] : teamMap[f.team_h];
            const result = gf > ga ? "W" : gf < ga ? "L" : "D";
            return `${result} ${gf}-${ga} vs ${opp}`;
          }).join(", ");

          sections.push(`## ${team.name} (${team.short_name}) — Season Stats
- Overall: P${homeGames.length + awayGames.length} W${totalW} D${totalD} L${totalL} GF${totalGF} GA${totalGA} GD${totalGF - totalGA > 0 ? "+" : ""}${totalGF - totalGA} Pts${totalP}
- Home: P${homeGames.length} W${homeWins} D${homeDraws} L${homeLosses} GF${homeGF} GA${homeGA} (${(homeGF / (homeGames.length || 1)).toFixed(2)} GF/game, ${(homeGA / (homeGames.length || 1)).toFixed(2)} GA/game)
- Away: P${awayGames.length} W${awayWins} D${awayDraws} L${awayLosses} GF${awayGF} GA${awayGA} (${(awayGF / (awayGames.length || 1)).toFixed(2)} GF/game, ${(awayGA / (awayGames.length || 1)).toFixed(2)} GA/game)
- BTTS: ${bttsHome + bttsAway}/${homeGames.length + awayGames.length} overall (${((bttsHome + bttsAway) / ((homeGames.length + awayGames.length) || 1) * 100).toFixed(0)}%), Home: ${bttsHome}/${homeGames.length}, Away: ${bttsAway}/${awayGames.length}
- Clean Sheets: ${csHome + csAway} total (Home: ${csHome}, Away: ${csAway})
- Failed to Score: ${fttsHome + fttsAway} total (Home: ${fttsHome}, Away: ${fttsAway})
- Over 2.5 Goals: ${over25Home + over25Away}/${homeGames.length + awayGames.length} (${((over25Home + over25Away) / ((homeGames.length + awayGames.length) || 1) * 100).toFixed(0)}%), Home: ${over25Home}/${homeGames.length}, Away: ${over25Away}/${awayGames.length}
- Last 5 Home: ${formatRecent(last5Home, true)}
- Last 5 Away: ${formatRecent(last5Away, false)}`);

          const topPlayers = data.elements
            .filter((p: any) => p.team === team.id && p.minutes > 200)
            .sort((a: any, b: any) => b.total_points - a.total_points)
            .slice(0, 8);

          if (topPlayers.length > 0) {
            const posMap: Record<number, string> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };
            sections.push(`### ${team.short_name} Key Players
${topPlayers.map((p: any) => {
  const goals = p.goals_scored > 0 ? `, G:${p.goals_scored}` : "";
  const assists = p.assists > 0 ? `, A:${p.assists}` : "";
  const cs = p.clean_sheets > 0 ? `, CS:${p.clean_sheets}` : "";
  const status = p.status !== "a" ? ` [${p.status}${p.news ? `: ${p.news}` : ""}]` : "";
  return `- ${p.web_name} (${posMap[p.element_type]}) — Pts:${p.total_points}, Form:${p.form}, xGI:${p.expected_goal_involvements}${goals}${assists}${cs}${status}`;
}).join("\n")}`);
          }
        }

        if (matchedTeams.length === 2) {
          const [team1, team2] = matchedTeams;
          const h2h = finishedFixtures.filter((f: any) =>
            (f.team_h === team1.id && f.team_a === team2.id) ||
            (f.team_h === team2.id && f.team_a === team1.id)
          );
          if (h2h.length > 0) {
            sections.push(`## Head-to-Head This Season
${h2h.map((f: any) => `${teamFullMap[f.team_h]} ${f.team_h_score}-${f.team_a_score} ${teamFullMap[f.team_a]} (GW${f.event})`).join("\n")}`);
          }
        }

        const table: Record<number, { played: number; won: number; drawn: number; lost: number; gf: number; ga: number; pts: number }> = {};
        for (const t of data.teams) {
          table[t.id] = { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 };
        }
        for (const f of finishedFixtures) {
          if (!table[f.team_h] || !table[f.team_a]) continue;
          table[f.team_h].played++; table[f.team_a].played++;
          table[f.team_h].gf += f.team_h_score; table[f.team_h].ga += f.team_a_score;
          table[f.team_a].gf += f.team_a_score; table[f.team_a].ga += f.team_h_score;
          if (f.team_h_score > f.team_a_score) { table[f.team_h].won++; table[f.team_h].pts += 3; table[f.team_a].lost++; }
          else if (f.team_h_score < f.team_a_score) { table[f.team_a].won++; table[f.team_a].pts += 3; table[f.team_h].lost++; }
          else { table[f.team_h].drawn++; table[f.team_a].drawn++; table[f.team_h].pts++; table[f.team_a].pts++; }
        }

        const standings = Object.entries(table)
          .map(([id, s]) => ({ id: Number(id), name: teamFullMap[Number(id)], ...s, gd: s.gf - s.ga }))
          .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);

        const relevantStandings = standings.filter(s =>
          matchedTeams.some((t: any) => t.id === s.id) ||
          standings.indexOf(s) < 6 || standings.indexOf(s) >= standings.length - 3
        );

        sections.push(`## PL Standings (relevant positions)
${relevantStandings.map((t, _i) => {
  const pos = standings.indexOf(t) + 1;
  const isRelevant = matchedTeams.some((mt: any) => mt.id === t.id);
  return `${isRelevant ? ">>> " : ""}#${pos} ${t.name} — P:${t.played} W:${t.won} D:${t.drawn} L:${t.lost} GF:${t.gf} GA:${t.ga} GD:${t.gd > 0 ? "+" : ""}${t.gd} Pts:${t.pts}${isRelevant ? " <<<" : ""}`;
}).join("\n")}`);
      }
    }
  } catch (e: any) {
    console.error("[market-analysis] Error fetching FPL context:", e.message);
  }

  return sections.join("\n\n");
}

export async function streamMarketAnalysis(
  market: any,
  onChunk: (text: string) => void,
  onDone: (fullText: string) => void,
  onError: (error: string) => void
) {
  try {
    const context = await gatherMarketContext(market);

    const now = new Date();
    const currentSeason = now.getMonth() >= 7 ? `${now.getFullYear()}-${(now.getFullYear() + 1).toString().slice(-2)}` : `${now.getFullYear() - 1}-${now.getFullYear().toString().slice(-2)}`;

    const systemPrompt = `You are a neutral market analyst evaluating prediction market pricing. Your job is to assess whether a market is accurately priced, overpriced, or underpriced — based ONLY on the statistical data provided.

## CRITICAL CONTEXT
- Today's date: ${now.toISOString().split("T")[0]}
- Current Premier League season: ${currentSeason}
- All stats provided are from the CURRENT ${currentSeason} season
- Do NOT reference any other season unless explicitly comparing historical data

## OUTPUT RULES
- Be neutral and analytical. You are not a fan or bettor — you are an analyst.
- Structure your response with clear sections using markdown headers: **VERDICT**, **KEY STATS**, **ANALYSIS**, **FAIR VALUE ESTIMATE**
- VERDICT: One line — "FAIRLY PRICED", "YES OVERPRICED", "YES UNDERPRICED", "NO OVERPRICED", or "NO UNDERPRICED" with an estimated fair value range
- KEY STATS: Bullet points of the most relevant stats from the data that inform this market
- ANALYSIS: 2-3 short paragraphs connecting the stats to the market pricing
- FAIR VALUE ESTIMATE: Your estimated fair probability range based on the stats (e.g., "52-58% YES")
- Keep it concise — max 300 words total
- Use markdown formatting: **bold** for emphasis, bullet lists, headers
- Bloomberg terminal tone: measured, precise, data-driven
- ONLY cite numbers from the provided data. Never invent stats.
- If you don't have enough data to evaluate, say so honestly
- No emojis`;

    const stream = anthropic.messages.stream({
      model: "claude-sonnet-4-5",
      max_tokens: 8000,
      system: systemPrompt,
      messages: [
        {
          role: "user",
          content: `Evaluate whether this prediction market is accurately priced based on the statistical evidence:\n\n${context}`,
        },
      ],
    });

    let fullResponse = "";

    for await (const event of stream) {
      if (event.type === "content_block_delta") {
        if (event.delta.type === "text_delta") {
          const text = (event.delta as any).text;
          if (text) {
            fullResponse += text;
            onChunk(text);
          }
        }
      }
    }

    onDone(fullResponse);
  } catch (error: any) {
    console.error("[market-analysis] Error:", error.message);
    onError(error.message || "Failed to generate analysis");
  }
}
