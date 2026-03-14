const API_BASE = "https://v3.football.api-sports.io";

function getHeaders(): Record<string, string> {
  return { "x-apisports-key": process.env.API_FOOTBALL_KEY || "" };
}

export function isApiFootballEnabled(): boolean {
  return !!process.env.API_FOOTBALL_KEY;
}

const cache = new Map<string, { data: any; ts: number }>();
const CACHE_TTL = 24 * 60 * 60 * 1000;

async function cachedFetch(url: string, retries = 2): Promise<any> {
  const cached = cache.get(url);
  if (cached && Date.now() - cached.ts < CACHE_TTL) return cached.data;

  for (let attempt = 0; attempt <= retries; attempt++) {
    const res = await fetch(url, { headers: getHeaders() });
    if (!res.ok) throw new Error(`API-Football ${res.status}`);
    const json = await res.json();
    const errors = json.errors;
    const hasErrors = errors && (Array.isArray(errors) ? errors.length > 0 : Object.keys(errors).length > 0);
    if (hasErrors) {
      const errStr = JSON.stringify(errors);
      if (errStr.includes("rateLimit") && attempt < retries) {
        console.log(`[api-football] Rate limited, waiting ${(attempt + 1) * 7}s before retry...`);
        await new Promise(r => setTimeout(r, (attempt + 1) * 7000));
        continue;
      }
      throw new Error(`API-Football error: ${errStr}`);
    }
    cache.set(url, { data: json, ts: Date.now() });
    return json;
  }
  throw new Error("API-Football: max retries exceeded");
}

const PL_TEAM_IDS: Record<string, number> = {
  "arsenal": 42, "aston villa": 66, "bournemouth": 35, "brentford": 55,
  "brighton": 51, "chelsea": 49, "crystal palace": 52, "everton": 45,
  "fulham": 36, "ipswich": 57, "leicester": 46, "liverpool": 40,
  "man city": 50, "manchester city": 50, "man united": 33, "manchester united": 33,
  "newcastle": 34, "nottm forest": 65, "nottingham forest": 65,
  "southampton": 41, "tottenham": 47, "spurs": 47, "west ham": 48, "wolves": 39,
};

const SHORT_TO_FULL: Record<string, string> = {
  "ars": "arsenal", "avl": "aston villa", "bou": "bournemouth", "bre": "brentford",
  "bha": "brighton", "che": "chelsea", "cry": "crystal palace", "eve": "everton",
  "ful": "fulham", "ips": "ipswich", "lei": "leicester", "liv": "liverpool",
  "mci": "man city", "mun": "man united", "new": "newcastle", "nfo": "nottm forest",
  "sou": "southampton", "tot": "tottenham", "whu": "west ham", "wol": "wolves",
};

function resolveTeamId(name: string): number | null {
  const lower = name.toLowerCase().trim();
  if (PL_TEAM_IDS[lower]) return PL_TEAM_IDS[lower];
  if (SHORT_TO_FULL[lower]) return PL_TEAM_IDS[SHORT_TO_FULL[lower]] || null;
  for (const [key, id] of Object.entries(PL_TEAM_IDS)) {
    if (key.includes(lower) || lower.includes(key)) return id;
  }
  return null;
}

async function findPlayerId(playerName: string): Promise<{ id: number; name: string; team: string } | null> {
  const cacheKey = `player:${playerName.toLowerCase()}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.ts < CACHE_TTL) return cached.data;

  const searchTerms = [playerName];
  const parts = playerName.split(" ");
  if (parts.length >= 2) {
    searchTerms.push(parts[parts.length - 1]);
  }

  const seasons = [2024, 2023];
  for (const term of searchTerms) {
    for (const season of seasons) {
      try {
        const data = await cachedFetch(`${API_BASE}/players?search=${encodeURIComponent(term)}&league=39&season=${season}`);
        if (data.response?.length > 0) {
          let match = data.response[0];
          if (parts.length >= 2) {
            const fullLower = playerName.toLowerCase();
            const betterMatch = data.response.find((r: any) => {
              const n = (r.player.name || "").toLowerCase();
              const fn = (r.player.firstname || "").toLowerCase();
              const ln = (r.player.lastname || "").toLowerCase();
              return n.includes(fullLower) || fullLower.includes(n) ||
                (`${fn} ${ln}`).includes(fullLower) || fullLower.includes(`${fn} ${ln}`);
            });
            if (betterMatch) match = betterMatch;
          }
          const result = { id: match.player.id, name: match.player.name, team: match.statistics?.[0]?.team?.name || "" };
          cache.set(cacheKey, { data: result, ts: Date.now() });
          console.log(`[api-football] Found player: "${playerName}" → ${result.name} (ID: ${result.id}, ${result.team})`);
          return result;
        }
      } catch (e) {
        console.log(`[api-football] Search error for "${term}" season ${season}: ${(e as Error).message}`);
        continue;
      }
    }
  }
  console.log(`[api-football] Player not found: "${playerName}"`);
  return null;
}

interface FixturePlayerStats {
  date: string;
  season: number;
  home: string;
  away: string;
  score: string;
  wasHome: boolean;
  minutes: number;
  goals: number;
  assists: number;
  rating: string;
  shots: number;
  keyPasses: number;
  passAccuracy: string;
  tackles: number;
  interceptions: number;
  dribbles: number;
  fouls: number;
  yellowCards: number;
  redCards: number;
  captain: boolean;
  substitute: boolean;
  penaltyGoals: number;
}

function resolveTeamIdFromApiName(apiTeamName: string): number | null {
  const lower = apiTeamName.toLowerCase();
  for (const [name, id] of Object.entries(PL_TEAM_IDS)) {
    if (lower.includes(name) || name.includes(lower)) return id;
  }
  const words = lower.split(/[\s&]+/).filter(w => w.length > 2);
  for (const [name, id] of Object.entries(PL_TEAM_IDS)) {
    if (words.some(w => name.includes(w))) return id;
  }
  return null;
}

export async function getPlayerVsOpponent(
  playerName: string,
  opponentName: string,
  maxSeasons: number = 4
): Promise<{ player: string; opponent: string; stats: FixturePlayerStats[]; aggregate: any } | null> {
  if (!isApiFootballEnabled()) return null;

  const player = await findPlayerId(playerName);
  if (!player) return null;

  const opponentId = resolveTeamId(opponentName);
  if (!opponentId) return null;

  const latestKnownSeason = 2024;
  const seasons = Array.from({ length: maxSeasons }, (_, i) => latestKnownSeason - i);

  const playerTeamsBySeason: Map<number, { teamId: number; teamName: string }> = new Map();

  for (const season of seasons) {
    try {
      const data = await cachedFetch(`${API_BASE}/players?id=${player.id}&season=${season}`);
      const stats = data.response?.[0]?.statistics || [];
      for (const s of stats) {
        if (s.league?.id === 39 && s.team?.id) {
          playerTeamsBySeason.set(season, { teamId: s.team.id, teamName: s.team.name });
          break;
        }
      }
    } catch (e) {
      console.log(`[api-football] Team lookup error for season ${season}: ${(e as Error).message}`);
      continue;
    }
  }

  if (playerTeamsBySeason.size === 0) {
    const currentTeamId = resolveTeamIdFromApiName(player.team);
    if (currentTeamId) {
      playerTeamsBySeason.set(latestKnownSeason, { teamId: currentTeamId, teamName: player.team });
    } else {
      console.log(`[api-football] Could not resolve any team for: "${player.name}" (${player.team})`);
      return null;
    }
  }

  console.log(`[api-football] ${player.name} teams by season:`, Array.from(playerTeamsBySeason.entries()).map(([s, t]) => `${s}/${s+1}: ${t.teamName}`).join(", "));

  const fixtureIds: Array<{ id: number; season: number; home: string; away: string; score: string; date: string; wasHome: boolean }> = [];
  const fetchedTeamSeasons = new Set<string>();

  for (const [season, { teamId }] of playerTeamsBySeason.entries()) {
    const key = `${teamId}-${season}`;
    if (fetchedTeamSeasons.has(key)) continue;
    fetchedTeamSeasons.add(key);

    try {
      const data = await cachedFetch(
        `${API_BASE}/fixtures?team=${teamId}&season=${season}&league=39`
      );
      const vsOpponent = (data.response || []).filter(
        (f: any) => (f.teams.home.id === opponentId || f.teams.away.id === opponentId) && f.fixture.status?.short === "FT"
      );
      for (const f of vsOpponent) {
        fixtureIds.push({
          id: f.fixture.id,
          season,
          home: f.teams.home.name,
          away: f.teams.away.name,
          score: `${f.goals.home}-${f.goals.away}`,
          date: f.fixture.date?.slice(0, 10) || "",
          wasHome: f.teams.home.id === teamId,
        });
      }
    } catch (e) {
      console.log(`[api-football] Fixtures fetch error for season ${season}: ${(e as Error).message}`);
      continue;
    }
  }

  console.log(`[api-football] Found ${fixtureIds.length} fixtures for ${player.name} vs opponent ID ${opponentId}`);
  if (fixtureIds.length === 0) return null;

  const stats: FixturePlayerStats[] = [];

  for (const fix of fixtureIds) {
    try {
      const data = await cachedFetch(`${API_BASE}/fixtures/players?fixture=${fix.id}`);
      for (const team of data.response || []) {
        const playerData = team.players?.find((p: any) => p.player.id === player.id);
        if (playerData) {
          const s = playerData.statistics?.[0] || {};
          stats.push({
            date: fix.date,
            season: fix.season,
            home: fix.home,
            away: fix.away,
            score: fix.score,
            wasHome: fix.wasHome,
            minutes: s.games?.minutes || 0,
            goals: s.goals?.total || 0,
            assists: s.goals?.assists || 0,
            rating: s.games?.rating || "N/A",
            shots: s.shots?.total || 0,
            keyPasses: s.passes?.key || 0,
            passAccuracy: s.passes?.accuracy || "0",
            tackles: s.tackles?.total || 0,
            interceptions: s.tackles?.interceptions || 0,
            dribbles: s.dribbles?.success || 0,
            fouls: s.fouls?.committed || 0,
            yellowCards: s.cards?.yellow || 0,
            redCards: s.cards?.red || 0,
            captain: s.games?.captain || false,
            substitute: s.games?.substitute || false,
            penaltyGoals: s.penalty?.scored || 0,
          });
          break;
        }
      }
    } catch (e) {
      console.log(`[api-football] Player stats fetch error for fixture ${fix.id}: ${(e as Error).message}`);
      continue;
    }
  }

  stats.sort((a, b) => b.date.localeCompare(a.date));

  const played = stats.filter(s => s.minutes > 0);
  const totalGoals = played.reduce((s, g) => s + g.goals, 0);
  const totalAssists = played.reduce((s, g) => s + g.assists, 0);
  const totalMinutes = played.reduce((s, g) => s + g.minutes, 0);
  const avgRating = played.length > 0
    ? (played.reduce((s, g) => s + (parseFloat(g.rating) || 0), 0) / played.length).toFixed(2)
    : "N/A";
  const homeGames = played.filter(s => s.wasHome);
  const awayGames = played.filter(s => !s.wasHome);

  return {
    player: player.name,
    opponent: opponentName,
    stats,
    aggregate: {
      appearances: played.length,
      starts: played.filter(s => !s.substitute).length,
      subAppearances: played.filter(s => s.substitute).length,
      goals: totalGoals,
      assists: totalAssists,
      goalContributions: totalGoals + totalAssists,
      totalMinutes,
      avgMinutes: played.length > 0 ? Math.round(totalMinutes / played.length) : 0,
      avgRating,
      totalShots: played.reduce((s, g) => s + g.shots, 0),
      totalKeyPasses: played.reduce((s, g) => s + g.keyPasses, 0),
      yellowCards: played.reduce((s, g) => s + g.yellowCards, 0),
      redCards: played.reduce((s, g) => s + g.redCards, 0),
      penaltyGoals: played.reduce((s, g) => s + g.penaltyGoals, 0),
      homeRecord: `${homeGames.length} apps, ${homeGames.reduce((s, g) => s + g.goals, 0)}G ${homeGames.reduce((s, g) => s + g.assists, 0)}A`,
      awayRecord: `${awayGames.length} apps, ${awayGames.reduce((s, g) => s + g.goals, 0)}G ${awayGames.reduce((s, g) => s + g.assists, 0)}A`,
      seasonsSpan: stats.length > 0 ? `${Math.min(...stats.map(s => s.season))}/${Math.min(...stats.map(s => s.season)) + 1} — ${Math.max(...stats.map(s => s.season))}/${Math.max(...stats.map(s => s.season)) + 1}` : "",
    },
  };
}

export function formatPlayerVsOpponent(result: NonNullable<Awaited<ReturnType<typeof getPlayerVsOpponent>>>): string {
  const { player, opponent, stats, aggregate: agg } = result;
  const sections: string[] = [];

  sections.push(`=== ${player.toUpperCase()} vs ${opponent.toUpperCase()} — HISTORICAL RECORD ===`);
  sections.push(`Seasons: ${agg.seasonsSpan} | Appearances: ${agg.appearances} (${agg.starts} starts, ${agg.subAppearances} sub)`);
  sections.push(`Goals: ${agg.goals} | Assists: ${agg.assists} | G+A: ${agg.goalContributions} | Avg Rating: ${agg.avgRating}`);
  sections.push(`Minutes: ${agg.totalMinutes} (avg ${agg.avgMinutes}/game) | Shots: ${agg.totalShots} | Key Passes: ${agg.totalKeyPasses}`);
  if (agg.penaltyGoals > 0) sections.push(`Penalty Goals: ${agg.penaltyGoals}`);
  if (agg.yellowCards > 0 || agg.redCards > 0) sections.push(`Cards: ${agg.yellowCards}Y ${agg.redCards}R`);
  sections.push(`Home: ${agg.homeRecord} | Away: ${agg.awayRecord}`);

  sections.push(`\nMATCH-BY-MATCH:`);
  for (const s of stats) {
    const venue = s.wasHome ? "H" : "A";
    const seasonStr = `${s.season}/${String(s.season + 1).slice(2)}`;
    const g = s.goals > 0 ? `, ${s.goals}G` : "";
    const a = s.assists > 0 ? `, ${s.assists}A` : "";
    const sub = s.substitute ? " (sub)" : "";
    const cap = s.captain ? " (C)" : "";
    sections.push(`  ${s.date} [${seasonStr}]: ${s.home} ${s.score} ${s.away} (${venue})${sub}${cap} — ${s.minutes}min, rating ${s.rating}${g}${a}, ${s.shots}sh, ${s.keyPasses}kp`);
  }

  return sections.join("\n");
}
