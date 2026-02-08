const FPL_BASE = "https://fantasy.premierleague.com/api";

interface TeamStrength {
  id: number;
  name: string;
  short_name: string;
  strength: number;
  strength_overall_home: number;
  strength_overall_away: number;
  strength_attack_home: number;
  strength_attack_away: number;
  strength_defence_home: number;
  strength_defence_away: number;
}

interface FixtureRaw {
  id: number;
  event: number;
  team_h: number;
  team_a: number;
  team_h_difficulty: number;
  team_a_difficulty: number;
  kickoff_time: string;
  team_h_score: number | null;
  team_a_score: number | null;
  finished: boolean;
  finished_provisional: boolean;
  started: boolean;
}

interface SimFixture {
  id: number;
  gameweek: number;
  home_team: string;
  away_team: string;
  home_short: string;
  away_short: string;
  kickoff_time: string;
  home_win_pct: number;
  draw_pct: number;
  away_win_pct: number;
  predicted_home_goals: number;
  predicted_away_goals: number;
  predicted_score: string;
  confidence: string;
  finished: boolean;
  actual_score: string | null;
  home_defcon: number;
  away_defcon: number;
  home_cs_pct: number;
  away_cs_pct: number;
}

interface PlayerProjection {
  id: number;
  name: string;
  team: string;
  team_short: string;
  position: string;
  price: number;
  form: number;
  ownership_pct: number;
  xG: number;
  xA: number;
  xGI: number;
  ppg: number;
  minutes: number;
  starts: number;
  total_points: number;
  projected_pts: number;
  projected_3gw: number;
  floor: number;
  ceiling: number;
  prob_return: number;
  fixture_difficulty: number;
  opponent: string;
  fixtures_3gw: string[];
  availability: number;
  defcon: number;
}

interface DefconRating {
  team_id: number;
  conceded_per_game: number;
  cs_pct: number;
  defcon: number;
}

interface SimulationResult {
  gameweek: number;
  gameweeks: number[];
  fixtures: SimFixture[];
  fixtures_by_gw: Record<number, SimFixture[]>;
  player_projections: PlayerProjection[];
  defcon_ratings: Record<number, DefconRating>;
  gw_avg_projected: number;
  timestamp: string;
}

let simCache: { data: SimulationResult; timestamp: number } | null = null;
const SIM_CACHE_TTL = 5 * 60 * 1000;

function poissonPmf(k: number, lambda: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  let result = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) {
    result *= lambda / i;
  }
  return result;
}

function computeDefcon(
  allFixtures: FixtureRaw[]
): Record<number, DefconRating> {
  const teamStats: Record<number, { conceded: number; games: number; cs: number }> = {};

  for (const f of allFixtures.filter(fx => fx.finished)) {
    if (!teamStats[f.team_h]) teamStats[f.team_h] = { conceded: 0, games: 0, cs: 0 };
    if (!teamStats[f.team_a]) teamStats[f.team_a] = { conceded: 0, games: 0, cs: 0 };

    teamStats[f.team_h].conceded += f.team_a_score || 0;
    teamStats[f.team_h].games++;
    if ((f.team_a_score || 0) === 0) teamStats[f.team_h].cs++;

    teamStats[f.team_a].conceded += f.team_h_score || 0;
    teamStats[f.team_a].games++;
    if ((f.team_h_score || 0) === 0) teamStats[f.team_a].cs++;
  }

  const ratings: Record<number, DefconRating> = {};
  const concededRates = Object.values(teamStats).map(s => s.conceded / Math.max(s.games, 1));
  const minRate = Math.min(...concededRates);
  const maxRate = Math.max(...concededRates);
  const range = maxRate - minRate || 1;

  for (const [teamIdStr, stats] of Object.entries(teamStats)) {
    const teamId = parseInt(teamIdStr);
    const concPerGame = stats.conceded / Math.max(stats.games, 1);
    const csPct = Math.round((stats.cs / Math.max(stats.games, 1)) * 100);
    const normalized = (concPerGame - minRate) / range;
    const defcon = Math.min(5, Math.max(1, Math.round(1 + normalized * 4)));

    ratings[teamId] = {
      team_id: teamId,
      conceded_per_game: Math.round(concPerGame * 100) / 100,
      cs_pct: csPct,
      defcon,
    };
  }

  return ratings;
}

function computeMatchProbabilities(
  homeAttack: number,
  homeDefence: number,
  awayAttack: number,
  awayDefence: number,
  leagueAvgGoals: number = 1.35
): { homeWin: number; draw: number; awayWin: number; homeGoals: number; awayGoals: number; homeCsPct: number; awayCsPct: number } {
  const homeAdv = 1.15;
  const baseline = 1250;
  const homeAttStr = (homeAttack / baseline) * homeAdv;
  const awayAttStr = awayAttack / baseline;
  const awayDefStr = awayDefence / baseline;
  const homeDefStr = homeDefence / baseline;

  const expectedHomeGoals = Math.max(0.3, leagueAvgGoals * homeAttStr / awayDefStr);
  const expectedAwayGoals = Math.max(0.2, leagueAvgGoals * awayAttStr / homeDefStr);

  const cappedHome = Math.min(expectedHomeGoals, 4.0);
  const cappedAway = Math.min(expectedAwayGoals, 3.5);

  let homeWin = 0;
  let draw = 0;
  let awayWin = 0;

  const homeCsProb = poissonPmf(0, cappedAway);
  const awayCsProb = poissonPmf(0, cappedHome);

  const maxGoals = 8;
  for (let h = 0; h <= maxGoals; h++) {
    for (let a = 0; a <= maxGoals; a++) {
      const prob = poissonPmf(h, cappedHome) * poissonPmf(a, cappedAway);
      if (h > a) homeWin += prob;
      else if (h === a) draw += prob;
      else awayWin += prob;
    }
  }

  const total = homeWin + draw + awayWin;
  homeWin = Math.round((homeWin / total) * 100);
  draw = Math.round((draw / total) * 100);
  awayWin = 100 - homeWin - draw;

  return {
    homeWin,
    draw,
    awayWin,
    homeGoals: Math.round(cappedHome * 10) / 10,
    awayGoals: Math.round(cappedAway * 10) / 10,
    homeCsPct: Math.round(homeCsProb * 100),
    awayCsPct: Math.round(awayCsProb * 100),
  };
}

function computePlayerProjection(
  player: any,
  fixtureDifficulty: number,
  opponent: string,
  gamesPlayed: number,
  opponentDefcon: number
): { projected: number; floor: number; ceiling: number; probReturn: number } {
  const form = parseFloat(player.form || "0");
  const ppg = parseFloat(player.points_per_game || "0");
  const xGI = parseFloat(player.expected_goal_involvements || "0");
  const minutes = player.minutes || 0;
  const starts = player.starts || 0;
  const totalPoints = player.total_points || 0;
  const position = player.element_type;
  const chanceNext = player.chance_of_playing_next_round;

  const availability = chanceNext === null ? 100 : chanceNext;
  if (availability === 0) {
    return { projected: 0, floor: 0, ceiling: 0, probReturn: 0 };
  }

  const per90 = minutes > 0 ? (totalPoints / minutes) * 90 : ppg;
  const xGIPer90 = minutes > 0 ? (xGI / minutes) * 90 : 0;
  const startPct = gamesPlayed > 0 ? starts / gamesPlayed : 0;

  const difficultyMultiplier = Math.max(0.65, 1 - (fixtureDifficulty - 2) * 0.1);

  const formWeight = 0.30;
  const per90Weight = 0.35;
  const xGIWeight = 0.25;
  const ppgWeight = 0.10;

  const formAdjusted = form * difficultyMultiplier;
  const per90Adjusted = per90 * difficultyMultiplier;

  const defconCsBoost = Math.max(0, (6 - opponentDefcon) / 5);
  let csBonus = 0;
  if (position === 1) csBonus = 0.6 * defconCsBoost;
  else if (position === 2) csBonus = 0.4 * defconCsBoost;
  else if (position === 3) csBonus = 0.15 * defconCsBoost;

  let xGIPoints = 0;
  if (position === 1) xGIPoints = xGIPer90 * 6;
  else if (position === 2) xGIPoints = xGIPer90 * 7;
  else if (position === 3) xGIPoints = xGIPer90 * 6.5;
  else xGIPoints = xGIPer90 * 5.5;

  let projected = (formWeight * formAdjusted) + (per90Weight * per90Adjusted) + (xGIWeight * xGIPoints * difficultyMultiplier) + (ppgWeight * ppg * difficultyMultiplier) + csBonus;
  const startLikelihood = Math.min(1, startPct * (availability / 100));
  projected = projected * startLikelihood;
  projected = Math.max(projected, startLikelihood > 0.6 ? 1.5 : 0);

  const variance = position <= 2 ? 1.5 : 2.2;
  const floor = Math.max(0, Math.round((projected - variance) * 10) / 10);
  const ceiling = Math.round((projected + variance * 1.5) * 10) / 10;
  projected = Math.round(projected * 10) / 10;

  const probReturn = Math.min(90, Math.round(
    (form > 6 ? 20 : form > 4 ? 12 : form > 2 ? 5 : 0) +
    (xGIPer90 * 25) +
    (startLikelihood * 25) +
    ((6 - fixtureDifficulty) * 4) +
    (ppg > 5 ? 10 : ppg > 3 ? 5 : 0)
  ));

  return { projected, floor, ceiling, probReturn };
}

export async function fetchSimulations(): Promise<SimulationResult> {
  if (simCache && Date.now() - simCache.timestamp < SIM_CACHE_TTL) {
    return simCache.data;
  }

  const [bootstrapRes, fixturesRes] = await Promise.all([
    fetch(`${FPL_BASE}/bootstrap-static/`),
    fetch(`${FPL_BASE}/fixtures/`),
  ]);

  if (!bootstrapRes.ok) throw new Error(`FPL API error: ${bootstrapRes.status}`);
  const bootstrap = await bootstrapRes.json();
  const allFixtures: FixtureRaw[] = fixturesRes.ok ? await fixturesRes.json() : [];

  const teamMap: Record<number, TeamStrength> = {};
  for (const t of bootstrap.teams) {
    teamMap[t.id] = {
      id: t.id,
      name: t.name,
      short_name: t.short_name,
      strength: t.strength,
      strength_overall_home: t.strength_overall_home,
      strength_overall_away: t.strength_overall_away,
      strength_attack_home: t.strength_attack_home,
      strength_attack_away: t.strength_attack_away,
      strength_defence_home: t.strength_defence_home,
      strength_defence_away: t.strength_defence_away,
    };
  }

  const posMap: Record<number, string> = {};
  for (const et of bootstrap.element_types) {
    posMap[et.id] = et.singular_name_short;
  }

  const currentEvent = bootstrap.events.find((e: any) => e.is_current);
  const nextEvent = bootstrap.events.find((e: any) => e.is_next);
  const targetGW = nextEvent?.id || currentEvent?.id || 1;
  const finishedGWs = bootstrap.events.filter((e: any) => e.finished).length;

  const defconRatings = computeDefcon(allFixtures);

  const gwRange = [targetGW, targetGW + 1, targetGW + 2].filter(gw => gw <= 38);
  const fixturesByGw: Record<number, SimFixture[]> = {};

  for (const gw of gwRange) {
    const gwFixtures = allFixtures.filter(f => f.event === gw);
    fixturesByGw[gw] = gwFixtures.map(f => {
      const homeTeam = teamMap[f.team_h];
      const awayTeam = teamMap[f.team_a];

      if (!homeTeam || !awayTeam) {
        return {
          id: f.id,
          gameweek: gw,
          home_team: "Unknown",
          away_team: "Unknown",
          home_short: "???",
          away_short: "???",
          kickoff_time: f.kickoff_time,
          home_win_pct: 33,
          draw_pct: 34,
          away_win_pct: 33,
          predicted_home_goals: 1.2,
          predicted_away_goals: 1.2,
          predicted_score: "1-1",
          confidence: "Low",
          finished: f.finished,
          actual_score: f.finished ? `${f.team_h_score}-${f.team_a_score}` : null,
          home_defcon: 3,
          away_defcon: 3,
          home_cs_pct: 25,
          away_cs_pct: 25,
        };
      }

      const probs = computeMatchProbabilities(
        homeTeam.strength_attack_home,
        homeTeam.strength_defence_home,
        awayTeam.strength_attack_away,
        awayTeam.strength_defence_away
      );

      const maxProb = Math.max(probs.homeWin, probs.draw, probs.awayWin);
      const confidence = maxProb >= 60 ? "High" : maxProb >= 45 ? "Med" : "Low";

      return {
        id: f.id,
        gameweek: gw,
        home_team: homeTeam.name,
        away_team: awayTeam.name,
        home_short: homeTeam.short_name,
        away_short: awayTeam.short_name,
        kickoff_time: f.kickoff_time,
        home_win_pct: probs.homeWin,
        draw_pct: probs.draw,
        away_win_pct: probs.awayWin,
        predicted_home_goals: probs.homeGoals,
        predicted_away_goals: probs.awayGoals,
        predicted_score: `${Math.round(probs.homeGoals)}-${Math.round(probs.awayGoals)}`,
        confidence,
        finished: f.finished,
        actual_score: f.finished ? `${f.team_h_score}-${f.team_a_score}` : null,
        home_defcon: defconRatings[f.team_h]?.defcon ?? 3,
        away_defcon: defconRatings[f.team_a]?.defcon ?? 3,
        home_cs_pct: probs.homeCsPct,
        away_cs_pct: probs.awayCsPct,
      };
    });
  }

  const primaryGwFixtures = fixturesByGw[targetGW] || [];

  const teamFixtureInfo: Record<number, Array<{ gw: number; difficulty: number; opponent: string; opponentDefcon: number }>> = {};
  for (const gw of gwRange) {
    const gwFx = allFixtures.filter(f => f.event === gw);
    for (const f of gwFx) {
      if (!teamFixtureInfo[f.team_h]) teamFixtureInfo[f.team_h] = [];
      teamFixtureInfo[f.team_h].push({
        gw,
        difficulty: f.team_h_difficulty,
        opponent: teamMap[f.team_a]?.short_name || "???",
        opponentDefcon: defconRatings[f.team_a]?.defcon ?? 3,
      });
      if (!teamFixtureInfo[f.team_a]) teamFixtureInfo[f.team_a] = [];
      teamFixtureInfo[f.team_a].push({
        gw,
        difficulty: f.team_a_difficulty,
        opponent: teamMap[f.team_h]?.short_name || "???",
        opponentDefcon: defconRatings[f.team_h]?.defcon ?? 3,
      });
    }
  }

  const playerProjections: PlayerProjection[] = bootstrap.elements
    .filter((p: any) => {
      const availability = p.chance_of_playing_next_round === null ? 100 : p.chance_of_playing_next_round;
      return availability > 0 && p.minutes > 90 && p.starts >= 3;
    })
    .map((p: any) => {
      const teamFixtures = teamFixtureInfo[p.team] || [];
      const targetGwFixtures = teamFixtures.filter(tf => tf.gw === targetGW);
      const primaryFixture = targetGwFixtures[0] || { difficulty: 3, opponent: "—", opponentDefcon: 3 };
      const gamesPlayed = Math.max(1, finishedGWs > 0 ? Math.min(p.starts, finishedGWs) : 1);

      let projectedPts = 0;
      let projFloor = 0;
      let projCeiling = 0;
      let projProbReturn = 0;
      for (const tf of targetGwFixtures.length > 0 ? targetGwFixtures : [primaryFixture]) {
        const fxProj = computePlayerProjection(p, tf.difficulty, tf.opponent, gamesPlayed, tf.opponentDefcon);
        projectedPts += fxProj.projected;
        projFloor += fxProj.floor;
        projCeiling += fxProj.ceiling;
        projProbReturn = Math.max(projProbReturn, fxProj.probReturn);
      }
      const proj = {
        projected: Math.round(projectedPts * 10) / 10,
        floor: Math.round(projFloor * 10) / 10,
        ceiling: Math.round(projCeiling * 10) / 10,
        probReturn: projProbReturn,
      };

      let projected3gw = 0;
      for (const tf of teamFixtures) {
        const gwProj = computePlayerProjection(p, tf.difficulty, tf.opponent, gamesPlayed, tf.opponentDefcon);
        projected3gw += gwProj.projected;
      }
      projected3gw = Math.round(projected3gw * 10) / 10;

      const fixtures3gw = teamFixtures.map(tf => {
        const diffLabel = tf.difficulty <= 2 ? "+" : tf.difficulty >= 4 ? "-" : "";
        return `${tf.opponent}${diffLabel}`;
      });

      return {
        id: p.id,
        name: p.web_name,
        team: teamMap[p.team]?.name || "Unknown",
        team_short: teamMap[p.team]?.short_name || "???",
        position: posMap[p.element_type] || "???",
        price: p.now_cost / 10,
        form: parseFloat(p.form || "0"),
        ownership_pct: parseFloat(p.selected_by_percent || "0"),
        xG: parseFloat(p.expected_goals || "0"),
        xA: parseFloat(p.expected_assists || "0"),
        xGI: parseFloat(p.expected_goal_involvements || "0"),
        ppg: parseFloat(p.points_per_game || "0"),
        minutes: p.minutes,
        starts: p.starts,
        total_points: p.total_points,
        projected_pts: proj.projected,
        projected_3gw: projected3gw,
        floor: proj.floor,
        ceiling: proj.ceiling,
        prob_return: proj.probReturn,
        fixture_difficulty: primaryFixture.difficulty,
        opponent: targetGwFixtures.length > 1 ? targetGwFixtures.map(tf => tf.opponent).join(", ") : primaryFixture.opponent,
        fixtures_3gw: fixtures3gw,
        availability: p.chance_of_playing_next_round === null ? 100 : p.chance_of_playing_next_round,
        defcon: primaryFixture.opponentDefcon,
      };
    })
    .sort((a: PlayerProjection, b: PlayerProjection) => b.projected_pts - a.projected_pts);

  const top100 = playerProjections.slice(0, 100);
  const avgProjected = top100.length > 0
    ? Math.round((top100.slice(0, 15).reduce((s: number, p: PlayerProjection) => s + p.projected_pts, 0)) * 10) / 10
    : 0;

  const allSimFixtures: SimFixture[] = [];
  for (const gw of gwRange) {
    allSimFixtures.push(...(fixturesByGw[gw] || []));
  }

  const result: SimulationResult = {
    gameweek: targetGW,
    gameweeks: gwRange,
    fixtures: primaryGwFixtures,
    fixtures_by_gw: fixturesByGw,
    player_projections: top100,
    defcon_ratings: defconRatings,
    gw_avg_projected: avgProjected,
    timestamp: new Date().toISOString(),
  };

  simCache = { data: result, timestamp: Date.now() };
  return result;
}
