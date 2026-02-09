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

    if (!bootstrapRes || !sims || markets.length === 0) {
      return edgeCache?.data || [];
    }

    const playerMap: Record<string, any> = {};
    for (const el of bootstrapRes.elements) {
      playerMap[el.web_name.toLowerCase()] = el;
    }

    const eplMarkets = markets.filter(m => m.category === "epl");

    const matchFixtures = Object.values(sims.fixtures_by_gw).flat() as any[];
    const projections = sims.player_projections;

    const edges: EdgeSignal[] = [];

    for (const market of eplMarkets) {
      const marketName = (market.name || "").trim();
      const eventTitle = (market.event_title || "").trim();
      const yesPrice = market.yes_price || 0;
      if (yesPrice <= 1 || yesPrice >= 99) continue;

      const marketProb = yesPrice;

      const teamKey = normalizeTeamName(marketName);
      if (!Object.keys(TEAM_ALIASES).includes(teamKey)) continue;

      const fplTeam = bootstrapRes.teams.find(
        (t: any) => normalizeTeamName(t.name) === teamKey
      );
      if (!fplTeam) continue;
      const teamShort = fplTeam.short_name;

      const eventLower = eventTitle.toLowerCase();
      const isMatchMarket = eventLower.includes("vs") || eventLower.includes("v.");

      if (isMatchMarket) {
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
        if (Math.abs(edge) < 2) continue;

        addPlayerEdges(edges, projections, playerMap, {
          teamShort,
          teamName: fplTeam.name,
          teamKey,
          market,
          marketName,
          eventTitle,
          modelProb,
          marketProb,
          edge,
          opponent: isHome ? fixture.away_short : fixture.home_short,
          venue: isHome ? "home" : "away",
          context: "match",
        });
      }
    }

    const sorted = edges.sort((a, b) => Math.abs(b.edge_pct) - Math.abs(a.edge_pct));
    const result = sorted.slice(0, 30);

    edgeCache = { data: result, timestamp: Date.now() };
    console.log(`[edge-engine] Computed ${result.length} edge signals from ${eplMarkets.length} EPL markets`);
    return result;
  } catch (e: any) {
    console.error("[edge-engine] Error computing edge signals:", e.message);
    return edgeCache?.data || [];
  }
}

function addPlayerEdges(
  edges: EdgeSignal[],
  projections: any[],
  playerMap: Record<string, any>,
  ctx: {
    teamShort: string;
    teamName: string;
    teamKey: string;
    market: any;
    marketName: string;
    eventTitle: string;
    modelProb: number;
    marketProb: number;
    edge: number;
    opponent: string;
    venue: string;
    context: string;
  }
) {
  const topPlayers = projections
    .filter((p: any) => p.team_short === ctx.teamShort)
    .sort((a: any, b: any) => b.projected_pts - a.projected_pts)
    .slice(0, 3);

  if (topPlayers.length === 0) return;

  for (const player of topPlayers) {
    const fplPlayer = playerMap[player.name.toLowerCase()];
    const confidence: "high" | "medium" | "low" =
      Math.abs(ctx.edge) >= 10 ? "high" : Math.abs(ctx.edge) >= 5 ? "medium" : "low";

    const fullMarketLabel = ctx.eventTitle ? `${ctx.marketName} (${ctx.eventTitle})` : ctx.marketName;
    const contextTag = ctx.context === "match" ? "match result" : ctx.context;

    edges.push({
      id: `${player.name}-${ctx.market.id}`.replace(/\s/g, "-").toLowerCase(),
      player_name: player.name,
      player_team: ctx.teamShort,
      position: player.position,
      market_name: fullMarketLabel,
      market_context: contextTag,
      model_prob: Math.round(ctx.modelProb * 10) / 10,
      market_prob: Math.round(ctx.marketProb * 10) / 10,
      edge_pct: Math.round(ctx.edge * 10) / 10,
      confidence,
      reasoning: `${player.name} projects ${player.projected_pts.toFixed(1)}pts (3GW: ${player.projected_3gw.toFixed(1)}). ${ctx.teamName} ${ctx.venue} vs ${ctx.opponent}. Model: ${ctx.modelProb.toFixed(1)}% vs market ${ctx.marketProb.toFixed(1)}% [${contextTag}]. Edge: ${ctx.edge > 0 ? "+" : ""}${ctx.edge.toFixed(1)}%.`,
      signal_type: ctx.edge > 0 ? "over" : "under",
      projected_pts: player.projected_pts,
      projected_3gw: player.projected_3gw,
      price: fplPlayer ? fplPlayer.now_cost / 10 : player.price || 0,
      ownership_pct: fplPlayer ? parseFloat(fplPlayer.selected_by_percent) : 0,
      form: fplPlayer ? parseFloat(fplPlayer.form) : 0,
      volume: ctx.market.volume || 0,
    });
  }
}
