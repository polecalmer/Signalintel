const OPTA_BASE = "https://api.performfeeds.com/soccerdata";
const PL_COMPETITION_ID = "2kwbbcootiqqgmrzs6o5inle5"; // Premier League Opta competition ID

interface OptaConfig {
  apiKey: string;
  enabled: boolean;
}

function getConfig(): OptaConfig {
  const apiKey = process.env.OPTA_API_KEY || "";
  return {
    apiKey,
    enabled: !!apiKey && apiKey.length > 0,
  };
}

async function optaFetch(endpoint: string, params: Record<string, string> = {}): Promise<any> {
  const config = getConfig();
  if (!config.enabled) return null;

  const queryParams = new URLSearchParams({
    ...params,
    _fmt: "json",
    _rt: "b",
    _lcl: "en",
  });

  const url = `${OPTA_BASE}/${endpoint}?${queryParams.toString()}`;

  try {
    const response = await fetch(url, {
      headers: {
        "Authorization": `Basic ${Buffer.from(config.apiKey + ":").toString("base64")}`,
      },
    });

    if (!response.ok) {
      console.error(`[opta] API error ${response.status}: ${response.statusText} for ${endpoint}`);
      return null;
    }

    return await response.json();
  } catch (error: any) {
    console.error(`[opta] Fetch error for ${endpoint}:`, error.message);
    return null;
  }
}

let optaCache: Map<string, { data: any; timestamp: number }> = new Map();
const OPTA_CACHE_TTL = 10 * 60 * 1000;

function getCached(key: string): any | null {
  const cached = optaCache.get(key);
  if (cached && Date.now() - cached.timestamp < OPTA_CACHE_TTL) {
    return cached.data;
  }
  return null;
}

function setCache(key: string, data: any): void {
  if (optaCache.size >= 100) {
    const oldest = optaCache.keys().next().value;
    if (oldest !== undefined) optaCache.delete(oldest);
  }
  optaCache.set(key, { data, timestamp: Date.now() });
}

export function isOptaEnabled(): boolean {
  return getConfig().enabled;
}

export async function getOptaTournamentId(): Promise<string | null> {
  const cacheKey = "tournament_id";
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const data = await optaFetch(`tournamentcalendar/${PL_COMPETITION_ID}`);
  if (!data?.competition?.[0]?.tournamentCalendar?.[0]) return null;

  const currentSeason = data.competition[0].tournamentCalendar.find((tc: any) => tc.active === "yes");
  const tournamentId = currentSeason?.id || data.competition[0].tournamentCalendar[0]?.id;

  if (tournamentId) setCache(cacheKey, tournamentId);
  return tournamentId || null;
}

export async function getOptaStandings(tournamentId?: string): Promise<string> {
  const tId = tournamentId || await getOptaTournamentId();
  if (!tId) return "";

  const cacheKey = `standings_${tId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const data = await optaFetch(`teamstandings/${tId}`, { live: "true" });
  if (!data?.stage?.[0]?.division?.[0]?.ranking) return "";

  const rankings = data.stage[0].division[0].ranking;
  const lines = rankings.map((r: any) => {
    const team = r.contestant?.name || "?";
    const s = r.standingData || {};
    return `${r.rank}. ${team} — P:${s.matchesPlayed || 0} W:${s.matchesWon || 0} D:${s.matchesDrawn || 0} L:${s.matchesLost || 0} GF:${s.goalsFor || 0} GA:${s.goalsAgainst || 0} GD:${s.goalDifference > 0 ? "+" : ""}${s.goalDifference || 0} Pts:${s.points || 0}`;
  });

  const result = `## Premier League Standings (Opta Live)\n${lines.join("\n")}`;
  setCache(cacheKey, result);
  return result;
}

export async function getOptaSeasonalPlayerStats(tournamentId?: string): Promise<string> {
  const tId = tournamentId || await getOptaTournamentId();
  if (!tId) return "";

  const cacheKey = `seasonal_stats_${tId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const data = await optaFetch(`seasonstats/${tId}`, {
    comp: PL_COMPETITION_ID,
    detailed: "true",
  });

  if (!data?.contestant) return "";

  const playerLines: string[] = [];

  for (const team of data.contestant) {
    const teamName = team.name || "?";
    const teamShort = team.shortName || team.code || teamName;

    if (!team.player) continue;

    for (const player of team.player) {
      const stats = player.stat || [];
      const statMap: Record<string, any> = {};
      for (const s of stats) {
        statMap[s.type] = s.value;
      }

      const name = player.matchName || player.shortFirstName + " " + player.shortLastName || "?";
      const pos = player.position || "?";
      const goals = statMap.goals || 0;
      const assists = statMap.goalAssist || 0;
      const mins = statMap.minsPlayed || 0;
      const apps = statMap.appearances || 0;
      const xg = statMap.expectedGoals || statMap.xGoals;
      const xa = statMap.expectedAssists || statMap.xAssists;
      const shots = statMap.totalScoringAtt || 0;
      const shotsOnTarget = statMap.ontargetScoringAtt || 0;
      const keyPasses = statMap.keyPass || statMap.totalCross || 0;
      const tackles = statMap.totalTackle || 0;
      const interceptions = statMap.interception || 0;
      const cleanSheets = statMap.cleanSheet || 0;
      const yellowCards = statMap.yellowCard || 0;
      const redCards = statMap.redCard || 0;
      const progressiveCarries = statMap.fwdPass || 0;

      if (mins < 90) continue;

      let line = `${name} (${teamShort}, ${pos}) — Apps: ${apps}, Mins: ${mins}, Goals: ${goals}, Assists: ${assists}`;
      if (xg !== undefined) line += `, xG: ${parseFloat(xg).toFixed(2)}`;
      if (xa !== undefined) line += `, xA: ${parseFloat(xa).toFixed(2)}`;
      line += `, Shots: ${shots} (${shotsOnTarget} on target)`;
      if (keyPasses > 0) line += `, Key Passes: ${keyPasses}`;
      if (tackles > 0) line += `, Tackles: ${tackles}`;
      if (interceptions > 0) line += `, Interceptions: ${interceptions}`;
      if (cleanSheets > 0) line += `, CS: ${cleanSheets}`;
      if (yellowCards > 0) line += `, YC: ${yellowCards}`;
      if (redCards > 0) line += `, RC: ${redCards}`;
      if (progressiveCarries > 0) line += `, Fwd Passes: ${progressiveCarries}`;

      playerLines.push(line);
    }
  }

  playerLines.sort((a, b) => {
    const goalsA = parseInt(a.match(/Goals: (\d+)/)?.[1] || "0");
    const goalsB = parseInt(b.match(/Goals: (\d+)/)?.[1] || "0");
    return goalsB - goalsA;
  });

  const result = `## Opta Detailed Player Stats (${playerLines.length} players, 90+ mins)\n${playerLines.join("\n")}`;
  setCache(cacheKey, result);
  return result;
}

export async function getOptaRecentMatches(tournamentId?: string): Promise<string> {
  const tId = tournamentId || await getOptaTournamentId();
  if (!tId) return "";

  const cacheKey = `recent_matches_${tId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const now = new Date();
  const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

  const data = await optaFetch(`match/${tId}`, {
    status: "played",
    _pgSz: "30",
    _ordSrt: "desc",
  });

  if (!data?.match) return "";

  const matchLines = data.match.slice(0, 20).map((m: any) => {
    const home = m.homeContestant?.name || "?";
    const away = m.awayContestant?.name || "?";
    const homeScore = m.homeContestant?.score ?? "?";
    const awayScore = m.awayContestant?.score ?? "?";
    const date = m.date || "";
    const round = m.week || m.matchDay || "?";

    let extra = "";
    if (m.goal) {
      const scorers = m.goal.map((g: any) => {
        const player = g.scorerName || g.scorer?.matchName || "?";
        const min = g.timeMin || "?";
        const type = g.type === "own" ? " (OG)" : g.type === "penalty" ? " (pen)" : "";
        return `${player} ${min}'${type}`;
      });
      extra = ` [${scorers.join(", ")}]`;
    }

    return `GW${round}: ${home} ${homeScore}-${awayScore} ${away}${extra}`;
  });

  const result = `## Recent Match Results (Opta)\n${matchLines.join("\n")}`;
  setCache(cacheKey, result);
  return result;
}

export async function getOptaMatchDetailedStats(matchId: string): Promise<string> {
  const cacheKey = `match_stats_${matchId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const data = await optaFetch(`matchstatistics/${matchId}`, { detailed: "true" });
  if (!data) return "";

  const sections: string[] = [];

  if (data.homeContestant && data.awayContestant) {
    const home = data.homeContestant;
    const away = data.awayContestant;

    sections.push(`${home.name} vs ${away.name}`);

    const formatTeamStats = (team: any) => {
      const stats = team.stat || [];
      const s: Record<string, any> = {};
      for (const st of stats) s[st.type] = st.value;

      return [
        `Possession: ${s.possessionPercentage || "?"}%`,
        `Shots: ${s.totalScoringAtt || 0} (${s.ontargetScoringAtt || 0} on target)`,
        `xG: ${s.expectedGoals ? parseFloat(s.expectedGoals).toFixed(2) : "N/A"}`,
        `Passes: ${s.totalPass || 0} (${s.accuratePass || 0} accurate)`,
        `Corners: ${s.wonCorners || 0}`,
        `Fouls: ${s.foulCommit || 0}`,
      ].join(", ");
    };

    sections.push(`Home: ${formatTeamStats(home)}`);
    sections.push(`Away: ${formatTeamStats(away)}`);
  }

  const result = sections.join("\n");
  setCache(cacheKey, result);
  return result;
}

export async function getOptaUpcomingFixtures(tournamentId?: string): Promise<string> {
  const tId = tournamentId || await getOptaTournamentId();
  if (!tId) return "";

  const cacheKey = `upcoming_fixtures_${tId}`;
  const cached = getCached(cacheKey);
  if (cached) return cached;

  const data = await optaFetch(`match/${tId}`, {
    status: "fixture",
    _pgSz: "30",
    _ordSrt: "asc",
  });

  if (!data?.match) return "";

  const fixtureLines = data.match.slice(0, 30).map((m: any) => {
    const home = m.homeContestant?.name || "?";
    const away = m.awayContestant?.name || "?";
    const date = m.date || "?";
    const time = m.time || "";
    const round = m.week || m.matchDay || "?";
    return `GW${round}: ${home} vs ${away} (${date} ${time})`;
  });

  const result = `## Upcoming Fixtures (Opta)\n${fixtureLines.join("\n")}`;
  setCache(cacheKey, result);
  return result;
}

export async function buildOptaContext(): Promise<string> {
  if (!isOptaEnabled()) return "";

  console.log("[opta] Building Opta context for Scout AI...");

  const [standings, playerStats, recentMatches, fixtures] = await Promise.all([
    getOptaStandings().catch(() => ""),
    getOptaSeasonalPlayerStats().catch(() => ""),
    getOptaRecentMatches().catch(() => ""),
    getOptaUpcomingFixtures().catch(() => ""),
  ]);

  const sections = [standings, playerStats, recentMatches, fixtures].filter(s => s.length > 0);

  if (sections.length === 0) {
    console.warn("[opta] No Opta data retrieved — check API key and connectivity");
    return "";
  }

  console.log(`[opta] Built context with ${sections.length} sections`);
  return `# OPTA ADVANCED DATA (Stats Perform)\nThe following data comes from Opta's professional football analytics platform. This is more detailed and authoritative than FPL API data. When Opta data conflicts with FPL data, prefer Opta.\n\n${sections.join("\n\n")}`;
}
