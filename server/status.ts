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
}

const activeSessions = new Map<string, VisitorSession>();
const pageViews: PageViewRecord[] = [];
const SESSION_TIMEOUT = 5 * 60 * 1000;

let totalPageViews = 0;
let totalUniqueSessions = new Set<string>();

export function trackVisitor(sessionId: string, page: string, userAgent: string, ip: string) {
  const now = Date.now();

  if (!activeSessions.has(sessionId)) {
    totalUniqueSessions.add(sessionId);
  }

  activeSessions.set(sessionId, {
    id: sessionId,
    page,
    lastSeen: now,
    userAgent,
    ip,
  });

  totalPageViews++;
  pageViews.push({ page, timestamp: now });

  if (pageViews.length > 10000) {
    pageViews.splice(0, pageViews.length - 5000);
  }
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

  const activeViewers = activeSessions.size;

  const pageCounts: Record<string, number> = {};
  Array.from(activeSessions.values()).forEach(session => {
    pageCounts[session.page] = (pageCounts[session.page] || 0) + 1;
  });

  const last24h = now - 24 * 60 * 60 * 1000;
  const last1h = now - 60 * 60 * 1000;
  const last5m = now - 5 * 60 * 1000;

  const viewsLast24h = pageViews.filter(pv => pv.timestamp > last24h).length;
  const viewsLastHour = pageViews.filter(pv => pv.timestamp > last1h).length;
  const viewsLast5m = pageViews.filter(pv => pv.timestamp > last5m).length;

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

  const hourlyActivity: { hour: string; views: number }[] = [];
  for (let i = 23; i >= 0; i--) {
    const hourStart = now - (i + 1) * 60 * 60 * 1000;
    const hourEnd = now - i * 60 * 60 * 1000;
    const count = pageViews.filter(pv => pv.timestamp > hourStart && pv.timestamp <= hourEnd).length;
    const d = new Date(hourEnd);
    hourlyActivity.push({
      hour: `${d.getHours().toString().padStart(2, "0")}:00`,
      views: count,
    });
  }

  const memUsage = process.memoryUsage();

  return {
    activeViewers,
    totalPageViews,
    totalUniqueSessions: totalUniqueSessions.size,
    viewsLast5m,
    viewsLastHour,
    viewsLast24h,
    uptime: {
      ms: uptimeMs,
      formatted: formatUptime(uptimeMs),
    },
    currentPages: pageCounts,
    topPages,
    hourlyActivity,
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
