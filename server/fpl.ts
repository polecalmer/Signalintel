const FPL_BASE = "https://fantasy.premierleague.com/api";

interface FPLBootstrapPlayer {
  id: number;
  web_name: string;
  first_name: string;
  second_name: string;
  team: number;
  element_type: number;
  now_cost: number;
  total_points: number;
  goals_scored: number;
  assists: number;
  clean_sheets: number;
  minutes: number;
  expected_goals: string;
  expected_assists: string;
  expected_goal_involvements: string;
  form: string;
  selected_by_percent: string;
  points_per_game: string;
  bonus: number;
  bps: number;
  ict_index: string;
  influence: string;
  creativity: string;
  threat: string;
  yellow_cards: number;
  red_cards: number;
  saves: number;
  goals_conceded: number;
  starts: number;
  event_points: number;
  transfers_in_event: number;
  transfers_out_event: number;
  cost_change_start: number;
}

interface FPLBootstrapTeam {
  id: number;
  name: string;
  short_name: string;
}

interface FPLBootstrapResponse {
  elements: FPLBootstrapPlayer[];
  teams: FPLBootstrapTeam[];
  element_types: { id: number; singular_name_short: string }[];
  events: { id: number; is_current: boolean; finished: boolean }[];
}

interface FPLPlayerData {
  id: number;
  name: string;
  full_name: string;
  team: string;
  team_short: string;
  position: string;
  price: number;
  total_points: number;
  goals: number;
  assists: number;
  clean_sheets: number;
  minutes: number;
  xG: number;
  xA: number;
  xGI: number;
  form: number;
  ownership_pct: number;
  ppg: number;
  bonus: number;
  bps: number;
  ict: number;
  influence: number;
  creativity: number;
  threat: number;
  yellow_cards: number;
  red_cards: number;
  saves: number;
  goals_conceded: number;
  starts: number;
  event_points: number;
  transfers_in: number;
  transfers_out: number;
  price_change: number;
}

let playersCache: { data: FPLPlayerData[]; currentGW: number; timestamp: number } | null = null;

export async function fetchFPLPlayers(): Promise<{ players: FPLPlayerData[]; currentGW: number }> {
  if (playersCache && Date.now() - playersCache.timestamp < CACHE_TTL) {
    return { players: playersCache.data, currentGW: playersCache.currentGW };
  }

  const res = await fetch(`${FPL_BASE}/bootstrap-static/`);
  if (!res.ok) {
    throw new Error(`FPL API error: ${res.status}`);
  }
  const data: FPLBootstrapResponse = await res.json();

  const teamMap: Record<number, FPLBootstrapTeam> = {};
  for (const t of data.teams) {
    teamMap[t.id] = t;
  }

  const posMap: Record<number, string> = {};
  for (const et of data.element_types) {
    posMap[et.id] = et.singular_name_short;
  }

  const currentEvent = data.events.find(e => e.is_current);
  const currentGW = currentEvent?.id || data.events.filter(e => e.finished).length;

  const players: FPLPlayerData[] = data.elements.map(p => ({
    id: p.id,
    name: p.web_name,
    full_name: `${p.first_name} ${p.second_name}`,
    team: teamMap[p.team]?.name || "Unknown",
    team_short: teamMap[p.team]?.short_name || "???",
    position: posMap[p.element_type] || "???",
    price: p.now_cost / 10,
    total_points: p.total_points,
    goals: p.goals_scored,
    assists: p.assists,
    clean_sheets: p.clean_sheets,
    minutes: p.minutes,
    xG: parseFloat(p.expected_goals || "0"),
    xA: parseFloat(p.expected_assists || "0"),
    xGI: parseFloat(p.expected_goal_involvements || "0"),
    form: parseFloat(p.form || "0"),
    ownership_pct: parseFloat(p.selected_by_percent || "0"),
    ppg: parseFloat(p.points_per_game || "0"),
    bonus: p.bonus,
    bps: p.bps,
    ict: parseFloat(p.ict_index || "0"),
    influence: parseFloat(p.influence || "0"),
    creativity: parseFloat(p.creativity || "0"),
    threat: parseFloat(p.threat || "0"),
    yellow_cards: p.yellow_cards,
    red_cards: p.red_cards,
    saves: p.saves,
    goals_conceded: p.goals_conceded,
    starts: p.starts,
    event_points: p.event_points,
    transfers_in: p.transfers_in_event,
    transfers_out: p.transfers_out_event,
    price_change: p.cost_change_start / 10,
  }));

  playersCache = { data: players, currentGW, timestamp: Date.now() };
  return { players, currentGW };
}

interface FPLStandingEntry {
  entry: number;
  entry_name: string;
  player_name: string;
  rank: number;
  last_rank: number;
  total: number;
  event_total: number;
}

interface FPLLeagueResponse {
  league: { id: number; name: string; created: string };
  standings: { results: FPLStandingEntry[]; has_next: boolean };
}

interface FPLHistoryEvent {
  event: number;
  points: number;
  total_points: number;
  event_transfers: number;
  event_transfers_cost: number;
}

interface FPLHistoryResponse {
  current: FPLHistoryEvent[];
}

interface LeagueData {
  league: { id: number; name: string; created: string };
  standings: Array<{
    entry: number;
    entry_name: string;
    player_name: string;
    rank: number;
    last_rank: number;
    total: number;
    event_total: number;
    total_hits: number;
    gw_transfers: number;
  }>;
  histories: Record<number, FPLHistoryEvent[]>;
  win_probabilities: Record<string, any>[];
}

const leagueCache = new Map<number, { data: LeagueData; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000;

export async function fetchFPLLeague(leagueId: number): Promise<LeagueData> {
  const cached = leagueCache.get(leagueId);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const standingsRes = await fetch(`${FPL_BASE}/leagues-classic/${leagueId}/standings/`);
  if (!standingsRes.ok) {
    throw new Error(`FPL API error: ${standingsRes.status}`);
  }
  const standingsData: FPLLeagueResponse = await standingsRes.json();

  const entries = standingsData.standings.results;

  const historyPromises = entries.map(async (entry) => {
    try {
      const res = await fetch(`${FPL_BASE}/entry/${entry.entry}/history/`);
      if (!res.ok) return { entry: entry.entry, history: [] };
      const data: FPLHistoryResponse = await res.json();
      return { entry: entry.entry, history: data.current || [] };
    } catch {
      return { entry: entry.entry, history: [] };
    }
  });

  const historyResults = await Promise.all(historyPromises);
  const histories: Record<number, FPLHistoryEvent[]> = {};
  for (const h of historyResults) {
    histories[h.entry] = h.history;
  }

  const winProbs = calculateWinProbabilities(entries, histories);

  const result: LeagueData = {
    league: standingsData.league,
    standings: entries.map(e => {
      const history = histories[e.entry] || [];
      const totalHits = history.reduce((sum, gw) => sum + (gw.event_transfers_cost || 0), 0);
      const latestGW = history.length > 0 ? history[history.length - 1] : null;
      const gwTransfers = latestGW?.event_transfers || 0;
      return {
        entry: e.entry,
        entry_name: e.entry_name,
        player_name: e.player_name,
        rank: e.rank,
        last_rank: e.last_rank,
        total: e.total,
        event_total: e.event_total,
        total_hits: totalHits,
        gw_transfers: gwTransfers,
      };
    }),
    histories,
    win_probabilities: winProbs,
  };

  leagueCache.set(leagueId, { data: result, timestamp: Date.now() });
  return result;
}

function calculateWinProbabilities(
  entries: FPLStandingEntry[],
  histories: Record<number, FPLHistoryEvent[]>
): Record<string, any>[] {
  const maxGW = Math.max(
    ...Object.values(histories).map(h => h.length),
    1
  );

  const gwData: Record<string, any>[] = [];

  for (let gw = 1; gw <= maxGW; gw++) {
    const totals: { name: string; total: number; ppg: number }[] = [];

    for (const entry of entries) {
      const history = histories[entry.entry] || [];
      const gwEntry = history.find(h => h.event === gw);
      const totalAtGW = gwEntry?.total_points || 0;
      const ppg = gw > 0 ? totalAtGW / gw : 0;
      totals.push({ name: entry.entry_name, total: totalAtGW, ppg });
    }

    const maxTotal = Math.max(...totals.map(t => t.total), 1);
    const minTotal = Math.min(...totals.map(t => t.total));
    const range = maxTotal - minTotal || 1;
    const remainingGWs = 38 - gw;

    const rawProbs = totals.map(t => {
      const normalized = (t.total - minTotal) / range;
      const maxPPG = Math.max(...totals.map(x => x.ppg), 1);
      const momentumFactor = t.ppg / maxPPG;
      const decayFactor = Math.max(0.2, 1 - (remainingGWs / 38) * 0.6);
      return Math.pow(normalized * 0.6 + momentumFactor * 0.4, 1 + decayFactor);
    });

    const totalProb = rawProbs.reduce((a, b) => a + b, 0) || 1;

    const row: Record<string, any> = { gw: `GW${gw}` };
    totals.forEach((t, idx) => {
      row[t.name] = parseFloat(((rawProbs[idx] / totalProb) * 100).toFixed(1));
    });
    gwData.push(row);
  }

  return gwData;
}
