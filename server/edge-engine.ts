import { fetchSimulations } from "./simulations";
import { fetchPolymarketSports } from "./polymarket";

const FPL_BASE = "https://fantasy.premierleague.com/api";

interface EdgeSignal {
  id: string;
  player_name: string;
  player_team: string;
  position: string;
  market_name: string;
  market_context: string;
  model_prob: number;
  market_prob: number;
  edge_pct: number;
  confidence: "high" | "medium" | "low";
  reasoning: string;
  signal_type: "over" | "under";
  projected_pts: number;
  projected_3gw: number;
  price: number;
  ownership_pct: number;
  form: number;
  volume: number;
}

let edgeCache: { data: EdgeSignal[]; timestamp: number } | null = null;
const EDGE_TTL = 5 * 60 * 1000;

const TEAM_ALIASES: Record<string, string[]> = {
  "arsenal": ["arsenal", "ars", "arsenal fc"],
  "aston villa": ["aston villa", "avl", "villa", "aston villa fc"],
  "bournemouth": ["bournemouth", "bou", "afc bournemouth"],
  "brentford": ["brentford", "bre", "brentford fc"],
  "brighton": ["brighton", "bha", "brighton and hove albion", "brighton & hove albion", "brighton & hove albion fc"],
  "chelsea": ["chelsea", "che", "chelsea fc"],
  "crystal palace": ["crystal palace", "cry", "palace", "crystal palace fc"],
  "everton": ["everton", "eve", "everton fc"],
  "fulham": ["fulham", "ful", "fulham fc"],
  "ipswich": ["ipswich", "ips", "ipswich town", "ipswich town fc"],
  "leicester": ["leicester", "lei", "leicester city", "leicester city fc"],
  "liverpool": ["liverpool", "liv", "liverpool fc"],
  "man city": ["man city", "mci", "manchester city", "manchester city fc"],
  "man utd": ["man utd", "mun", "manchester united", "manchester utd", "man united", "manchester united fc"],
  "newcastle": ["newcastle", "new", "newcastle united", "newcastle united fc"],
  "nott'm forest": ["nottingham forest", "nfo", "nott'm forest", "forest", "nottingham forest fc"],
  "southampton": ["southampton", "sou", "southampton fc"],
  "tottenham": ["tottenham", "tot", "spurs", "tottenham hotspur", "tottenham hotspur fc"],
  "west ham": ["west ham", "whu", "west ham united", "west ham united fc"],
  "wolves": ["wolves", "wol", "wolverhampton", "wolverhampton wanderers", "wolverhampton wanderers fc"],
};

function normalizeTeamName(name: string): string {
  const lower = name.toLowerCase().trim();
  for (const [canonical, aliases] of Object.entries(TEAM_ALIASES)) {
    if (aliases.some(a => lower === a || lower.includes(a))) return canonical;
  }
  return lower;
}

export async function computeEdgeSignals(): Promise<EdgeSignal[]> {
  if (edgeCache && Date.now() - edgeCache.timestamp < EDGE_TTL) {
    return edgeCache.data;
  }

  try {
    const [sims, markets, bootstrapRes] = await Promise.all([
      fetchSimulations(),
      fetchPolymarketSports(),
      fetch(`${FPL_BASE}/bootstrap-static/`).then(r => r.ok ? r.json() : null),
    ]);

    if (!bootstrapRes || !sims) {
      return edgeCache?.data || [];
    }

    const fplElements = bootstrapRes.elements || [];
    const fplTeams = bootstrapRes.teams || [];
    const projections = sims.player_projections || [];
    const matchFixtures = Object.values(sims.fixtures_by_gw).flat() as any[];
    const eplMarkets = markets.filter((m: any) => m.category === "epl");

    const teamShortMap: Record<string, string> = {};
    for (const t of fplTeams) {
      teamShortMap[t.short_name] = normalizeTeamName(t.name);
    }

    const teamEdges: Record<string, { edge: number; market: any; opponent: string; venue: string; volume: number }> = {};
    for (const market of eplMarkets) {
      const marketName = (market.name || "").trim();
      const eventTitle = (market.event_title || "").trim();
      const yesPrice = market.yes_price || 0;
      if (yesPrice <= 1 || yesPrice >= 99) continue;

      const marketProb = yesPrice;
      const teamKey = normalizeTeamName(marketName);
      if (!Object.keys(TEAM_ALIASES).includes(teamKey)) continue;

      const fplTeam = fplTeams.find((t: any) => normalizeTeamName(t.name) === teamKey);
      if (!fplTeam) continue;
      const teamShort = fplTeam.short_name;

      const eventLower = eventTitle.toLowerCase();
      const isMatchMarket = eventLower.includes("vs") || eventLower.includes("v.");
      if (!isMatchMarket) continue;

      const eventTeams = Object.keys(TEAM_ALIASES).filter(canonical => {
        return TEAM_ALIASES[canonical].some(alias => eventLower.includes(alias));
      });
      if (eventTeams.length < 2) continue;

      const fixture = matchFixtures.find((f: any) => {
        const homeNorm = normalizeTeamName(f.home_team || "");
        const awayNorm = normalizeTeamName(f.away_team || "");
        return (homeNorm === teamKey || awayNorm === teamKey) &&
               eventTeams.every(et => et === homeNorm || et === awayNorm);
      });
      if (!fixture) continue;

      const isHome = normalizeTeamName(fixture.home_team || "") === teamKey;
      const modelProb = isHome ? fixture.home_win_pct : fixture.away_win_pct;
      const edge = modelProb - marketProb;

      const existing = teamEdges[teamShort];
      if (!existing || Math.abs(edge) > Math.abs(existing.edge)) {
        teamEdges[teamShort] = {
          edge,
          market,
          opponent: isHome ? fixture.away_short : fixture.home_short,
          venue: isHome ? "home" : "away",
          volume: market.volume || 0,
        };
      }
    }

    const fplPlayerMap: Record<string, any> = {};
    for (const el of fplElements) {
      fplPlayerMap[el.web_name.toLowerCase()] = el;
    }

    const byPosition: Record<string, number[]> = {};
    for (const p of projections) {
      if (p.projected_pts > 0 && p.position) {
        if (!byPosition[p.position]) byPosition[p.position] = [];
        byPosition[p.position].push(p.projected_pts);
      }
    }
    const posAvg: Record<string, number> = {};
    for (const [pos, vals] of Object.entries(byPosition)) {
      posAvg[pos] = vals.reduce((a, b) => a + b, 0) / vals.length;
    }

    const edges: EdgeSignal[] = [];
    const seen = new Set<string>();

    for (const player of projections) {
      if (!player.name || !player.team_short || player.projected_pts <= 0) continue;
      if ((player.minutes || 0) < 300 || (player.starts || 0) < 3) continue;
      if ((player.availability || 100) < 50) continue;

      const playerKey = `${player.name}-${player.team_short}`.toLowerCase();
      if (seen.has(playerKey)) continue;
      seen.add(playerKey);

      const fplPlayer = fplPlayerMap[player.name.toLowerCase()];
      const price = fplPlayer ? fplPlayer.now_cost / 10 : player.price || 0;
      const ownership = fplPlayer ? parseFloat(fplPlayer.selected_by_percent) : player.ownership_pct || 0;
      const form = fplPlayer ? parseFloat(fplPlayer.form) : player.form || 0;
      const ppg = player.ppg || 0;
      if (ppg <= 0 && form <= 0) continue;

      const positionAvg = posAvg[player.position] || 4.0;
      const expectedByForm = ppg > 0 ? ppg : positionAvg;
      const ownershipBonus = Math.max(0, (ownership - 10) / 200);
      const marketImplied = Math.max(expectedByForm * (1 + ownershipBonus), 1);

      let modelScore = player.projected_pts;
      const teamCtx = teamEdges[player.team_short];
      if (teamCtx) {
        const teamEdgeFactor = 1 + (teamCtx.edge / 300) * 0.1;
        modelScore = modelScore * Math.min(1.1, Math.max(0.9, teamEdgeFactor));
      }

      const rawEdge = modelScore - marketImplied;
      const edgePct = (rawEdge / marketImplied) * 100;

      if (Math.abs(edgePct) < 5) continue;
      if (Math.abs(edgePct) > 60) continue;

      const modelProbNorm = Math.min(82, Math.max(18, 50 + edgePct * 0.45));
      const marketProbNorm = Math.min(82, Math.max(18, 50 - edgePct * 0.45));

      const confidence: "high" | "medium" | "low" =
        Math.abs(edgePct) >= 25 ? "high" : Math.abs(edgePct) >= 12 ? "medium" : "low";

      let marketContext = `${player.position} @ £${price.toFixed(1)}m`;
      let marketName = `${player.team_short} vs ${player.opponent || "TBD"}`;
      let volume = 0;

      if (teamCtx) {
        marketContext = `${teamCtx.venue} vs ${teamCtx.opponent}`;
        marketName = teamCtx.market?.event_title || marketName;
        volume = teamCtx.volume;
      }

      const dirLabel = edgePct > 0 ? "Undervalued" : "Overvalued";
      const formStr = form > ppg ? "above-avg form" : form < ppg * 0.8 ? "below-avg form" : "steady form";
      const ownershipStr = ownership > 30 ? "high ownership" : ownership > 10 ? "moderate ownership" : "differential";

      const reasoning = `${dirLabel}: projects ${modelScore.toFixed(1)}pts vs market-implied ${marketImplied.toFixed(1)}pts. ${formStr} (${form.toFixed(1)} vs ${ppg.toFixed(1)} ppg). ${ownershipStr} (${ownership.toFixed(1)}%).${teamCtx ? ` Team edge: ${teamCtx.edge > 0 ? "+" : ""}${teamCtx.edge.toFixed(0)}% vs market.` : ""}`;

      edges.push({
        id: playerKey.replace(/\s/g, "-"),
        player_name: player.name,
        player_team: player.team_short,
        position: player.position,
        market_name: marketName,
        market_context: marketContext,
        model_prob: Math.round(modelProbNorm * 10) / 10,
        market_prob: Math.round(marketProbNorm * 10) / 10,
        edge_pct: Math.round(edgePct * 10) / 10,
        confidence,
        reasoning,
        signal_type: edgePct > 0 ? "over" : "under",
        projected_pts: Math.round(modelScore * 10) / 10,
        projected_3gw: player.projected_3gw || 0,
        price,
        ownership_pct: ownership,
        form,
        volume,
      });
    }

    const sorted = edges.sort((a, b) => Math.abs(b.edge_pct) - Math.abs(a.edge_pct));
    const result = sorted.slice(0, 30);

    edgeCache = { data: result, timestamp: Date.now() };
    console.log(`[edge-engine] Computed ${result.length} player-level edge signals from ${projections.length} players, ${eplMarkets.length} EPL markets`);
    return result;
  } catch (e: any) {
    console.error("[edge-engine] Error computing edge signals:", e.message);
    return edgeCache?.data || [];
  }
}
