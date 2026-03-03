import { fetchPolymarketSports, type NormalizedMarket } from "./polymarket";
import { getBootstrapData, FPL_BASE, fetchWithTimeout } from "./fpl-cache";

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
  cost_change_event: number;
  news: string;
  news_added: string | null;
  status: string;
  chance_of_playing_next_round: number | null;
  chance_of_playing_this_round: number | null;
}

interface FPLBootstrapTeam {
  id: number;
  name: string;
  short_name: string;
}

interface FPLEvent {
  id: number;
  name: string;
  deadline_time: string;
  is_current: boolean;
  is_next: boolean;
  is_previous: boolean;
  finished: boolean;
  average_entry_score: number;
  highest_score: number | null;
  most_captained: number | null;
  most_selected: number | null;
  most_transferred_in: number | null;
  top_element: number | null;
  top_element_info: { id: number; points: number } | null;
  chip_plays: { chip_name: string; num_played: number }[];
}

interface FPLBootstrapResponse {
  elements: FPLBootstrapPlayer[];
  teams: FPLBootstrapTeam[];
  element_types: { id: number; singular_name_short: string }[];
  events: FPLEvent[];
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
  team_id: number;
}

let playersCache: { data: FPLPlayerData[]; currentGW: number; timestamp: number } | null = null;

export async function fetchFPLPlayers(): Promise<{ players: FPLPlayerData[]; currentGW: number }> {
  if (playersCache && Date.now() - playersCache.timestamp < CACHE_TTL) {
    return { players: playersCache.data, currentGW: playersCache.currentGW };
  }

  const bootstrapData = await getBootstrapData();
  if (!bootstrapData) {
    throw new Error("FPL API unavailable");
  }
  const data: FPLBootstrapResponse = bootstrapData;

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
    team_id: p.team,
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

interface FPLChipUsage {
  name: string;
  time: string;
  event: number;
}

interface FPLHistoryResponse {
  current: FPLHistoryEvent[];
  chips: FPLChipUsage[];
}

interface LeagueStanding {
  entry: number;
  entry_name: string;
  player_name: string;
  rank: number;
  last_rank: number;
  total: number;
  event_total: number;
  total_hits: number;
  gw_transfers: number;
  overall_rank: number | null;
  est_gw_points: number | null;
  est_total: number | null;
  est_rank: number | null;
  est_bonus: number;
  auto_sub_points: number;
  active_chip: string | null;
}

interface LeagueData {
  league: { id: number; name: string; created: string };
  standings: LeagueStanding[];
  histories: Record<number, FPLHistoryEvent[]>;
  chips: Record<number, FPLChipUsage[]>;
  win_probabilities: Record<string, any>[];
  squad_heatmap: Record<number, { web_name: string; live_points: number; est_bonus: number; total: number; is_captain: boolean; multiplier: number; minutes: number }[]>;
}

const leagueCache = new Map<number, { data: LeagueData; timestamp: number }>();
const CACHE_TTL = 5 * 60 * 1000;

function computeEstBonusPerFixture(
  liveElements: Map<number, any>,
  finishedFixtures: Set<number>
): Map<number, number> {
  const estBonus = new Map<number, number>();
  const fixturePlayerBps = new Map<number, { id: number; bps: number }[]>();

  for (const [elId, stats] of liveElements) {
    if (!stats || stats.minutes === 0) continue;
    const fixture = stats.fixture;
    if (!fixture) continue;

    if (finishedFixtures.has(fixture)) {
      continue;
    }

    const bps = stats.bps || 0;
    if (!fixturePlayerBps.has(fixture)) {
      fixturePlayerBps.set(fixture, []);
    }
    fixturePlayerBps.get(fixture)!.push({ id: elId, bps });
  }

  for (const [, players] of fixturePlayerBps) {
    players.sort((a, b) => b.bps - a.bps);
    const uniqueBps = [...new Set(players.map(p => p.bps))];

    for (const p of players) {
      const bpsRank = uniqueBps.indexOf(p.bps);
      if (bpsRank === 0) estBonus.set(p.id, (estBonus.get(p.id) || 0) + 3);
      else if (bpsRank === 1) estBonus.set(p.id, (estBonus.get(p.id) || 0) + 2);
      else if (bpsRank === 2) estBonus.set(p.id, (estBonus.get(p.id) || 0) + 1);
    }
  }

  return estBonus;
}

function computeAutoSubsForPicks(
  picks: { element: number; position: number; multiplier: number; element_type: number; minutes: number; fixture_finished: boolean }[]
): Set<number> {
  const comingOn = new Set<number>();
  const starters = picks.filter(p => p.position <= 11);
  const bench = picks.filter(p => p.position > 11).sort((a, b) => a.position - b.position);
  if (!starters.length || !bench.length) return comingOn;

  const didntPlay = starters.filter(s => s.fixture_finished && s.minutes === 0);
  if (didntPlay.length === 0) return comingOn;

  const posCount = { DEF: 0, MID: 0, FWD: 0 };
  const posMap: Record<number, string> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };
  for (const s of starters) {
    const pos = posMap[s.element_type] || "";
    if (pos in posCount) posCount[pos as keyof typeof posCount]++;
  }

  for (const out of didntPlay) {
    const outPos = posMap[out.element_type] || "";
    if (outPos === "GKP") {
      const gkSub = bench.find(b => posMap[b.element_type] === "GKP" && b.minutes > 0 && !comingOn.has(b.element));
      if (gkSub) comingOn.add(gkSub.element);
      continue;
    }

    for (const sub of bench) {
      if (comingOn.has(sub.element)) continue;
      if (sub.minutes === 0) continue;
      const subPos = posMap[sub.element_type] || "";
      if (subPos === "GKP") continue;

      let valid = true;
      const tempCount = { ...posCount };
      if (outPos in tempCount) tempCount[outPos as keyof typeof tempCount]--;
      if (subPos in tempCount) tempCount[subPos as keyof typeof tempCount]++;
      if (tempCount.DEF < 3 || tempCount.MID < 2 || tempCount.FWD < 1) valid = false;

      if (valid) {
        comingOn.add(sub.element);
        if (outPos in posCount) posCount[outPos as keyof typeof posCount]--;
        if (subPos in posCount) posCount[subPos as keyof typeof posCount]++;
        break;
      }
    }
  }
  return comingOn;
}

export async function fetchFPLLeague(leagueId: number): Promise<LeagueData> {
  const cached = leagueCache.get(leagueId);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const [standingsRes, playersData] = await Promise.all([
    fetchWithTimeout(`${FPL_BASE}/leagues-classic/${leagueId}/standings/`),
    fetchFPLPlayers(),
  ]);
  if (!standingsRes.ok) {
    throw new Error(`FPL API error: ${standingsRes.status}`);
  }
  const standingsData: FPLLeagueResponse = await standingsRes.json();
  const entries = standingsData.standings.results;

  const currentGW = playersData.currentGW;

  const [liveRes, fixturesRes] = await Promise.all([
    fetchWithTimeout(`${FPL_BASE}/event/${currentGW}/live/`).then(r => r.ok ? r.json() : null),
    fetchWithTimeout(`${FPL_BASE}/fixtures/?event=${currentGW}`).then(r => r.ok ? r.json() : []),
  ]);

  const liveElements = new Map<number, any>();
  if (liveRes?.elements) {
    for (const el of liveRes.elements) {
      const stats = el.stats || {};
      const fixture = el.explain?.[0]?.fixture;
      liveElements.set(el.id, { ...stats, fixture });
    }
  }

  const teamFixtureFinished = new Map<number, boolean>();
  const teamFixtureStarted = new Map<number, boolean>();
  const finishedFixtureIds = new Set<number>();
  if (Array.isArray(fixturesRes)) {
    for (const fix of fixturesRes) {
      if (fix.started) {
        teamFixtureStarted.set(fix.team_h, true);
        teamFixtureStarted.set(fix.team_a, true);
      }
      if (fix.finished_provisional || fix.finished) {
        teamFixtureFinished.set(fix.team_h, true);
        teamFixtureFinished.set(fix.team_a, true);
        finishedFixtureIds.add(fix.id);
      }
    }
  }

  const playerMap = new Map<number, (typeof playersData.players)[0]>();
  for (const p of playersData.players) {
    playerMap.set(p.id, p);
  }

  const posNameMap: Record<string, number> = { GKP: 1, DEF: 2, MID: 3, FWD: 4 };
  const estBonusMap = computeEstBonusPerFixture(liveElements, finishedFixtureIds);

  const BATCH_SIZE = 5;
  const entryBatches: typeof entries[] = [];
  for (let i = 0; i < entries.length; i += BATCH_SIZE) {
    entryBatches.push(entries.slice(i, i + BATCH_SIZE));
  }

  const allEntryResults: any[] = [];
  for (const batch of entryBatches) {
    const batchResults = await Promise.all(batch.map(async (entry) => {
    try {
      const [histRes, entryRes, picksRes] = await Promise.all([
        fetchWithTimeout(`${FPL_BASE}/entry/${entry.entry}/history/`),
        fetchWithTimeout(`${FPL_BASE}/entry/${entry.entry}/`),
        fetchWithTimeout(`${FPL_BASE}/entry/${entry.entry}/event/${currentGW}/picks/`).then(r => r.ok ? r.json() as Promise<FPLPicksResponse> : null),
      ]);
      const histData = histRes.ok ? (await histRes.json()) as FPLHistoryResponse : null;
      const history = histData?.current || [];
      const chips = histData?.chips || [];
      const entryData = entryRes.ok ? await entryRes.json() : null;

      const picks = (picksRes?.picks || []).map(pick => {
        const player = playerMap.get(pick.element);
        const live = liveElements.get(pick.element);
        const teamId = player?.team_id || 0;
        const fixtureFinished = teamFixtureFinished.get(teamId) || false;
        const fixtureStarted = teamFixtureStarted.get(teamId) || false;
        const minutes = live?.minutes || 0;
        const estBonus = (minutes > 0 && !fixtureFinished) ? (estBonusMap.get(pick.element) || 0) : 0;
        return {
          element: pick.element,
          position: pick.position,
          multiplier: pick.multiplier,
          is_captain: pick.is_captain,
          is_vice_captain: pick.is_vice_captain,
          element_type: posNameMap[player?.position || ""] || 0,
          minutes,
          fixture_finished: fixtureFinished,
          fixture_started: fixtureStarted,
          live_points: live?.total_points ?? player?.event_points ?? 0,
          web_name: player?.name || `ID${pick.element}`,
          est_bonus: estBonus,
        };
      });

      const isBBChip = picksRes?.active_chip === "bboost";
      const starters = picks.filter(p => p.position <= 11);
      const bench = picks.filter(p => p.position > 11);

      const autoSubs = isBBChip ? new Set<number>() : computeAutoSubsForPicks(picks);

      let estGWPoints = 0;
      let estBonusTotal = 0;
      let autoSubPoints = 0;

      for (const p of starters) {
        const eb = (p.minutes > 0 && !p.fixture_finished) ? (estBonusMap.get(p.element) || 0) : 0;
        estGWPoints += (p.live_points + eb) * p.multiplier;
        estBonusTotal += eb * p.multiplier;
      }

      if (isBBChip) {
        for (const p of bench) {
          const eb = (p.minutes > 0 && !p.fixture_finished) ? (estBonusMap.get(p.element) || 0) : 0;
          estGWPoints += (p.live_points + eb) * 1;
          estBonusTotal += eb;
        }
      } else {
        for (const p of bench) {
          if (autoSubs.has(p.element)) {
            const eb = (p.minutes > 0 && !p.fixture_finished) ? (estBonusMap.get(p.element) || 0) : 0;
            const pts = p.live_points + eb;
            estGWPoints += pts;
            autoSubPoints += pts;
            estBonusTotal += eb;
          }
        }
      }

      const transferCost = picksRes?.entry_history?.event_transfers_cost || 0;
      estGWPoints -= transferCost;

      const currentGWHist = history.find(h => h.event === currentGW);
      const prevGWHist = history.find(h => h.event === currentGW - 1);
      const prevTotal = prevGWHist
        ? prevGWHist.total_points
        : currentGWHist
          ? currentGWHist.total_points - currentGWHist.points
          : entry.total - entry.event_total;
      const estTotal = prevTotal + estGWPoints;

      const squadPicks = picks.filter(p => p.position <= 11 || isBBChip || autoSubs.has(p.element)).map(p => ({
        web_name: p.web_name,
        live_points: p.live_points,
        est_bonus: p.est_bonus,
        total: (p.live_points + p.est_bonus) * p.multiplier,
        is_captain: p.is_captain,
        multiplier: p.multiplier,
        minutes: p.minutes,
      }));

      return {
        entry: entry.entry,
        history,
        chips,
        overall_rank: entryData?.summary_overall_rank || null,
        est_gw_points: estGWPoints,
        est_total: estTotal,
        est_bonus: estBonusTotal,
        auto_sub_points: autoSubPoints,
        active_chip: picksRes?.active_chip || null,
        gw_transfers: picksRes?.entry_history?.event_transfers || 0,
        transfer_cost: transferCost,
        squad_picks: squadPicks,
      };
    } catch {
      return {
        entry: entry.entry,
        history: [] as FPLHistoryEvent[],
        chips: [] as FPLChipUsage[],
        overall_rank: null,
        est_gw_points: null as number | null,
        est_total: null as number | null,
        est_bonus: 0,
        auto_sub_points: 0,
        active_chip: null,
        gw_transfers: 0,
        transfer_cost: 0,
        squad_picks: [] as any[],
      };
    }
  }));
    allEntryResults.push(...batchResults);
  }

  const entryResults = allEntryResults;
  const histories: Record<number, FPLHistoryEvent[]> = {};
  const chipData: Record<number, FPLChipUsage[]> = {};
  const overallRanks: Record<number, number | null> = {};
  for (const h of entryResults) {
    histories[h.entry] = h.history;
    chipData[h.entry] = h.chips;
    overallRanks[h.entry] = h.overall_rank;
  }

  const winProbs = calculateWinProbabilities(entries, histories);

  let standings: LeagueStanding[] = entries.map(e => {
    const er = entryResults.find(r => r.entry === e.entry)!;
    const history = histories[e.entry] || [];
    const totalHits = history.reduce((sum, gw) => sum + (gw.event_transfers_cost || 0), 0);
    return {
      entry: e.entry,
      entry_name: e.entry_name,
      player_name: e.player_name,
      rank: e.rank,
      last_rank: e.last_rank,
      total: e.total,
      event_total: e.event_total,
      total_hits: totalHits,
      gw_transfers: er.gw_transfers,
      overall_rank: overallRanks[e.entry],
      est_gw_points: er.est_gw_points,
      est_total: er.est_total,
      est_rank: null,
      est_bonus: er.est_bonus,
      auto_sub_points: er.auto_sub_points,
      active_chip: er.active_chip,
    };
  });

  const sortable = standings.filter(s => s.est_total !== null);
  sortable.sort((a, b) => (b.est_total || 0) - (a.est_total || 0));
  sortable.forEach((s, i) => { s.est_rank = i + 1; });

  const squadHeatmap: Record<number, any[]> = {};
  for (const er of entryResults) {
    squadHeatmap[er.entry] = er.squad_picks;
  }

  const result: LeagueData = {
    league: standingsData.league,
    standings,
    histories,
    chips: chipData,
    win_probabilities: winProbs,
    squad_heatmap: squadHeatmap,
  };

  if (leagueCache.size >= 50) {
    const oldest = leagueCache.keys().next().value;
    if (oldest !== undefined) leagueCache.delete(oldest);
  }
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

export interface IntelFeedItem {
  id: string;
  source: string;
  type: string;
  title: string;
  content: string;
  time: string;
  priority: number;
  market_id?: string;
  yes_price?: number;
  no_price?: number;
  change_pct?: string;
  volume?: number;
}

let intelCache: { data: IntelFeedItem[]; timestamp: number } | null = null;

export async function fetchFPLIntelligence(): Promise<IntelFeedItem[]> {
  if (intelCache && Date.now() - intelCache.timestamp < CACHE_TTL) {
    return intelCache.data;
  }

  const bootstrapData = await getBootstrapData();
  if (!bootstrapData) throw new Error("FPL API unavailable");
  const data: FPLBootstrapResponse = bootstrapData;

  const teamMap: Record<number, string> = {};
  for (const t of data.teams) teamMap[t.id] = t.short_name;

  const posMap: Record<number, string> = {};
  for (const et of data.element_types) posMap[et.id] = et.singular_name_short;

  const items: IntelFeedItem[] = [];
  const now = new Date();

  const currentGW = data.events.find(e => e.is_current);
  const nextGW = data.events.find(e => e.is_next);

  if (nextGW) {
    const deadline = new Date(nextGW.deadline_time);
    const diff = deadline.getTime() - now.getTime();
    const hoursLeft = Math.floor(diff / (1000 * 60 * 60));
    const minsLeft = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const deadlineStr = deadline.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
    const urgency = diff > 0 && hoursLeft < 24 ? "URGENT" : diff > 0 ? `${hoursLeft}h ${minsLeft}m remaining` : "PASSED";
    items.push({
      id: "deadline",
      source: "FPL",
      type: "Deadline",
      title: `${nextGW.name} Deadline`,
      content: `Deadline: ${deadlineStr} GMT. ${urgency}. Lock in your transfers and captain pick before time runs out.`,
      time: urgency,
      priority: diff > 0 && hoursLeft < 24 ? 100 : 90,
    });
  }

  if (currentGW) {
    const gwItems: string[] = [];
    if (currentGW.average_entry_score) gwItems.push(`Avg score: ${currentGW.average_entry_score}`);
    if (currentGW.highest_score) gwItems.push(`Highest: ${currentGW.highest_score}`);
    if (currentGW.top_element_info) {
      const topPlayer = data.elements.find(e => e.id === currentGW.top_element);
      if (topPlayer) gwItems.push(`Top scorer: ${topPlayer.web_name} (${currentGW.top_element_info.points} pts)`);
    }
    if (currentGW.most_captained) {
      const capPlayer = data.elements.find(e => e.id === currentGW.most_captained);
      if (capPlayer) gwItems.push(`Most captained: ${capPlayer.web_name} (${parseFloat(capPlayer.selected_by_percent)}% owned)`);
    }
    const chipPlays = currentGW.chip_plays?.filter(c => c.num_played > 0).map(c => `${c.chip_name}: ${(c.num_played / 1000).toFixed(0)}k played`).join(", ");
    if (chipPlays) gwItems.push(`Chips: ${chipPlays}`);
    if (gwItems.length > 0) {
      items.push({
        id: "gw-summary",
        source: "FPL",
        type: "Summary",
        title: `${currentGW.name} Summary`,
        content: gwItems.join(". ") + ".",
        time: "Current GW",
        priority: 85,
      });
    }
  }

  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  const injuries = data.elements
    .filter(p => p.news && p.news.length > 0 && (p.status === "i" || p.status === "d") && !p.news.toLowerCase().includes("loan"))
    .filter(p => {
      if (!p.news_added) return false;
      const newsDate = new Date(p.news_added);
      return newsDate >= sevenDaysAgo;
    })
    .sort((a, b) => parseFloat(b.selected_by_percent) - parseFloat(a.selected_by_percent))
    .slice(0, 8);

  for (const p of injuries) {
    const team = teamMap[p.team] || "???";
    const pos = posMap[p.element_type] || "???";
    const chance = p.chance_of_playing_next_round;
    const chanceStr = chance !== null && chance !== undefined ? ` ${chance}% chance of playing.` : "";
    const owned = parseFloat(p.selected_by_percent);
    const ownershipNote = owned > 15 ? ` Owned by ${owned}% of managers — high-impact absence.` : ` Owned by ${owned}%.`;
    const priceStr = `£${(p.now_cost / 10).toFixed(1)}m`;
    items.push({
      id: `injury-${p.id}`,
      source: "Injury Room",
      type: p.status === "i" ? "Injured" : "Doubt",
      title: `${p.web_name} (${team}) — ${p.status === "i" ? "Injured" : "Doubtful"}`,
      content: `${pos} | ${priceStr}. ${p.news}.${chanceStr}${ownershipNote}`,
      time: p.news_added ? formatTimeAgo(new Date(p.news_added), now) : "Recent",
      priority: p.status === "i" ? 80 : 70,
    });
  }

  const transfersIn = [...data.elements]
    .sort((a, b) => b.transfers_in_event - a.transfers_in_event)
    .slice(0, 5);

  const transfersOut = [...data.elements]
    .sort((a, b) => b.transfers_out_event - a.transfers_out_event)
    .slice(0, 5);

  const inList = transfersIn.map(p => `${p.web_name} (${teamMap[p.team]}) +${formatNumber(p.transfers_in_event)}`).join(", ");
  const outList = transfersOut.map(p => `${p.web_name} (${teamMap[p.team]}) -${formatNumber(p.transfers_out_event)}`).join(", ");

  items.push({
    id: "transfers-in",
    source: "Transfer Hub",
    type: "Transfers In",
    title: "Most Transferred In This GW",
    content: inList,
    time: "Live",
    priority: 60,
  });

  items.push({
    id: "transfers-out",
    source: "Transfer Hub",
    type: "Transfers Out",
    title: "Most Transferred Out This GW",
    content: outList,
    time: "Live",
    priority: 55,
  });

  const risers = data.elements.filter(p => p.cost_change_event > 0).sort((a, b) => b.cost_change_event - a.cost_change_event).slice(0, 5);
  const fallers = data.elements.filter(p => p.cost_change_event < 0).sort((a, b) => a.cost_change_event - b.cost_change_event).slice(0, 5);

  if (risers.length > 0) {
    items.push({
      id: "price-rise",
      source: "Price Watch",
      type: "Price Rise",
      title: "GW Price Risers",
      content: risers.map(p => `${p.web_name} (${teamMap[p.team]}) +£${(p.cost_change_event / 10).toFixed(1)}m → £${(p.now_cost / 10).toFixed(1)}m`).join(", "),
      time: "This GW",
      priority: 50,
    });
  }

  if (fallers.length > 0) {
    items.push({
      id: "price-fall",
      source: "Price Watch",
      type: "Price Drop",
      title: "GW Price Fallers",
      content: fallers.map(p => `${p.web_name} (${teamMap[p.team]}) -£${(Math.abs(p.cost_change_event) / 10).toFixed(1)}m → £${(p.now_cost / 10).toFixed(1)}m`).join(", "),
      time: "This GW",
      priority: 45,
    });
  }

  const formPlayers = [...data.elements]
    .filter(p => p.minutes > 200)
    .sort((a, b) => parseFloat(b.form) - parseFloat(a.form))
    .slice(0, 5);

  items.push({
    id: "hot-form",
    source: "Form Guide",
    type: "Hot Streak",
    title: "Highest Form Players",
    content: formPlayers.map(p => `${p.web_name} (${teamMap[p.team]}) — Form: ${p.form}, PPG: ${p.points_per_game}, £${(p.now_cost / 10).toFixed(1)}m, ${p.selected_by_percent}% owned`).join(". "),
    time: "Current",
    priority: 40,
  });

  try {
    const fixturesRes = await fetchWithTimeout(`${FPL_BASE}/fixtures/`);
    if (fixturesRes.ok) {
      const allFixtures: Array<{ id: number; event: number | null; team_h: number; team_a: number; finished: boolean }> = await fixturesRes.json();
      const upcomingGWs = data.events
        .filter((e: any) => !e.finished)
        .sort((a: any, b: any) => a.id - b.id)
        .slice(0, 5);

      for (const gw of upcomingGWs) {
        const gwFixtures = allFixtures.filter(f => f.event === gw.id);
        const teamAppearances: Record<number, number> = {};
        for (const f of gwFixtures) {
          teamAppearances[f.team_h] = (teamAppearances[f.team_h] || 0) + 1;
          teamAppearances[f.team_a] = (teamAppearances[f.team_a] || 0) + 1;
        }

        const dgwTeamIds = Object.entries(teamAppearances)
          .filter(([, count]) => count >= 2)
          .map(([id]) => parseInt(id));

        if (dgwTeamIds.length > 0) {
          const dgwTeamNames = dgwTeamIds.map(id => teamMap[id] || "???");

          const keyPlayers = data.elements
            .filter((p: any) => dgwTeamIds.includes(p.team) && p.minutes > 200 && p.starts >= 3)
            .sort((a: any, b: any) => parseFloat(b.form) - parseFloat(a.form))
            .slice(0, 8);

          const playerList = keyPlayers.map((p: any) => {
            const pos = posMap[p.element_type] || "???";
            return `${p.web_name} (${teamMap[p.team]}, ${pos}) — Form: ${p.form}, £${(p.now_cost / 10).toFixed(1)}m, ${p.selected_by_percent}% owned`;
          }).join(". ");

          const teamList = dgwTeamNames.join(", ");
          const matchCount = dgwTeamIds.reduce((sum, id) => sum + (teamAppearances[id] || 0), 0) / 2;

          items.push({
            id: `dgw-${gw.id}`,
            source: "Schedule",
            type: "DGW Alert",
            title: `Double Gameweek ${gw.id} — ${dgwTeamIds.length} Teams`,
            content: `Teams with double fixtures: ${teamList}. ${Math.round(matchCount)} extra matches. Key players to target: ${playerList}.`,
            time: `GW${gw.id}`,
            priority: gw.is_next ? 95 : 35,
          });
        }
      }
    }
  } catch (e) {
  }

  try {
    const allMarkets = await fetchPolymarketSports();
    const eplMarkets = allMarkets
      .filter(m => m.category === "epl" && m.status === "active")
      .slice(0, 6);

    eplMarkets.forEach((m, i) => {
      const changePct = m.change_pct;
      const isUp = changePct.startsWith("+") && changePct !== "+0%" && changePct !== "+0.0%";
      const isDown = changePct.startsWith("-");
      const trendIcon = isUp ? "\u25B2" : isDown ? "\u25BC" : "\u25C6";
      const trendLabel = isUp ? "rising" : isDown ? "falling" : "steady";

      items.push({
        id: `market-${m.id}`,
        source: "Polymarket",
        type: "Market",
        title: m.name,
        content: `YES ${m.yes_price}\u00A2 / NO ${m.no_price}\u00A2 ${trendIcon} ${changePct} (${trendLabel}). Vol: ${formatMarketVol(m.volume)}. ${m.event_title}.`,
        time: "Live",
        priority: 65 - i * 5,
        market_id: m.id,
        yes_price: m.yes_price,
        no_price: m.no_price,
        change_pct: m.change_pct,
        volume: m.volume,
      });
    });
  } catch (e) {
    console.error("[fpl] Error adding market items to feed:", e);
  }

  items.sort((a, b) => b.priority - a.priority);

  intelCache = { data: items, timestamp: Date.now() };
  return items;
}

function formatMarketVol(vol: number): string {
  if (vol >= 1_000_000) return `$${(vol / 1_000_000).toFixed(1)}M`;
  if (vol >= 1_000) return `$${(vol / 1_000).toFixed(0)}K`;
  return `$${vol}`;
}

export interface ResearchItem {
  id: string;
  type: "REPORT" | "DATA" | "NEWS" | "NOTES" | "ALERT";
  source: string;
  title: string;
  preview: string;
  detail: string;
  time: string;
  tags: string[];
  relevance: string;
  priority: number;
  key_stat?: { label: string; value: string; pct: number; direction: "up" | "down" | "neutral" };
  related_players?: { name: string; team: string; action: string }[];
}

let researchCache: { data: ResearchItem[]; timestamp: number } | null = null;

export async function fetchFPLResearch(): Promise<ResearchItem[]> {
  if (researchCache && Date.now() - researchCache.timestamp < CACHE_TTL) {
    return researchCache.data;
  }

  const bootstrapData = await getBootstrapData();
  if (!bootstrapData) throw new Error("FPL API unavailable");
  const data: FPLBootstrapResponse = bootstrapData;

  const teamMap: Record<number, string> = {};
  for (const t of data.teams) teamMap[t.id] = t.short_name;

  const posMap: Record<number, string> = {};
  for (const et of data.element_types) posMap[et.id] = et.singular_name_short;

  const items: ResearchItem[] = [];
  const now = new Date();

  const qualifiedPlayers = data.elements.filter(p => p.minutes > 200 && p.starts >= 3);

  const xgOverperformers = qualifiedPlayers
    .map(p => ({
      player: p,
      xG: parseFloat(p.expected_goals),
      goals: p.goals_scored,
      diff: p.goals_scored - parseFloat(p.expected_goals),
      ratio: parseFloat(p.expected_goals) > 0.5 ? p.goals_scored / parseFloat(p.expected_goals) : 1,
    }))
    .filter(p => p.diff > 2 && p.xG > 1)
    .sort((a, b) => b.diff - a.diff)
    .slice(0, 5);

  for (const p of xgOverperformers) {
    const team = teamMap[p.player.team] || "???";
    const pctOver = ((p.ratio - 1) * 100).toFixed(0);
    items.push({
      id: `xg-over-${p.player.id}`,
      type: "DATA",
      source: "xG Model",
      title: `xG Overperformance: ${p.player.web_name}`,
      preview: `${p.goals} goals from ${p.xG.toFixed(1)} xG — overperforming by ${p.diff.toFixed(1)} goals. Regression risk.`,
      detail: `${p.player.web_name} (${team}) has scored ${p.goals} goals from ${p.xG.toFixed(1)} xG this season, a +${pctOver}% overperformance rate. Historical data suggests mean reversion is likely. At £${(p.player.now_cost / 10).toFixed(1)}m with ${p.player.selected_by_percent}% ownership, this represents a potential sell signal for managers chasing sustainable returns. Form: ${p.player.form}, PPG: ${p.player.points_per_game}.`,
      time: formatTimeAgo(now, now),
      tags: ["xG Analysis", team],
      relevance: parseFloat(p.player.selected_by_percent) > 20 ? "High (Widely Owned)" : "Medium",
      priority: 80 + Math.min(p.diff * 2, 10),
      key_stat: { label: "Goals vs xG Difference", value: `+${p.diff.toFixed(1)}`, pct: Math.min(p.ratio * 50, 95), direction: "up" },
      related_players: [{ name: `${p.player.web_name} (${team})`, team, action: parseFloat(p.player.selected_by_percent) > 15 ? "Sell Risk" : "Monitor" }],
    });
  }

  const xgUnderperformers = qualifiedPlayers
    .map(p => ({
      player: p,
      xG: parseFloat(p.expected_goals),
      goals: p.goals_scored,
      diff: parseFloat(p.expected_goals) - p.goals_scored,
      ratio: parseFloat(p.expected_goals) > 0.5 ? p.goals_scored / parseFloat(p.expected_goals) : 1,
    }))
    .filter(p => p.diff > 2 && p.xG > 2)
    .sort((a, b) => b.diff - a.diff)
    .slice(0, 4);

  for (const p of xgUnderperformers) {
    const team = teamMap[p.player.team] || "???";
    items.push({
      id: `xg-under-${p.player.id}`,
      type: "DATA",
      source: "xG Model",
      title: `xG Underperformance: ${p.player.web_name}`,
      preview: `${p.goals} goals from ${p.xG.toFixed(1)} xG — underperforming by ${p.diff.toFixed(1)} goals. Buy signal.`,
      detail: `${p.player.web_name} (${team}) has scored only ${p.goals} goals from ${p.xG.toFixed(1)} xG this season, suggesting he's been unlucky with finishing. At £${(p.player.now_cost / 10).toFixed(1)}m with ${p.player.selected_by_percent}% ownership, positive regression could make this a smart buy. The underlying shot quality remains strong. Form: ${p.player.form}, PPG: ${p.player.points_per_game}.`,
      time: "Analysis",
      tags: ["xG Analysis", team],
      relevance: "High (Buy Signal)",
      priority: 75,
      key_stat: { label: "Goals Below xG", value: `-${p.diff.toFixed(1)}`, pct: Math.min((1 - p.ratio) * 100, 90), direction: "down" },
      related_players: [{ name: `${p.player.web_name} (${team})`, team, action: "Buy Signal" }],
    });
  }

  const formSurgers = [...qualifiedPlayers]
    .filter(p => parseFloat(p.form) > 6 && p.total_points > 50)
    .sort((a, b) => parseFloat(b.form) - parseFloat(a.form))
    .slice(0, 4);

  for (const p of formSurgers) {
    const team = teamMap[p.team] || "???";
    const pos = posMap[p.element_type] || "???";
    items.push({
      id: `form-${p.id}`,
      type: "REPORT",
      source: "Form Tracker",
      title: `Hot Form: ${p.web_name} (${team})`,
      preview: `Form ${p.form} over last 4 GWs. ${p.points_per_game} PPG, ${p.total_points} total points. ${pos} priced at £${(p.now_cost / 10).toFixed(1)}m.`,
      detail: `${p.web_name} is in exceptional form with a rating of ${p.form} over the last 4 gameweeks. Playing as ${pos} for ${team}, he's averaged ${p.points_per_game} points per game with ${p.total_points} total this season. ICT Index: ${p.ict_index}. Currently owned by ${p.selected_by_percent}% of managers at £${(p.now_cost / 10).toFixed(1)}m. xGI: ${p.expected_goal_involvements}. Transfer trend: +${formatNumber(p.transfers_in_event)} in / -${formatNumber(p.transfers_out_event)} out this GW.`,
      time: "Current",
      tags: ["Form", team, pos],
      relevance: parseFloat(p.selected_by_percent) < 10 ? "High (Differential)" : "Medium",
      priority: 70,
      key_stat: { label: "Form Rating (4 GW)", value: p.form, pct: Math.min(parseFloat(p.form) * 12, 95), direction: "up" },
      related_players: [{ name: `${p.web_name} (${team})`, team, action: parseFloat(p.selected_by_percent) < 10 ? "Differential" : "Own" }],
    });
  }

  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const injuryNews = data.elements
    .filter(p => p.news && p.news.length > 0 && (p.status === "i" || p.status === "d") && !p.news.toLowerCase().includes("loan"))
    .filter(p => p.news_added && new Date(p.news_added) >= sevenDaysAgo)
    .filter(p => parseFloat(p.selected_by_percent) > 3)
    .sort((a, b) => parseFloat(b.selected_by_percent) - parseFloat(a.selected_by_percent))
    .slice(0, 6);

  for (const p of injuryNews) {
    const team = teamMap[p.team] || "???";
    const chance = p.chance_of_playing_next_round;
    const chanceStr = chance !== null && chance !== undefined ? `${chance}% chance of playing.` : "Return date unknown.";
    items.push({
      id: `news-injury-${p.id}`,
      type: "NEWS",
      source: "Injury Room",
      title: `${p.web_name} — ${p.status === "i" ? "Ruled Out" : "Fitness Doubt"}`,
      preview: `${p.news}. ${chanceStr}`,
      detail: `${p.web_name} (${team}) — ${p.news}. ${chanceStr} Currently owned by ${p.selected_by_percent}% of managers at £${(p.now_cost / 10).toFixed(1)}m. This GW transfers: +${formatNumber(p.transfers_in_event)} in / -${formatNumber(p.transfers_out_event)} out. Impact: ${parseFloat(p.selected_by_percent) > 15 ? "High — widely owned, expect price drops" : "Moderate"}.`,
      time: p.news_added ? formatTimeAgo(new Date(p.news_added), now) : "Recent",
      tags: ["Injury", team],
      relevance: p.status === "i" ? "Critical" : "High",
      priority: p.status === "i" ? 85 : 72,
      related_players: [{ name: `${p.web_name} (${team})`, team, action: p.status === "i" ? "Sell" : "Monitor" }],
    });
  }

  const bigTransfersIn = [...data.elements]
    .filter(p => p.transfers_in_event > 100000)
    .sort((a, b) => b.transfers_in_event - a.transfers_in_event)
    .slice(0, 3);

  if (bigTransfersIn.length > 0) {
    const list = bigTransfersIn.map(p => `${p.web_name} (${teamMap[p.team]}) +${formatNumber(p.transfers_in_event)}`).join(", ");
    items.push({
      id: "transfer-bandwagon",
      type: "ALERT",
      source: "Transfer Hub",
      title: "Bandwagon Alert: Massive Transfer Activity",
      preview: `${list}. Price rises likely.`,
      detail: `Major transfer activity detected this gameweek. The most transferred-in players are: ${bigTransfersIn.map(p => `${p.web_name} (${teamMap[p.team]}, £${(p.now_cost / 10).toFixed(1)}m) — +${formatNumber(p.transfers_in_event)} transfers in, ${p.selected_by_percent}% ownership, Form: ${p.form}`).join(". ")}. Early movers may benefit from price rises but beware of press conference info before the deadline.`,
      time: "Live",
      tags: ["Transfers", "Price"],
      relevance: "High (Price Impact)",
      priority: 68,
    });
  }

  const priceRisers = data.elements
    .filter(p => p.cost_change_event > 0)
    .sort((a, b) => b.cost_change_event - a.cost_change_event)
    .slice(0, 5);

  if (priceRisers.length > 0) {
    items.push({
      id: "price-movers",
      type: "DATA",
      source: "Price Watch",
      title: "Price Movement Report",
      preview: `${priceRisers.length} risers this GW. ${priceRisers.map(p => `${p.web_name} +£${(p.cost_change_event / 10).toFixed(1)}m`).join(", ")}.`,
      detail: `Price rises this gameweek: ${priceRisers.map(p => `${p.web_name} (${teamMap[p.team]}) rose £${(p.cost_change_event / 10).toFixed(1)}m to £${(p.now_cost / 10).toFixed(1)}m (${p.selected_by_percent}% owned, Form: ${p.form})`).join(". ")}. Season total price changes can significantly impact team value and selling flexibility.`,
      time: "This GW",
      tags: ["Price", "Value"],
      relevance: "Medium",
      priority: 55,
    });
  }

  const ownershipShifts = [...data.elements]
    .filter(p => p.minutes > 200 && parseFloat(p.selected_by_percent) > 5)
    .map(p => ({
      player: p,
      netTransfers: p.transfers_in_event - p.transfers_out_event,
      ownership: parseFloat(p.selected_by_percent),
    }))
    .filter(p => Math.abs(p.netTransfers) > 50000)
    .sort((a, b) => Math.abs(b.netTransfers) - Math.abs(a.netTransfers))
    .slice(0, 3);

  for (const p of ownershipShifts) {
    const team = teamMap[p.player.team] || "???";
    const direction = p.netTransfers > 0 ? "rising" : "falling";
    items.push({
      id: `ownership-${p.player.id}`,
      type: "NOTES",
      source: "Ownership Tracker",
      title: `Ownership ${direction === "rising" ? "Surge" : "Collapse"}: ${p.player.web_name}`,
      preview: `Net ${direction === "rising" ? "+" : ""}${formatNumber(p.netTransfers)} transfers. ${p.ownership.toFixed(1)}% owned.`,
      detail: `${p.player.web_name} (${team}) is seeing ${direction} ownership with a net ${formatNumber(Math.abs(p.netTransfers))} ${direction === "rising" ? "gained" : "lost"} this GW. Current ownership: ${p.ownership.toFixed(1)}%. Price: £${(p.player.now_cost / 10).toFixed(1)}m. Form: ${p.player.form}. ${direction === "rising" ? "Consider bringing in before further price rises." : "Mass exodus may indicate inside knowledge of injury or rotation. Monitor press conferences."}`,
      time: "Live",
      tags: ["Ownership", team],
      relevance: direction === "falling" ? "High (Sell Signal)" : "Medium",
      priority: 60,
      key_stat: {
        label: "Net Transfer Movement",
        value: `${p.netTransfers > 0 ? "+" : ""}${formatNumber(p.netTransfers)}`,
        pct: Math.min(Math.abs(p.netTransfers) / 5000, 95),
        direction: p.netTransfers > 0 ? "up" : "down",
      },
    });
  }

  try {
    const fixturesRes = await fetchWithTimeout(`${FPL_BASE}/fixtures/`);
    if (fixturesRes.ok) {
      const allFixtures: Array<{ id: number; event: number | null; team_h: number; team_a: number; finished: boolean; team_h_difficulty: number; team_a_difficulty: number }> = await fixturesRes.json();
      const nextGW = data.events.find(e => e.is_next);
      if (nextGW) {
        const easyFixtures = allFixtures
          .filter(f => f.event === nextGW.id && !f.finished)
          .filter(f => f.team_h_difficulty <= 2 || f.team_a_difficulty <= 2);

        if (easyFixtures.length > 0) {
          const easyTeams = easyFixtures.flatMap(f => {
            const teams: string[] = [];
            if (f.team_h_difficulty <= 2) teams.push(`${teamMap[f.team_h]} (H vs ${teamMap[f.team_a]}, FDR ${f.team_h_difficulty})`);
            if (f.team_a_difficulty <= 2) teams.push(`${teamMap[f.team_a]} (A vs ${teamMap[f.team_h]}, FDR ${f.team_a_difficulty})`);
            return teams;
          });

          items.push({
            id: "fixture-easy",
            type: "REPORT",
            source: "Fixture Lab",
            title: `GW${nextGW.id} Easy Fixtures`,
            preview: `${easyTeams.length} teams with FDR ≤ 2: ${easyTeams.slice(0, 4).join(", ")}${easyTeams.length > 4 ? ` +${easyTeams.length - 4} more` : ""}.`,
            detail: `Teams with favorable fixtures (FDR ≤ 2) in GW${nextGW.id}: ${easyTeams.join(". ")}. Target attacking assets from these teams for captain and transfer picks.`,
            time: `GW${nextGW.id}`,
            tags: ["Fixtures", "Captain"],
            relevance: "High (Captain Pick)",
            priority: 65,
          });
        }
      }
    }
  } catch (e) {}

  const differentials = qualifiedPlayers
    .filter(p => parseFloat(p.selected_by_percent) < 8 && parseFloat(p.form) > 5 && p.total_points > 60)
    .sort((a, b) => parseFloat(b.form) - parseFloat(a.form))
    .slice(0, 3);

  if (differentials.length > 0) {
    items.push({
      id: "differentials",
      type: "NOTES",
      source: "Scout AI",
      title: "Differential Picks: Under-Owned Gems",
      preview: differentials.map(p => `${p.web_name} (${teamMap[p.team]}, ${p.selected_by_percent}%)`).join(", "),
      detail: `High-performing players under 8% ownership who could give you an edge: ${differentials.map(p => `${p.web_name} (${teamMap[p.team]}, ${posMap[p.element_type]}) — Form: ${p.form}, PPG: ${p.points_per_game}, £${(p.now_cost / 10).toFixed(1)}m, only ${p.selected_by_percent}% owned`).join(". ")}. These differential picks offer high upside for competitive mini-leagues.`,
      time: "Analysis",
      tags: ["Differentials", "Strategy"],
      relevance: "High (Mini-League Edge)",
      priority: 62,
      related_players: differentials.map(p => ({ name: `${p.web_name} (${teamMap[p.team]})`, team: teamMap[p.team], action: "Differential" })),
    });
  }

  items.sort((a, b) => b.priority - a.priority);

  researchCache = { data: items, timestamp: Date.now() };
  return items;
}

export interface SquadImpactPlayer {
  id: number;
  player: string;
  team: string;
  position: string;
  status: "Warning" | "Good" | "Neutral";
  note: string;
  metric: string;
  detail: string;
}

export interface RivalWatchItem {
  player: string;
  team: string;
  rival_context: string;
  note: string;
  impact: string;
}

export interface SquadImpactData {
  squad: SquadImpactPlayer[];
  rivals: RivalWatchItem[];
}

export async function fetchSquadImpact(teamId: number): Promise<SquadImpactData> {
  const bootstrapRaw = await getBootstrapData();
  if (!bootstrapRaw) throw new Error("FPL API unavailable");
  const bootstrap: FPLBootstrapResponse = bootstrapRaw;

  const teamMap: Record<number, string> = {};
  for (const t of bootstrap.teams) teamMap[t.id] = t.short_name;
  const posMap: Record<number, string> = {};
  for (const et of bootstrap.element_types) posMap[et.id] = et.singular_name_short;

  const currentGW = bootstrap.events.find(e => e.is_current);
  if (!currentGW) return { squad: [], rivals: [] };

  const picksRes = await fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/event/${currentGW.id}/picks/`);
  if (!picksRes.ok) return { squad: [], rivals: [] };
  const picksData = await picksRes.json();

  const picks: { element: number; multiplier: number; is_captain: boolean }[] = picksData.picks || [];
  const starterIds = picks.filter(p => p.multiplier > 0).map(p => p.element);

  const elementMap: Record<number, FPLBootstrapPlayer> = {};
  for (const el of bootstrap.elements) elementMap[el.id] = el;

  const squad: SquadImpactPlayer[] = [];

  for (const pid of starterIds) {
    const p = elementMap[pid];
    if (!p) continue;

    const xG = parseFloat(p.expected_goals);
    const xA = parseFloat(p.expected_assists);
    const xGI = parseFloat(p.expected_goal_involvements);
    const goals = p.goals_scored;
    const form = parseFloat(p.form);
    const team = teamMap[p.team] || "???";
    const pos = posMap[p.element_type] || "???";
    const chance = p.chance_of_playing_next_round;

    let status: "Warning" | "Good" | "Neutral" = "Neutral";
    let note = "";
    let metric = "";
    let detail = "";

    if (p.status === "i" || (chance !== null && chance !== undefined && chance <= 25)) {
      status = "Warning";
      note = p.news || "Injured";
      metric = chance !== null && chance !== undefined ? `${chance}%` : "Out";
      detail = `${p.web_name} is ${p.status === "i" ? "injured" : "doubtful"}. ${p.news}. Consider a replacement.`;
    } else if (chance !== null && chance !== undefined && chance <= 75) {
      status = "Warning";
      note = `Rotation Risk (${chance}%)`;
      metric = `${chance}%`;
      detail = `${p.web_name} has a ${chance}% chance of playing. ${p.news || "Monitor press conferences."}`;
    } else if (form >= 6) {
      status = "Good";
      note = `Hot form — ${p.points_per_game} PPG`;
      metric = `${form.toFixed(1)} form`;
      detail = `${p.web_name} is in excellent form at ${form.toFixed(1)}. Averaging ${p.points_per_game} PPG with ${p.total_points} total points.`;
    } else if (goals > xG + 2) {
      status = "Warning";
      note = `Overperforming xG by ${(goals - xG).toFixed(1)}`;
      metric = `+${(goals - xG).toFixed(1)} xG`;
      detail = `${p.web_name} has ${goals} goals from ${xG.toFixed(1)} xG — regression risk. Consider selling if alternatives available.`;
    } else if (xG > goals + 2) {
      status = "Good";
      note = `Underperforming xG — due a haul`;
      metric = `-${(xG - goals).toFixed(1)} xG`;
      detail = `${p.web_name} has only ${goals} goals from ${xG.toFixed(1)} xG — positive regression expected. Hold.`;
    } else if (form < 3 && p.minutes > 400) {
      status = "Warning";
      note = `Poor form — consider replacement`;
      metric = `${form.toFixed(1)} form`;
      detail = `${p.web_name} has been underwhelming with form of ${form.toFixed(1)}. At £${(p.now_cost / 10).toFixed(1)}m, funds may be better spent elsewhere.`;
    } else {
      note = `${pos} • £${(p.now_cost / 10).toFixed(1)}m`;
      metric = `${xGI.toFixed(1)} xGI`;
      detail = `${p.web_name} (${team}) — ${pos}. Form: ${form.toFixed(1)}, PPG: ${p.points_per_game}, xGI: ${xGI.toFixed(2)}.`;
    }

    squad.push({ id: p.id, player: p.web_name, team, position: pos, status, note, metric, detail });
  }

  squad.sort((a, b) => {
    const order = { Warning: 0, Good: 1, Neutral: 2 };
    return order[a.status] - order[b.status];
  });

  const ownedIds = new Set(starterIds);
  const popularNotOwned = bootstrap.elements
    .filter(p => !ownedIds.has(p.id) && parseFloat(p.selected_by_percent) > 20 && parseFloat(p.form) > 4 && p.minutes > 200)
    .sort((a, b) => parseFloat(b.form) - parseFloat(a.form))
    .slice(0, 5);

  const rivals: RivalWatchItem[] = popularNotOwned.map(p => ({
    player: p.web_name,
    team: teamMap[p.team] || "???",
    rival_context: `${p.selected_by_percent}% owned`,
    note: `Form: ${p.form}, ${p.points_per_game} PPG. You don't own this player.`,
    impact: parseFloat(p.form) > 6 ? "High" : "Medium",
  }));

  return { squad: squad.slice(0, 8), rivals };
}

interface FPLEntryResponse {
  id: number;
  name: string;
  player_first_name: string;
  player_last_name: string;
  summary_overall_points: number;
  summary_overall_rank: number;
  summary_event_points: number;
  summary_event_rank: number;
  current_event: number;
  last_deadline_bank: number;
  last_deadline_value: number;
  last_deadline_total_transfers: number;
  leagues: {
    classic: Array<{ id: number; name: string; entry_rank: number; entry_last_rank: number }>;
  };
}

interface FPLPick {
  element: number;
  position: number;
  multiplier: number;
  is_captain: boolean;
  is_vice_captain: boolean;
  element_type: number;
}

interface FPLPicksResponse {
  active_chip: string | null;
  picks: FPLPick[];
  entry_history: {
    event: number;
    points: number;
    total_points: number;
    rank: number;
    overall_rank: number;
    percentile_rank: number;
    bank: number;
    value: number;
    event_transfers: number;
    event_transfers_cost: number;
    points_on_bench: number;
  };
}

export interface TeamData {
  entry: {
    id: number;
    name: string;
    player_name: string;
    overall_points: number;
    overall_rank: number;
    gw_points: number;
    gw_rank: number;
    current_event: number;
    bank: number;
    team_value: number;
    total_transfers: number;
  };
  picks: Array<{
    element: number;
    position: number;
    multiplier: number;
    is_captain: boolean;
    is_vice_captain: boolean;
    name: string;
    full_name: string;
    team_short: string;
    element_type: string;
    price: number;
    total_points: number;
    event_points: number;
    form: number;
    ownership_pct: number;
    price_change: number;
  }>;
  auto_subs: number[];
  leagues: Array<{ id: number; name: string; rank: number }>;
  gw_history: {
    points: number;
    total_points: number;
    rank: number;
    overall_rank: number;
    percentile_rank: number;
    bank: number;
    value: number;
    event_transfers: number;
    event_transfers_cost: number;
    points_on_bench: number;
  } | null;
}

const teamCache = new Map<string, { data: TeamData; timestamp: number }>();

export async function fetchFPLTeam(teamId: number): Promise<TeamData> {
  const cacheKey = `team-${teamId}`;
  const cached = teamCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
    return cached.data;
  }

  const entryRes = await fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/`);
  if (!entryRes.ok) throw new Error(`FPL team not found: ${entryRes.status}`);
  const entry: FPLEntryResponse = await entryRes.json();

  const currentGW = entry.current_event;

  const [picksRes, playersData, liveRes, fixturesRes] = await Promise.all([
    fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/event/${currentGW}/picks/`).then(r => r.ok ? r.json() as Promise<FPLPicksResponse> : null),
    fetchFPLPlayers(),
    fetchWithTimeout(`${FPL_BASE}/event/${currentGW}/live/`).then(r => r.ok ? r.json() : null),
    fetchWithTimeout(`${FPL_BASE}/fixtures/?event=${currentGW}`).then(r => r.ok ? r.json() : []),
  ]);

  const liveElements = new Map<number, any>();
  if (liveRes?.elements) {
    for (const el of liveRes.elements) {
      liveElements.set(el.id, el.stats);
    }
  }

  const teamFixtureStarted = new Map<number, boolean>();
  const teamFixtureFinished = new Map<number, boolean>();
  if (Array.isArray(fixturesRes)) {
    for (const fix of fixturesRes) {
      if (fix.started) {
        teamFixtureStarted.set(fix.team_h, true);
        teamFixtureStarted.set(fix.team_a, true);
      }
      if (fix.finished_provisional || fix.finished) {
        teamFixtureFinished.set(fix.team_h, true);
        teamFixtureFinished.set(fix.team_a, true);
      }
    }
  }

  const playerMap = new Map<number, (typeof playersData.players)[0]>();
  for (const p of playersData.players) {
    playerMap.set(p.id, p);
  }

  const picks = (picksRes?.picks || []).map(pick => {
    const player = playerMap.get(pick.element);
    const liveStats = liveElements.get(pick.element);
    const teamId_num: number = player?.team_id || 0;
    const hasFixtureStarted = teamFixtureStarted.get(teamId_num) || false;
    const fixtureFinished = teamFixtureFinished.get(teamId_num) || false;
    const minutes = liveStats?.minutes || 0;
    const hasPlayed = minutes > 0 || hasFixtureStarted;
    return {
      element: pick.element,
      position: pick.position,
      multiplier: pick.multiplier,
      is_captain: pick.is_captain,
      is_vice_captain: pick.is_vice_captain,
      name: player?.name || "Unknown",
      full_name: player?.full_name || "Unknown Player",
      team_short: player?.team_short || "???",
      element_type: player?.position || "???",
      price: player?.price || 0,
      total_points: player?.total_points || 0,
      event_points: liveStats?.total_points ?? player?.event_points ?? 0,
      form: player?.form || 0,
      ownership_pct: player?.ownership_pct || 0,
      price_change: player?.price_change || 0,
      minutes: minutes,
      has_played: hasPlayed,
      fixture_finished: fixtureFinished,
      bonus: liveStats?.bonus || 0,
      bps: liveStats?.bps || 0,
    };
  });

  const leagues = (entry.leagues?.classic || [])
    .filter(l => l.id > 300)
    .slice(0, 10)
    .map(l => ({ id: l.id, name: l.name, rank: l.entry_rank }));

  const posNameToNum: Record<string, number> = { GKP: 1, DEF: 2, MID: 3, FWD: 4 };
  const isBBChip = picksRes?.active_chip === "bboost";
  const autoSubSet = isBBChip ? new Set<number>() : computeAutoSubsForPicks(
    picks.map(p => ({
      element: p.element,
      position: p.position,
      multiplier: p.multiplier,
      element_type: posNameToNum[p.element_type] || 0,
      minutes: p.minutes,
      fixture_finished: p.fixture_finished,
    }))
  );

  const result: TeamData = {
    entry: {
      id: entry.id,
      name: entry.name,
      player_name: `${entry.player_first_name} ${entry.player_last_name}`,
      overall_points: entry.summary_overall_points,
      overall_rank: entry.summary_overall_rank,
      gw_points: entry.summary_event_points,
      gw_rank: entry.summary_event_rank,
      current_event: currentGW,
      bank: entry.last_deadline_bank / 10,
      team_value: entry.last_deadline_value / 10,
      total_transfers: entry.last_deadline_total_transfers,
    },
    picks,
    auto_subs: Array.from(autoSubSet),
    leagues,
    gw_history: picksRes?.entry_history ? {
      points: picksRes.entry_history.points,
      total_points: picksRes.entry_history.total_points,
      rank: picksRes.entry_history.rank,
      overall_rank: picksRes.entry_history.overall_rank,
      percentile_rank: picksRes.entry_history.percentile_rank,
      bank: picksRes.entry_history.bank / 10,
      value: picksRes.entry_history.value / 10,
      event_transfers: picksRes.entry_history.event_transfers,
      event_transfers_cost: picksRes.entry_history.event_transfers_cost,
      points_on_bench: picksRes.entry_history.points_on_bench,
    } : null,
  };

  if (teamCache.size >= 200) {
    const oldest = teamCache.keys().next().value;
    if (oldest !== undefined) teamCache.delete(oldest);
  }
  teamCache.set(cacheKey, { data: result, timestamp: Date.now() });
  return result;
}

export async function fetchFPLManagerProfile(teamId: number) {
  const [teamData, historyRes, transfersRes] = await Promise.all([
    fetchFPLTeam(teamId),
    fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/history/`).then(r => r.ok ? r.json() : null),
    fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/transfers/`).then(r => r.ok ? r.json() : []),
  ]);

  const seasonHistory = (historyRes?.current || []).map((gw: any) => ({
    event: gw.event,
    points: gw.points,
    total_points: gw.total_points,
    rank: gw.rank,
    overall_rank: gw.overall_rank,
    bank: gw.bank / 10,
    value: gw.value / 10,
    event_transfers: gw.event_transfers,
    event_transfers_cost: gw.event_transfers_cost,
    points_on_bench: gw.points_on_bench,
  }));

  const pastSeasons = (historyRes?.past || []).map((s: any) => ({
    season_name: s.season_name,
    total_points: s.total_points,
    rank: s.rank,
  }));

  const playersData = await fetchFPLPlayers();
  const playerMap = new Map<number, any>();
  for (const p of playersData.players) playerMap.set(p.id, p);

  const recentTransfers = (Array.isArray(transfersRes) ? transfersRes : [])
    .slice(0, 20)
    .map((t: any) => ({
      event: t.event,
      time: t.time,
      element_in: t.element_in,
      element_in_name: playerMap.get(t.element_in)?.name || "Unknown",
      element_in_cost: (t.element_in_cost || 0) / 10,
      element_out: t.element_out,
      element_out_name: playerMap.get(t.element_out)?.name || "Unknown",
      element_out_cost: (t.element_out_cost || 0) / 10,
    }));

  const totalTransferCost = seasonHistory.reduce((sum: number, gw: any) => sum + (gw.event_transfers_cost || 0), 0);
  const totalBenchPoints = seasonHistory.reduce((sum: number, gw: any) => sum + (gw.points_on_bench || 0), 0);
  const gwPoints = seasonHistory.map((gw: any) => gw.points);
  const avgGWPoints = gwPoints.length > 0 ? gwPoints.reduce((a: number, b: number) => a + b, 0) / gwPoints.length : 0;
  const bestGW = gwPoints.length > 0 ? Math.max(...gwPoints) : 0;
  const worstGW = gwPoints.length > 0 ? Math.min(...gwPoints) : 0;
  const stdDev = gwPoints.length > 0 ? Math.sqrt(gwPoints.reduce((sum: number, p: number) => sum + (p - avgGWPoints) ** 2, 0) / gwPoints.length) : 0;

  const chips = (historyRes?.chips || []).map((c: any) => ({
    event: c.event,
    name: c.name,
    time: c.time,
  }));

  return {
    ...teamData,
    season_history: seasonHistory,
    past_seasons: pastSeasons,
    recent_transfers: recentTransfers,
    chips_used: chips,
    analytics: {
      avg_gw_points: Math.round(avgGWPoints * 10) / 10,
      best_gw: bestGW,
      worst_gw: worstGW,
      consistency: Math.round(stdDev * 10) / 10,
      total_transfer_cost: totalTransferCost,
      total_bench_points: totalBenchPoints,
      total_transfers: teamData.entry.total_transfers,
    },
  };
}

function formatTimeAgo(date: Date, now: Date): string {
  const diff = now.getTime() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function formatNumber(n: number): string {
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
  if (n >= 1000) return (n / 1000).toFixed(0) + "k";
  return n.toString();
}

export async function fetchTeamSeasonPoints(teamName: string): Promise<{ gameweek: number; points: number; cumulativePoints: number; opponent: string; result: string; matchday: string }[]> {
  const bootstrap = await getBootstrapData();
  if (!bootstrap) throw new Error("FPL API unavailable");

  const teamNameLower = teamName.toLowerCase();
  const team = bootstrap.teams.find(
    (t: FPLBootstrapTeam) =>
      t.name.toLowerCase() === teamNameLower ||
      t.short_name.toLowerCase() === teamNameLower ||
      t.name.toLowerCase().includes(teamNameLower) ||
      teamNameLower.includes(t.name.toLowerCase()) ||
      teamNameLower.includes(t.short_name.toLowerCase())
  );
  if (!team) throw new Error(`Team "${teamName}" not found`);

  const teamIdMap: Record<number, string> = {};
  for (const t of bootstrap.teams) teamIdMap[t.id] = t.short_name;

  const fixturesRes = await fetchWithTimeout(`${FPL_BASE}/fixtures/`);
  if (!fixturesRes.ok) throw new Error("Could not fetch fixtures");
  const allFixtures = await fixturesRes.json();

  const teamFixtures = allFixtures
    .filter((f: any) => f.finished && f.team_h_score !== null && (f.team_h === team.id || f.team_a === team.id))
    .sort((a: any, b: any) => a.event - b.event || new Date(a.kickoff_time || 0).getTime() - new Date(b.kickoff_time || 0).getTime());

  let cumulative = 0;
  const result: { gameweek: number; points: number; cumulativePoints: number; opponent: string; result: string; matchday: string }[] = [];

  for (const f of teamFixtures) {
    const isHome = f.team_h === team.id;
    const goalsFor = isHome ? f.team_h_score : f.team_a_score;
    const goalsAgainst = isHome ? f.team_a_score : f.team_h_score;
    const opponentId = isHome ? f.team_a : f.team_h;
    const venue = isHome ? "H" : "A";

    let pts = 0;
    let resultStr: string;
    if (goalsFor > goalsAgainst) { pts = 3; resultStr = "W"; }
    else if (goalsFor === goalsAgainst) { pts = 1; resultStr = "D"; }
    else { pts = 0; resultStr = "L"; }

    cumulative += pts;
    result.push({
      gameweek: f.event,
      points: pts,
      cumulativePoints: cumulative,
      opponent: `${teamIdMap[opponentId] || "?"} (${venue})`,
      result: `${resultStr} ${goalsFor}-${goalsAgainst}`,
      matchday: f.kickoff_time || "",
    });
  }

  return result;
}

export async function fetchPLStandings(): Promise<{ standings: Array<{ pos: number; name: string; short: string; played: number; won: number; drawn: number; lost: number; gf: number; ga: number; gd: number; pts: number }>; gameweek: number }> {
  const bootstrap = await getBootstrapData();
  const teamMap: Record<number, string> = {};
  const teamFullMap: Record<number, string> = {};
  for (const t of bootstrap.teams) {
    teamMap[t.id] = t.short_name;
    teamFullMap[t.id] = t.name;
  }
  const gwId = bootstrap.events?.find((e: any) => e.is_current)?.id || 1;

  const fixturesRes = await fetchWithTimeout(`${FPL_BASE}/fixtures/`);
  if (!fixturesRes.ok) throw new Error("Could not fetch fixtures");
  const allFixtures = await fixturesRes.json();
  const finished = allFixtures.filter((f: any) => f.finished && f.team_h_score !== null);

  const table: Record<number, { played: number; won: number; drawn: number; lost: number; gf: number; ga: number; pts: number }> = {};
  for (const t of bootstrap.teams) table[t.id] = { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 };

  for (const f of finished) {
    const h = f.team_h, a = f.team_a, hg = f.team_h_score, ag = f.team_a_score;
    if (!table[h] || !table[a]) continue;
    table[h].played++; table[a].played++;
    table[h].gf += hg; table[h].ga += ag; table[a].gf += ag; table[a].ga += hg;
    if (hg > ag) { table[h].won++; table[h].pts += 3; table[a].lost++; }
    else if (hg < ag) { table[a].won++; table[a].pts += 3; table[h].lost++; }
    else { table[h].drawn++; table[a].drawn++; table[h].pts++; table[a].pts++; }
  }

  const standings = Object.entries(table)
    .map(([id, s]) => ({ name: teamFullMap[Number(id)] || "?", short: teamMap[Number(id)] || "?", ...s, gd: s.gf - s.ga }))
    .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf)
    .map((t, i) => ({ pos: i + 1, ...t }));

  return { standings, gameweek: gwId };
}

export async function generateScoutPrompts(teamId?: number): Promise<string[]> {
  const { players, currentGW } = await fetchFPLPlayers();
  const activePlayers = players.filter(p => p.minutes > 0);

  const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = <T>(arr: T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  const topForm = activePlayers.filter(p => p.form > 4).sort((a, b) => b.form - a.form);
  const risingStars = activePlayers.filter(p => p.ownership_pct < 10 && p.form > 3).sort((a, b) => b.form - a.form);
  const premiumMids = activePlayers.filter(p => p.position === "MID" && p.price >= 9).sort((a, b) => b.total_points - a.total_points);
  const premiumFwds = activePlayers.filter(p => p.position === "FWD" && p.price >= 8).sort((a, b) => b.total_points - a.total_points);
  const budgetGems = activePlayers.filter(p => p.price <= 5.5 && p.ppg > 3).sort((a, b) => b.ppg - a.ppg);
  const xGOverperformers = activePlayers.filter(p => p.goals > 0 && p.xG > 0 && p.goals > p.xG * 1.4).sort((a, b) => (b.goals - b.xG) - (a.goals - a.xG));
  const xGUnderperformers = activePlayers.filter(p => p.xG > 2 && p.goals < p.xG * 0.7).sort((a, b) => (b.xG - b.goals) - (a.xG - a.goals));
  const transferredIn = activePlayers.filter(p => p.transfers_in > 0).sort((a, b) => b.transfers_in - a.transfers_in);
  const transferredOut = activePlayers.filter(p => p.transfers_out > 0).sort((a, b) => b.transfers_out - a.transfers_out);
  const highOwnership = activePlayers.filter(p => p.ownership_pct > 30).sort((a, b) => b.ownership_pct - a.ownership_pct);
  const captainCandidates = activePlayers.filter(p => p.form > 5 && p.price >= 7).sort((a, b) => b.form - a.form);
  const formDroppers = activePlayers.filter(p => p.ownership_pct > 15 && p.form < 2 && p.total_points > 40).sort((a, b) => a.form - b.form);

  const comparisonPrompts: string[] = [];
  if (premiumMids.length >= 2) {
    const [a, b] = shuffle(premiumMids.slice(0, 6));
    comparisonPrompts.push(`Compare ${a.name} vs ${b.name} — who's the better pick for the next 3 GWs?`);
  }
  if (premiumFwds.length >= 2) {
    const [a, b] = shuffle(premiumFwds.slice(0, 5));
    comparisonPrompts.push(`${a.name} or ${b.name}? Break down their form, fixtures, and value`);
  }
  if (topForm.length >= 2) {
    const [a, b] = shuffle(topForm.slice(0, 8));
    comparisonPrompts.push(`Head to head: ${a.name} (${a.form} form) vs ${b.name} (${b.form} form) — who do I start?`);
  }

  const differentialPrompts: string[] = [];
  if (risingStars.length > 0) {
    const p = pick(risingStars.slice(0, 5));
    differentialPrompts.push(`${p.name} is on ${p.form} form at only ${p.ownership_pct}% ownership — is this a genuine differential?`);
  }
  differentialPrompts.push(`Best differentials under 5% ownership to target for GW ${currentGW + 1}?`);
  if (budgetGems.length > 0) {
    const p = pick(budgetGems.slice(0, 5));
    differentialPrompts.push(`${p.name} at £${p.price.toFixed(1)}m is averaging ${p.ppg} PPG — hidden value or trap?`);
  }

  const deepAnalysisPrompts: string[] = [];
  if (xGOverperformers.length > 0) {
    const p = pick(xGOverperformers.slice(0, 4));
    deepAnalysisPrompts.push(`${p.name} has ${p.goals} goals from ${p.xG.toFixed(1)} xG — is this overperformance sustainable or due for regression?`);
  }
  if (xGUnderperformers.length > 0) {
    const p = pick(xGUnderperformers.slice(0, 4));
    deepAnalysisPrompts.push(`${p.name} has only ${p.goals} goals despite ${p.xG.toFixed(1)} xG — buy-low candidate or underlying issue?`);
  }
  if (formDroppers.length > 0) {
    const p = pick(formDroppers.slice(0, 4));
    deepAnalysisPrompts.push(`${p.name} (${p.ownership_pct}% owned) has dropped to ${p.form} form — hold, sell, or bench?`);
  }
  deepAnalysisPrompts.push(`Which premium assets are showing signs of xG regression this season?`);
  deepAnalysisPrompts.push(`Run a points-per-million analysis — who's the most efficient asset at each price bracket right now?`);
  if (transferredIn.length > 0) {
    const p = transferredIn[0];
    deepAnalysisPrompts.push(`${p.name} is the most transferred-in player this GW (${formatNumber(p.transfers_in)}) — bandwagon or genuine pick?`);
  }

  const strategyPrompts: string[] = [];
  strategyPrompts.push(`Build me a wildcard squad for the next 5 GWs with fixture analysis`);
  if (captainCandidates.length > 0) {
    const top3 = captainCandidates.slice(0, 3).map(p => p.name).join(", ");
    strategyPrompts.push(`Captain pick for GW ${currentGW + 1}: ${top3} — rank them with reasoning`);
  }
  if (highOwnership.length > 0) {
    const p = pick(highOwnership.slice(0, 5));
    strategyPrompts.push(`${p.name} is at ${p.ownership_pct}% ownership — what's the risk of not owning them?`);
  }
  strategyPrompts.push(`What's the optimal chip strategy from here to end of season?`);

  const teamSpecificPrompts: string[] = [];
  if (teamId) {
    teamSpecificPrompts.push(`Analyse my squad — where am I leaking points and what transfers should I prioritise?`);
    teamSpecificPrompts.push(`Rate my team out of 10 and suggest the single most impactful transfer I can make`);
    teamSpecificPrompts.push(`How does my team compare to the top 10k template? Where am I differentiated?`);
    teamSpecificPrompts.push(`Which of my players have the worst upcoming fixtures and need rotating?`);
  }

  const pool = [
    ...shuffle(comparisonPrompts).slice(0, 1),
    ...shuffle(differentialPrompts).slice(0, 1),
    ...shuffle(deepAnalysisPrompts).slice(0, 1),
    ...shuffle(strategyPrompts).slice(0, 1),
    ...(teamSpecificPrompts.length > 0 ? shuffle(teamSpecificPrompts).slice(0, 1) : []),
  ];

  const result = shuffle(pool).slice(0, 4);

  if (result.length < 4) {
    const fallbacks = [
      `Who are the best FPL assets for GW ${currentGW + 1}?`,
      `Which prediction markets have edge right now?`,
      `What are the key fixture swings coming up in the next 5 GWs?`,
      `Identify the most over-owned players who could hurt my rank`,
    ];
    while (result.length < 4) {
      result.push(fallbacks[result.length]);
    }
  }

  return result;
}
