interface PolymarketEvent {
  id: string;
  title: string;
  slug: string;
  description: string;
  volume: number;
  volume24hr: number;
  volume1wk: number;
  active: boolean;
  closed: boolean;
  image: string;
  icon: string;
  startDate: string;
  endDate: string;
  tags: Array<{ label?: string } | string>;
  markets: PolymarketMarket[];
  competitive: number;
  negRisk?: boolean;
}

interface PolymarketMarket {
  id: string;
  question: string;
  slug: string;
  conditionId: string;
  outcomePrices: string;
  volume: string;
  active: boolean;
  closed: boolean;
  image: string;
  icon: string;
  groupItemTitle: string;
  oneDayPriceChange?: number;
  oneWeekPriceChange?: number;
  oneMonthPriceChange?: number;
  lastTradePrice: number;
  bestAsk?: number;
  endDateIso: string;
  description: string;
  clobTokenIds?: string[];
}

export interface NormalizedMarket {
  id: string;
  polymarket_id: string;
  name: string;
  category: string;
  subcategory: string;
  volume: number;
  volume_24h: number;
  change_pct: string;
  status: string;
  yes_price: number;
  no_price: number;
  image: string;
  icon: string;
  slug: string;
  description: string;
  end_date: string;
  event_title: string;
  event_slug: string;
  outcomes: string[];
  competitive: number;
  clobTokenIds?: string[];
  negRisk?: boolean;
}

const SOCCER_TAGS = [
  "soccer", "epl", "la liga", "champions league", "ucl", "fifa", "mls",
  "premier league", "serie a", "bundesliga", "ligue 1", "copa america",
  "euro 20", "world cup", "ballon d'or", "golden boot", "pfa player",
];

const NBA_TAGS = ["nba"];
const NBA_TITLE_KEYWORDS = [
  "nba", "nba champion", "nba mvp", "nba finals", "nba playoff",
  "nba most valuable", "nba rookie", "nba scoring",
  "nba defensive", "nba all-star", "nba draft",
];
const NBA_TEAMS = [
  "celtics", "lakers", "warriors", "nuggets", "bucks", "76ers", "sixers",
  "knicks", "nets", "bulls", "cavaliers", "heat", "mavericks", "suns",
  "clippers", "timberwolves", "thunder", "grizzlies", "pelicans",
  "rockets", "pacers", "kings", "hawks", "raptors", "wizards",
  "pistons", "blazers", "hornets", "magic", "spurs",
  "trail blazers", "philadelphia 76",
];

const NFL_TAGS = ["nfl", "american football"];
const NFL_TITLE_KEYWORDS = [
  "nfl", "super bowl", "nfl mvp", "nfl playoff", "nfl draft",
  "nfl champion", "nfl rushing", "nfl passing", "nfl touchdown",
  "nfl offensive", "nfl defensive", "nfl rookie",
  "afc champion", "nfc champion", "afc east", "afc west", "afc north", "afc south",
  "nfc east", "nfc west", "nfc north", "nfc south",
];
const NFL_TEAMS = [
  "chiefs", "eagles", "49ers", "ravens", "bills", "cowboys", "dolphins",
  "lions", "packers", "texans", "jets", "browns", "bengals", "steelers",
  "commanders", "giants", "bears", "vikings", "saints", "falcons",
  "buccaneers", "panthers", "seahawks", "rams", "cardinals", "chargers",
  "raiders", "broncos", "colts", "jaguars", "titans", "patriots",
];

const SOCCER_TITLE_KEYWORDS = [
  "premier league", "epl", "la liga", "champions league", "ucl", "uefa",
  "serie a", "bundesliga", "ligue 1", "world cup", "copa america",
  "ballon d'or", "golden boot", "pfa player", "relegat",
  "goalscorer", "most assists",
];

const SOCCER_TEAMS = [
  "arsenal", "manchester united", "manchester city", "man united", "man city",
  "chelsea", "liverpool", "tottenham", "spurs", "newcastle",
  "aston villa", "west ham", "brighton", "brentford", "fulham",
  "crystal palace", "everton", "nottingham forest", "bournemouth",
  "wolves", "wolverhampton", "leicester", "ipswich", "southampton",
  "burnley", "luton", "sheffield", "wrexham",
  "real madrid", "barcelona", "atletico madrid", "atletico de madrid", "athletic bilbao", "athletic club",
  "real sociedad", "villarreal", "sevilla", "betis", "real betis", "valencia",
  "celta vigo", "osasuna", "mallorca", "getafe", "rayo vallecano",
  "las palmas", "alaves", "girona", "espanyol", "valladolid",
  "leganes", "real oviedo", "cadiz", "almeria", "granada",
  "bayern munich", "borussia dortmund", "bayer leverkusen", "rb leipzig",
  "juventus", "inter milan", "internazionale", "ac milan", "napoli", "roma", "as roma", "lazio", "atalanta",
  "fiorentina", "bologna", "torino", "udinese", "genoa", "cagliari",
  "empoli", "hellas verona", "monza", "lecce", "parma", "como 1907",
  "venezia fc", "salernitana", "sassuolo", "frosinone",
  "psg", "paris saint-germain", "marseille", "lyon", "monaco", "lille",
  "benfica", "porto", "sporting cp", "ajax", "feyenoord", "psv",
  "celtic", "rangers",
];

let cachedMarkets: NormalizedMarket[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 5 * 60 * 1000;

function getTagLabels(tags: Array<{ label?: string } | string> | undefined): string[] {
  if (!tags) return [];
  return tags.map(t => (typeof t === "string" ? t : t.label || "")).filter(Boolean);
}

const NON_SPORTS_KEYWORDS = [
  "nhl", "mlb", "wnba", "ncaa", "college basketball",
  "primary winner", "democratic primary", "republican primary",
  "presidential", "congress", "senate", "governor",
  "tweet", "truth social", "posts", "elon musk",
  "bitcoin", "ethereum", "solana", "crypto", "token",
  "nuclear weapon", "nuclear test", "insurrection",
  "oscars", "grammy", "emmy", "gta vi", "gta 6",
  "netflix", "tesla", "openai", "apple ceo", "lululemon",
  "box office", "stranger things", "kanye",
  "cabinet minister", "invade", "ceasefire",
  "deport", "tariff", "fed chair", "fed governor", "doge cut",
  "greenland", "nato", "iran", "ukraine election",
  "stanley cup", "australian open", "atp", "tennis",
  "nascar", "formula 1", "f1", "ufc", "mma", "boxing",
  "cricket", "ipl champion", "t20 world cup", "icc t20",
  "dota", "csgo", "cs2", "counter-strike", "valorant", "league of legends",
  "esports", "e-sports", "world series southeast asia",
  "mayoral election", "mayoral", "afa president",
  "announce his retirement", "announce her retirement",
  "pallacanestro", "basquet", "chalon", "gran canaria",
  "gop", "filibuster", "nuclear option", "nuclear deal",
];

function isSoccerEvent(event: PolymarketEvent): boolean {
  const tagLabels = getTagLabels(event.tags).map(t => t.toLowerCase());
  const titleLower = event.title.toLowerCase();

  if (NON_SPORTS_KEYWORDS.some(k => titleLower.includes(k))) return false;
  if (isNBAEvent(event) || isNFLEvent(event)) return false;

  const allText = [...tagLabels, titleLower].join(" ");

  if (tagLabels.some(t => t === "soccer")) return true;

  if (SOCCER_TITLE_KEYWORDS.some(k => titleLower.includes(k))) return true;

  if (SOCCER_TEAMS.some(team => {
    const idx = titleLower.indexOf(team);
    if (idx === -1) return false;
    const before = idx === 0 ? ' ' : titleLower[idx - 1];
    const after = idx + team.length >= titleLower.length ? ' ' : titleLower[idx + team.length];
    return /[\s,.'()\-]/.test(before) || idx === 0;
  })) return true;

  if (SOCCER_TAGS.some(st => allText.includes(st))) return true;

  return false;
}

function isNBAEvent(event: PolymarketEvent): boolean {
  const tagLabels = getTagLabels(event.tags).map(t => t.toLowerCase());
  const titleLower = event.title.toLowerCase();
  if (NON_SPORTS_KEYWORDS.some(k => titleLower.includes(k))) return false;
  const allText = [...tagLabels, titleLower].join(" ");
  if (tagLabels.some(t => NBA_TAGS.includes(t))) return true;
  if (NBA_TITLE_KEYWORDS.some(k => titleLower.includes(k))) return true;
  if (NBA_TEAMS.some(team => titleLower.includes(team))) return true;
  return false;
}

function isNFLEvent(event: PolymarketEvent): boolean {
  const tagLabels = getTagLabels(event.tags).map(t => t.toLowerCase());
  const titleLower = event.title.toLowerCase();
  if (NON_SPORTS_KEYWORDS.some(k => titleLower.includes(k))) return false;
  const allText = [...tagLabels, titleLower].join(" ");
  if (tagLabels.some(t => NFL_TAGS.includes(t))) return true;
  if (NFL_TITLE_KEYWORDS.some(k => titleLower.includes(k))) return true;
  if (NFL_TEAMS.some(team => titleLower.includes(team))) return true;
  return false;
}

function isSportsEvent(event: PolymarketEvent): boolean {
  return isSoccerEvent(event) || isNBAEvent(event) || isNFLEvent(event);
}

const EPL_TEAMS = [
  "arsenal", "manchester united", "manchester city", "man united", "man city",
  "chelsea", "liverpool", "tottenham", "spurs", "newcastle",
  "aston villa", "west ham", "brighton", "brentford", "fulham",
  "crystal palace", "everton", "nottingham forest", "bournemouth",
  "wolves", "wolverhampton", "leicester", "ipswich", "southampton",
  "burnley", "luton", "sheffield", "wrexham",
];

const SERIEA_TEAMS = [
  "inter", "internazionale", "ac milan", "juventus", "napoli", "roma", "as roma", "lazio",
  "atalanta", "fiorentina", "bologna", "torino", "udinese", "genoa",
  "cagliari", "empoli", "hellas verona", "monza", "lecce", "parma", "como 1907",
  "venezia fc", "salernitana", "sassuolo", "frosinone",
];

const LALIGA_TEAMS = [
  "real madrid", "barcelona", "atletico madrid", "atletico de madrid", "athletic club",
  "real sociedad", "real betis", "villarreal", "sevilla", "valencia",
  "celta vigo", "osasuna", "mallorca", "getafe", "rayo vallecano",
  "las palmas", "alaves", "girona", "espanyol", "valladolid",
  "leganes", "real oviedo", "cadiz", "almeria", "granada",
];

function determineCategory(event: PolymarketEvent): string {
  const tagLabels = getTagLabels(event.tags).map(t => t.toLowerCase());
  const titleLower = event.title.toLowerCase();
  const allText = [...tagLabels, titleLower].join(" ");

  if (isNBAEvent(event)) return "nba";
  if (isNFLEvent(event)) return "nfl";

  if (!isSoccerEvent(event)) return "other";

  if (allText.includes("english premier league") || allText.includes("premier league")) return "epl";
  if (allText.includes("pfa player")) return "epl";
  if (/\bepl\b/.test(allText) && !allText.includes("world series")) return "epl";
  if (allText.includes("champions league") || allText.includes("europa league") || allText.includes("uefa")) return "ucl";
  if (/\bucl\b/.test(allText)) return "ucl";
  if (allText.includes("la liga") || allText.includes("laliga")) return "laliga";
  if (allText.includes("world cup") || allText.includes("copa america") || allText.includes("euro 20")) return "worldcup";
  if (allText.includes("mls") || allText.includes("major league soccer")) return "mls";
  if (allText.includes("serie a")) return "seriea";
  if (allText.includes("bundesliga")) return "bundesliga";
  if (allText.includes("ligue 1")) return "ligue1";
  if (allText.includes("ballon d'or")) return "other";

  const eplTeamCount = EPL_TEAMS.filter(team => titleLower.includes(team)).length;
  if (eplTeamCount >= 2) return "epl";
  if (eplTeamCount === 1 && (titleLower.includes(" vs ") || titleLower.includes(" v "))) {
    if (tagLabels.some(t => t === "soccer" || t === "epl" || t === "premier league")) return "epl";
  }

  const serieaTeamCount = SERIEA_TEAMS.filter(team => titleLower.includes(team)).length;
  if (serieaTeamCount >= 2) return "seriea";
  if (serieaTeamCount === 1 && (titleLower.includes(" vs ") || titleLower.includes(" v "))) {
    if (tagLabels.some(t => t === "soccer" || t === "serie a")) return "seriea";
  }

  const laligaTeamCount = LALIGA_TEAMS.filter(team => titleLower.includes(team)).length;
  if (laligaTeamCount >= 2) return "laliga";
  if (laligaTeamCount === 1 && (titleLower.includes(" vs ") || titleLower.includes(" v "))) {
    if (tagLabels.some(t => t === "soccer" || t === "la liga")) return "laliga";
  }

  return "other";
}

function formatVolume(vol: number): string {
  if (vol >= 1_000_000) return `$${(vol / 1_000_000).toFixed(1)}M`;
  if (vol >= 1_000) return `$${(vol / 1_000).toFixed(0)}K`;
  return `$${vol.toFixed(0)}`;
}

function formatChangePct(change: number | undefined): string {
  if (change === undefined || change === null) return "+0%";
  const pct = (change * 100).toFixed(1);
  return change >= 0 ? `+${pct}%` : `${pct}%`;
}

function normalizeEvent(event: PolymarketEvent): NormalizedMarket[] {
  const category = determineCategory(event);
  const tagLabels = getTagLabels(event.tags);

  if (!event.markets || event.markets.length === 0) return [];

  const activeMarkets = event.markets.filter(m => !m.closed && m.active);
  const marketsToUse = activeMarkets.length > 0 ? activeMarkets : event.markets.slice(0, 5);

  if (event.markets.length > 1 && activeMarkets.length > 3) {
    const topMarkets = activeMarkets
      .map(m => {
        const prices = safeParseOutcomePrices(m.outcomePrices);
        return { market: m, yesPrice: prices[0] };
      })
      .filter(m => m.yesPrice > 0.01)
      .sort((a, b) => b.yesPrice - a.yesPrice)
      .slice(0, 15);

    return topMarkets.map(({ market }) => {
      const prices = safeParseOutcomePrices(market.outcomePrices);
      const yesPrice = Math.round(prices[0] * 100);
      const noPrice = Math.round(prices[1] * 100);
      const vol = parseFloat(market.volume || "0");

      return {
        id: market.id,
        polymarket_id: market.conditionId,
        name: market.groupItemTitle || market.question,
        category,
        subcategory: tagLabels.join(", "),
        volume: Math.round(vol),
        volume_24h: 0,
        change_pct: formatChangePct(market.oneDayPriceChange),
        status: market.closed ? "closed" : "active",
        yes_price: yesPrice,
        no_price: noPrice,
        image: market.image || event.image,
        icon: market.icon || event.icon,
        slug: market.slug,
        description: market.description || event.description,
        end_date: market.endDateIso || event.endDate,
        event_title: event.title,
        event_slug: event.slug,
        outcomes: ["Yes", "No"],
        competitive: event.competitive || 0,
        clobTokenIds: safeParseClobTokenIds(market.clobTokenIds),
        negRisk: !!event.negRisk,
      };
    });
  }

  return marketsToUse.map(market => {
    const prices = safeParseOutcomePrices(market.outcomePrices);
    const yesPrice = Math.round(prices[0] * 100);
    const noPrice = Math.round(prices[1] * 100);
    const vol = parseFloat(market.volume || "0");

    return {
      id: market.id,
      polymarket_id: market.conditionId,
      name: market.groupItemTitle || market.question,
      category,
      subcategory: tagLabels.join(", "),
      volume: Math.round(vol),
      volume_24h: 0,
      change_pct: formatChangePct(market.oneDayPriceChange),
      status: market.closed ? "closed" : "active",
      yes_price: yesPrice,
      no_price: noPrice,
      image: market.image || event.image,
      icon: market.icon || event.icon,
      slug: market.slug,
      description: market.description || event.description,
      end_date: market.endDateIso || event.endDate,
      event_title: event.title,
      event_slug: event.slug,
      outcomes: ["Yes", "No"],
      competitive: event.competitive || 0,
      clobTokenIds: safeParseClobTokenIds(market.clobTokenIds),
      negRisk: !!event.negRisk,
    };
  });
}

function safeParseClobTokenIds(raw: string | string[] | undefined): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function safeParseOutcomePrices(pricesStr: string): [number, number] {
  try {
    const parsed = JSON.parse(pricesStr);
    return [parseFloat(parsed[0]) || 0, parseFloat(parsed[1]) || 0];
  } catch {
    return [0, 0];
  }
}

export async function fetchPolymarketSports(): Promise<NormalizedMarket[]> {
  const now = Date.now();
  if (cachedMarkets && now - cacheTimestamp < CACHE_TTL) {
    return cachedMarkets;
  }

  try {
    const allMarkets: NormalizedMarket[] = [];
    const seenIds = new Set<string>();

    const offsets = Array.from({ length: 20 }, (_, i) => i * 100);
    const batchSize = 5;

    for (let b = 0; b < offsets.length; b += batchSize) {
      const batch = offsets.slice(b, b + batchSize);
      const fetches = batch.map(offset =>
        fetch(
          `https://gamma-api.polymarket.com/events?limit=100&closed=false&order=volume&ascending=false&offset=${offset}`
        ).then(r => r.json() as Promise<PolymarketEvent[]>).catch(() => [] as PolymarketEvent[])
      );

      const responses = await Promise.all(fetches);
      let foundAny = false;

      for (const events of responses) {
        for (const event of events) {
          if (seenIds.has(event.id)) continue;
          seenIds.add(event.id);
          if (isSportsEvent(event)) {
            const normalized = normalizeEvent(event);
            allMarkets.push(...normalized);
            foundAny = true;
          }
        }
      }

      if (!foundAny && b >= 1000) break;
    }

    const deduped = new Map<string, NormalizedMarket>();
    for (const m of allMarkets) {
      if (!deduped.has(m.id)) deduped.set(m.id, m);
    }

    const activeMarkets = Array.from(deduped.values())
      .filter(m => m.status === "active" && m.yes_price > 0 && m.yes_price < 100)
      .sort((a, b) => b.volume - a.volume);

    cachedMarkets = activeMarkets;
    cacheTimestamp = now;

    console.log(`[polymarket] Scanned ${seenIds.size} events, found ${activeMarkets.length} active sports markets`);
    return activeMarkets;
  } catch (error) {
    console.error("[polymarket] Failed to fetch markets:", error);
    if (cachedMarkets) return cachedMarkets;
    return [];
  }
}

export async function fetchPolymarketMarketById(
  id: string
): Promise<NormalizedMarket | null> {
  const markets = await fetchPolymarketSports();
  return markets.find(m => m.id === id) || null;
}

export function getCategories(markets: NormalizedMarket[]): string[] {
  const cats = new Set(markets.map(m => m.category));
  return Array.from(cats).sort();
}

export interface PriceHistoryPoint {
  t: number;
  p: number;
}

const priceHistoryCache = new Map<string, { data: PriceHistoryPoint[]; timestamp: number }>();
const PRICE_HISTORY_CACHE_TTL = 2 * 60 * 1000;

export async function fetchPriceHistory(
  marketId: string,
  interval: string
): Promise<PriceHistoryPoint[]> {
  const market = await fetchPolymarketMarketById(marketId);
  if (!market?.clobTokenIds?.length) return [];

  const tokenId = market.clobTokenIds[0];

  const intervalMap: Record<string, string> = {
    "1H": "1h",
    "4H": "1d",
    "1D": "1d",
    "1W": "1w",
    "1M": "1m",
    "3M": "all",
    "ALL": "all",
  };
  const clobInterval = intervalMap[interval] || "1d";

  const cacheKey = `${tokenId}:${clobInterval}`;
  const cached = priceHistoryCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < PRICE_HISTORY_CACHE_TTL) {
    return filterByTimeframe(cached.data, interval);
  }

  try {
    const fidelityMap: Record<string, number> = {
      "1h": 60,
      "1d": 120,
      "1w": 200,
      "1m": 300,
      "all": 2000,
    };
    const fidelity = fidelityMap[clobInterval] || 120;
    const url = `https://clob.polymarket.com/prices-history?market=${tokenId}&interval=${clobInterval}&fidelity=${fidelity}`;
    const response = await fetch(url);
    if (!response.ok) return [];

    const json = await response.json() as { history: PriceHistoryPoint[] };
    const history = json.history || [];

    if (priceHistoryCache.size >= 200) {
      const oldest = priceHistoryCache.keys().next().value;
      if (oldest !== undefined) priceHistoryCache.delete(oldest);
    }
    priceHistoryCache.set(cacheKey, { data: history, timestamp: Date.now() });

    return filterByTimeframe(history, interval);
  } catch (error) {
    console.error("[polymarket] Failed to fetch price history:", error);
    return [];
  }
}

function filterByTimeframe(data: PriceHistoryPoint[], interval: string): PriceHistoryPoint[] {
  if (!data.length) return data;

  const now = Math.floor(Date.now() / 1000);
  const cutoffs: Record<string, number> = {
    "1H": now - 3600,
    "4H": now - 14400,
    "1D": now - 86400,
    "1W": now - 604800,
    "1M": now - 2592000,
    "3M": now - 7776000,
    "ALL": 0,
  };

  const cutoff = cutoffs[interval] || 0;
  const filtered = cutoff > 0 ? data.filter(p => p.t >= cutoff) : data;
  return filtered.length > 0 ? filtered : data.slice(-10);
}

export function invalidateCache(): void {
  cachedMarkets = null;
  cacheTimestamp = 0;
}

export interface OrderbookLevel {
  price: number;
  size: number;
}

export interface OrderbookData {
  bids: OrderbookLevel[];
  asks: OrderbookLevel[];
  spread: number;
  midpoint: number;
  bidDepthUsd: number;
  askDepthUsd: number;
  totalDepthUsd: number;
  bidDepth5pct: number;
  askDepth5pct: number;
  topBid: number;
  topAsk: number;
  levels: number;
}

const orderbookCache = new Map<string, { data: OrderbookData; timestamp: number }>();
const ORDERBOOK_CACHE_TTL = 30 * 1000;

export async function fetchOrderbook(marketId: string): Promise<OrderbookData | null> {
  const market = await fetchPolymarketMarketById(marketId);
  if (!market?.clobTokenIds?.length) return null;

  const tokenId = market.clobTokenIds[0];

  const cached = orderbookCache.get(tokenId);
  if (cached && Date.now() - cached.timestamp < ORDERBOOK_CACHE_TTL) {
    return cached.data;
  }

  try {
    const response = await fetch(`https://clob.polymarket.com/book?token_id=${tokenId}`);
    if (!response.ok) return null;

    const json = await response.json() as {
      bids: Array<{ price: string; size: string }>;
      asks: Array<{ price: string; size: string }>;
    };

    const bids = (json.bids || []).map(b => ({ price: parseFloat(b.price), size: parseFloat(b.size) }));
    const asks = (json.asks || []).map(a => ({ price: parseFloat(a.price), size: parseFloat(a.size) }));

    const topBid = bids.length > 0 ? bids[0].price : 0;
    const topAsk = asks.length > 0 ? asks[0].price : 1;
    const spread = topAsk - topBid;
    const midpoint = (topBid + topAsk) / 2;

    let bidDepthUsd = 0;
    for (const b of bids) bidDepthUsd += b.price * b.size;
    let askDepthUsd = 0;
    for (const a of asks) askDepthUsd += a.price * a.size;

    let bidDepth5pct = 0;
    const bidThreshold = topBid * 0.95;
    for (const b of bids) {
      if (b.price >= bidThreshold) bidDepth5pct += b.price * b.size;
    }
    let askDepth5pct = 0;
    const askThreshold = topAsk * 1.05;
    for (const a of asks) {
      if (a.price <= askThreshold) askDepth5pct += a.price * a.size;
    }

    const data: OrderbookData = {
      bids,
      asks,
      spread,
      midpoint,
      bidDepthUsd,
      askDepthUsd,
      totalDepthUsd: bidDepthUsd + askDepthUsd,
      bidDepth5pct,
      askDepth5pct,
      topBid,
      topAsk,
      levels: bids.length + asks.length,
    };

    if (orderbookCache.size >= 100) {
      const oldest = orderbookCache.keys().next().value;
      if (oldest !== undefined) orderbookCache.delete(oldest);
    }
    orderbookCache.set(tokenId, { data, timestamp: Date.now() });

    return data;
  } catch (error) {
    console.error("[polymarket] Failed to fetch orderbook:", error);
    return null;
  }
}
