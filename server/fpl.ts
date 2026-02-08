const FPL_BASE = "https://fantasy.premierleague.com/api";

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
    standings: entries.map(e => ({
      entry: e.entry,
      entry_name: e.entry_name,
      player_name: e.player_name,
      rank: e.rank,
      last_rank: e.last_rank,
      total: e.total,
      event_total: e.event_total,
    })),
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
