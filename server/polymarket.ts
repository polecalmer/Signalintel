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
}

const SPORT_TAGS = ["sports", "nfl", "nba", "soccer", "epl", "la liga", "champions league", "ucl", "tennis", "atp", "fifa", "mlb", "nhl", "mls", "cricket", "rugby", "boxing", "mma", "ufc", "f1", "formula 1", "golf", "basketball", "football", "baseball", "hockey"];

const CATEGORY_MAP: Record<string, string> = {
  "epl": "football",
  "soccer": "football",
  "la liga": "football",
  "champions league": "football",
  "ucl": "football",
  "fifa world cup": "football",
  "2026 fifa world cup": "football",
  "mls": "football",
  "nfl": "american_football",
  "big game": "american_football",
  "super bowl": "american_football",
  "nba": "basketball",
  "basketball": "basketball",
  "nba finals": "basketball",
  "nba champion": "basketball",
  "mvp": "awards",
  "tennis": "tennis",
  "atp": "tennis",
  "mlb": "baseball",
  "baseball": "baseball",
  "nhl": "hockey",
  "hockey": "hockey",
  "cricket": "cricket",
  "rugby": "rugby",
  "boxing": "combat",
  "mma": "combat",
  "ufc": "combat",
  "f1": "motorsport",
  "formula 1": "motorsport",
  "golf": "golf",
  "games": "match",
};

let cachedMarkets: NormalizedMarket[] | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 5 * 60 * 1000;

function getTagLabels(tags: Array<{ label?: string } | string> | undefined): string[] {
  if (!tags) return [];
  return tags.map(t => (typeof t === "string" ? t : t.label || "")).filter(Boolean);
}

function isSportsEvent(event: PolymarketEvent): boolean {
  const tagLabels = getTagLabels(event.tags).map(t => t.toLowerCase());
  return tagLabels.some(tag => SPORT_TAGS.some(st => tag.includes(st)));
}

function determineCategory(event: PolymarketEvent): string {
  const tagLabels = getTagLabels(event.tags).map(t => t.toLowerCase());
  for (const tag of tagLabels) {
    for (const [key, cat] of Object.entries(CATEGORY_MAP)) {
      if (tag.includes(key)) return cat;
    }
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
    };
  });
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

    const offsets = [0, 50, 100];
    const responses = await Promise.all(
      offsets.map(offset =>
        fetch(
          `https://gamma-api.polymarket.com/events?limit=50&closed=false&order=volume&ascending=false&offset=${offset}`
        ).then(r => r.json() as Promise<PolymarketEvent[]>)
      )
    );

    for (const events of responses) {
      for (const event of events) {
        if (isSportsEvent(event)) {
          const normalized = normalizeEvent(event);
          allMarkets.push(...normalized);
        }
      }
    }

    const activeMarkets = allMarkets
      .filter(m => m.status === "active" && m.yes_price > 0 && m.yes_price < 100)
      .sort((a, b) => b.volume - a.volume);

    cachedMarkets = activeMarkets;
    cacheTimestamp = now;

    console.log(`[polymarket] Fetched ${activeMarkets.length} active sports markets`);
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

export function invalidateCache(): void {
  cachedMarkets = null;
  cacheTimestamp = 0;
}
