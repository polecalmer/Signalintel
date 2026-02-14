const startTime = Date.now();

interface VisitorSession {
  id: string;
  page: string;
  lastSeen: number;
  userAgent: string;
  ip: string;
}

interface PageViewRecord {
  page: string;
  timestamp: number;
  ip: string;
}

const activeSessions = new Map<string, VisitorSession>();
const pageViews: PageViewRecord[] = [];
const SESSION_TIMEOUT = 5 * 60 * 1000;

let totalPageViews = 0;
let totalUniqueSessions = new Set<string>();
let totalUniqueUsers = new Set<string>();

function getDayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getWeekKey(ts: number): string {
  const d = new Date(ts);
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const weekNum = Math.ceil(((d.getTime() - jan1.getTime()) / 86400000 + jan1.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(weekNum).padStart(2, "0")}`;
}

const dailyUsers = new Map<string, Set<string>>();
const dailyViews = new Map<string, number>();
const weeklyUsers = new Map<string, Set<string>>();
const weeklyViews = new Map<string, number>();

function pruneOldBuckets() {
  const now = Date.now();
  const cutoffDay = getDayKey(now - 30 * 24 * 60 * 60 * 1000);
  const cutoffWeek = getWeekKey(now - 90 * 24 * 60 * 60 * 1000);
  for (const key of Array.from(dailyUsers.keys())) {
    if (key < cutoffDay) { dailyUsers.delete(key); dailyViews.delete(key); }
  }
  for (const key of Array.from(weeklyUsers.keys())) {
    if (key < cutoffWeek) { weeklyUsers.delete(key); weeklyViews.delete(key); }
  }
}

export function trackVisitor(sessionId: string, page: string, userAgent: string, ip: string) {
  const now = Date.now();

  if (!activeSessions.has(sessionId)) {
    totalUniqueSessions.add(sessionId);
  }
  totalUniqueUsers.add(ip);

  activeSessions.set(sessionId, {
    id: sessionId,
    page,
    lastSeen: now,
    userAgent,
    ip,
  });

  totalPageViews++;
  pageViews.push({ page, timestamp: now, ip });

  const dayKey = getDayKey(now);
  if (!dailyUsers.has(dayKey)) dailyUsers.set(dayKey, new Set());
  dailyUsers.get(dayKey)!.add(ip);
  dailyViews.set(dayKey, (dailyViews.get(dayKey) || 0) + 1);

  const weekKey = getWeekKey(now);
  if (!weeklyUsers.has(weekKey)) weeklyUsers.set(weekKey, new Set());
  weeklyUsers.get(weekKey)!.add(ip);
  weeklyViews.set(weekKey, (weeklyViews.get(weekKey) || 0) + 1);

  if (pageViews.length > 10000) {
    pageViews.splice(0, pageViews.length - 5000);
  }

  if (Math.random() < 0.01) pruneOldBuckets();
}

export function heartbeat(sessionId: string) {
  const session = activeSessions.get(sessionId);
  if (session) {
    session.lastSeen = Date.now();
  }
}

function cleanupSessions() {
  const now = Date.now();
  const ids = Array.from(activeSessions.keys());
  for (const id of ids) {
    const session = activeSessions.get(id)!;
    if (now - session.lastSeen > SESSION_TIMEOUT) {
      activeSessions.delete(id);
    }
  }
}

export function getStatus() {
  cleanupSessions();
  const now = Date.now();
  const uptimeMs = now - startTime;

  const activeIps = new Set(Array.from(activeSessions.values()).map(s => s.ip));
  const activeUsers = activeIps.size;

  const pageIps: Record<string, Set<string>> = {};
  Array.from(activeSessions.values()).forEach(session => {
    if (!pageIps[session.page]) pageIps[session.page] = new Set();
    pageIps[session.page].add(session.ip);
  });
  const pageCounts: Record<string, number> = {};
  for (const [page, ips] of Object.entries(pageIps)) {
    pageCounts[page] = ips.size;
  }

  const last24h = now - 24 * 60 * 60 * 1000;
  const last1h = now - 60 * 60 * 1000;
  const last5m = now - 5 * 60 * 1000;

  const viewsLast24h = pageViews.filter(pv => pv.timestamp > last24h).length;
  const viewsLastHour = pageViews.filter(pv => pv.timestamp > last1h).length;
  const viewsLast5m = pageViews.filter(pv => pv.timestamp > last5m).length;

  const usersLast24h = new Set(pageViews.filter(pv => pv.timestamp > last24h).map(pv => pv.ip)).size;
  const usersLastHour = new Set(pageViews.filter(pv => pv.timestamp > last1h).map(pv => pv.ip)).size;
  const usersLast5m = new Set(pageViews.filter(pv => pv.timestamp > last5m).map(pv => pv.ip)).size;

  const pagePopularity: Record<string, number> = {};
  for (const pv of pageViews) {
    if (pv.timestamp > last24h) {
      pagePopularity[pv.page] = (pagePopularity[pv.page] || 0) + 1;
    }
  }

  const topPages = Object.entries(pagePopularity)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([page, views]) => ({ page, views }));

  const hourlyActivity: { hour: string; views: number; users: number }[] = [];
  for (let i = 23; i >= 0; i--) {
    const hourStart = now - (i + 1) * 60 * 60 * 1000;
    const hourEnd = now - i * 60 * 60 * 1000;
    const hourPvs = pageViews.filter(pv => pv.timestamp > hourStart && pv.timestamp <= hourEnd);
    const d = new Date(hourEnd);
    hourlyActivity.push({
      hour: `${d.getHours().toString().padStart(2, "0")}:00`,
      views: hourPvs.length,
      users: new Set(hourPvs.map(pv => pv.ip)).size,
    });
  }

  const todayKey = getDayKey(now);
  const todayUsers = dailyUsers.get(todayKey)?.size || 0;
  const todayViews = dailyViews.get(todayKey) || 0;

  const thisWeekKey = getWeekKey(now);
  const thisWeekUsers = weeklyUsers.get(thisWeekKey)?.size || 0;
  const thisWeekViews = weeklyViews.get(thisWeekKey) || 0;

  const dailyHistory: { date: string; users: number; views: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const dayTs = now - i * 24 * 60 * 60 * 1000;
    const key = getDayKey(dayTs);
    const d = new Date(dayTs);
    dailyHistory.push({
      date: d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }),
      users: dailyUsers.get(key)?.size || 0,
      views: dailyViews.get(key) || 0,
    });
  }

  const weeklyHistory: { week: string; users: number; views: number }[] = [];
  for (let i = 3; i >= 0; i--) {
    const weekTs = now - i * 7 * 24 * 60 * 60 * 1000;
    const key = getWeekKey(weekTs);
    const d = new Date(weekTs);
    weeklyHistory.push({
      week: `W${key.split("-W")[1]} (${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })})`,
      users: weeklyUsers.get(key)?.size || 0,
      views: weeklyViews.get(key) || 0,
    });
  }

  const memUsage = process.memoryUsage();

  return {
    activeUsers,
    activeSessions: activeSessions.size,
    totalPageViews,
    totalUniqueUsers: totalUniqueUsers.size,
    totalUniqueSessions: totalUniqueSessions.size,
    viewsLast5m,
    viewsLastHour,
    viewsLast24h,
    usersLast5m,
    usersLastHour,
    usersLast24h,
    todayUsers,
    todayViews,
    thisWeekUsers,
    thisWeekViews,
    uptime: {
      ms: uptimeMs,
      formatted: formatUptime(uptimeMs),
    },
    currentPages: pageCounts,
    topPages,
    hourlyActivity,
    dailyHistory,
    weeklyHistory,
    memory: {
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
      rss: Math.round(memUsage.rss / 1024 / 1024),
    },
    serverTime: new Date().toISOString(),
  };
}

function formatUptime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m ${seconds % 60}s`;
}
