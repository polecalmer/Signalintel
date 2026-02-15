const FPL_BASE = "https://fantasy.premierleague.com/api";
const FPL_TIMEOUT_MS = 10_000;
const CACHE_TTL = 5 * 60 * 1000;

let bootstrapCache: { data: any; timestamp: number } | null = null;

function fetchWithTimeout(url: string, options?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FPL_TIMEOUT_MS);
  return fetch(url, { ...options, signal: controller.signal }).finally(() => clearTimeout(timeout));
}

export async function getBootstrapData(): Promise<any> {
  if (bootstrapCache && Date.now() - bootstrapCache.timestamp < CACHE_TTL) {
    return bootstrapCache.data;
  }
  try {
    const res = await fetchWithTimeout(`${FPL_BASE}/bootstrap-static/`);
    if (!res.ok) return bootstrapCache?.data || null;
    const data = await res.json();
    bootstrapCache = { data, timestamp: Date.now() };
    return data;
  } catch (e) {
    console.error("[fpl-cache] Bootstrap fetch error:", (e as Error).message);
    return bootstrapCache?.data || null;
  }
}

export function invalidateBootstrapCache(): void {
  bootstrapCache = null;
}

export { FPL_BASE, FPL_TIMEOUT_MS, fetchWithTimeout };
