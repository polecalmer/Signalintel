import { createHash } from "crypto";
import { db } from "./db";
import { sql, eq, gte, and, count } from "drizzle-orm";

const IP_SALT = process.env.IP_HASH_SALT || "signal-analytics-salt";

function hashIP(ip: string): string {
  return createHash("sha256").update(IP_SALT + ip).digest("hex").substring(0, 16);
}
import {
  statusPageViews,
  statusTotals,
  statusDailyStats,
  statusWeeklyStats,
  statusDailyIps,
  statusWeeklyIps,
  statusAllTimeIps,
  statusAllTimeSessions,
} from "@shared/schema";

const startTime = Date.now();

interface VisitorSession {
  id: string;
  page: string;
  lastSeen: number;
  userAgent: string;
  ip: string;
}

const activeSessions = new Map<string, VisitorSession>();
const SESSION_TIMEOUT = 5 * 60 * 1000;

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

async function ensureTotalsRow() {
  const existing = await db.select().from(statusTotals).where(eq(statusTotals.id, 1));
  if (existing.length === 0) {
    await db.insert(statusTotals).values({ id: 1, totalPageViews: 0, totalUniqueSessions: 0, totalUniqueUsers: 0 });
  }
}

let initDone = false;
async function ensureInit() {
  if (initDone) return;
  try {
    await ensureTotalsRow();
    initDone = true;
  } catch (e) {
    console.error("Status init error (tables may not exist yet):", (e as Error).message);
  }
}

export async function trackVisitor(sessionId: string, page: string, userAgent: string, ip: string) {
  await ensureInit();
  const now = Date.now();
  const hashedIp = hashIP(ip);

  activeSessions.set(sessionId, {
    id: sessionId,
    page,
    lastSeen: now,
    userAgent,
    ip: hashedIp,
  });

  try {
    await db.transaction(async (tx) => {
      await tx.insert(statusPageViews).values({ page, ip: hashedIp, timestamp: new Date(now) });

      await tx
        .update(statusTotals)
        .set({ totalPageViews: sql`${statusTotals.totalPageViews} + 1` })
        .where(eq(statusTotals.id, 1));

      const sessionInsert = await tx.execute(
        sql`INSERT INTO status_all_time_sessions (session_id) VALUES (${sessionId}) ON CONFLICT DO NOTHING RETURNING id`
      );
      if ((sessionInsert as any).rows?.length > 0 || (sessionInsert as any).length > 0) {
        await tx
          .update(statusTotals)
          .set({ totalUniqueSessions: sql`${statusTotals.totalUniqueSessions} + 1` })
          .where(eq(statusTotals.id, 1));
      }

      const ipInsert = await tx.execute(
        sql`INSERT INTO status_all_time_ips (ip) VALUES (${hashedIp}) ON CONFLICT DO NOTHING RETURNING id`
      );
      if ((ipInsert as any).rows?.length > 0 || (ipInsert as any).length > 0) {
        await tx
          .update(statusTotals)
          .set({ totalUniqueUsers: sql`${statusTotals.totalUniqueUsers} + 1` })
          .where(eq(statusTotals.id, 1));
      }

      const dayKey = getDayKey(now);
      const weekKey = getWeekKey(now);

      await tx
        .insert(statusDailyStats)
        .values({ date: dayKey, views: 1, users: 0 })
        .onConflictDoUpdate({
          target: statusDailyStats.date,
          set: { views: sql`${statusDailyStats.views} + 1` },
        });

      const dailyIpInsert = await tx.execute(
        sql`INSERT INTO status_daily_ips (date, ip) VALUES (${dayKey}, ${hashedIp}) ON CONFLICT DO NOTHING RETURNING id`
      );
      if ((dailyIpInsert as any).rows?.length > 0 || (dailyIpInsert as any).length > 0) {
        await tx
          .update(statusDailyStats)
          .set({ users: sql`${statusDailyStats.users} + 1` })
          .where(eq(statusDailyStats.date, dayKey));
      }

      await tx
        .insert(statusWeeklyStats)
        .values({ week: weekKey, views: 1, users: 0 })
        .onConflictDoUpdate({
          target: statusWeeklyStats.week,
          set: { views: sql`${statusWeeklyStats.views} + 1` },
        });

      const weeklyIpInsert = await tx.execute(
        sql`INSERT INTO status_weekly_ips (week, ip) VALUES (${weekKey}, ${hashedIp}) ON CONFLICT DO NOTHING RETURNING id`
      );
      if ((weeklyIpInsert as any).rows?.length > 0 || (weeklyIpInsert as any).length > 0) {
        await tx
          .update(statusWeeklyStats)
          .set({ users: sql`${statusWeeklyStats.users} + 1` })
          .where(eq(statusWeeklyStats.week, weekKey));
      }
    });
  } catch (e) {
    console.error("Status tracking DB error:", (e as Error).message);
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

setInterval(cleanupSessions, 60 * 1000);

export async function getStatus() {
  await ensureInit();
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

  let totalPageViews = 0;
  let totalUniqueUsers = 0;
  let totalUniqueSessions = 0;

  try {
    const totalsRow = await db.select().from(statusTotals).where(eq(statusTotals.id, 1));
    if (totalsRow.length > 0) {
      totalPageViews = totalsRow[0].totalPageViews;
      totalUniqueUsers = totalsRow[0].totalUniqueUsers;
      totalUniqueSessions = totalsRow[0].totalUniqueSessions;
    }
  } catch {}

  const last24h = new Date(now - 24 * 60 * 60 * 1000);
  const last1h = new Date(now - 60 * 60 * 1000);
  const last5m = new Date(now - 5 * 60 * 1000);

  let viewsLast24h = 0, viewsLastHour = 0, viewsLast5m = 0;
  let usersLast24h = 0, usersLastHour = 0, usersLast5m = 0;
  let topPages: { page: string; views: number }[] = [];
  let hourlyActivity: { hour: string; views: number; users: number }[] = [];

  try {
    const recentViews = await db
      .select()
      .from(statusPageViews)
      .where(gte(statusPageViews.timestamp, last24h));

    viewsLast24h = recentViews.length;
    viewsLastHour = recentViews.filter(pv => pv.timestamp >= last1h).length;
    viewsLast5m = recentViews.filter(pv => pv.timestamp >= last5m).length;

    usersLast24h = new Set(recentViews.map(pv => pv.ip)).size;
    usersLastHour = new Set(recentViews.filter(pv => pv.timestamp >= last1h).map(pv => pv.ip)).size;
    usersLast5m = new Set(recentViews.filter(pv => pv.timestamp >= last5m).map(pv => pv.ip)).size;

    const pagePopularity: Record<string, number> = {};
    for (const pv of recentViews) {
      pagePopularity[pv.page] = (pagePopularity[pv.page] || 0) + 1;
    }
    topPages = Object.entries(pagePopularity)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([page, views]) => ({ page, views }));

    hourlyActivity = [];
    for (let i = 23; i >= 0; i--) {
      const hourStart = new Date(now - (i + 1) * 60 * 60 * 1000);
      const hourEnd = new Date(now - i * 60 * 60 * 1000);
      const hourPvs = recentViews.filter(pv => pv.timestamp > hourStart && pv.timestamp <= hourEnd);
      const d = new Date(hourEnd.getTime());
      hourlyActivity.push({
        hour: `${d.getHours().toString().padStart(2, "0")}:00`,
        views: hourPvs.length,
        users: new Set(hourPvs.map(pv => pv.ip)).size,
      });
    }
  } catch (e) {
    console.error("Status getStatus recent views error:", (e as Error).message);
  }

  let todayUsers = 0, todayViews = 0;
  let thisWeekUsers = 0, thisWeekViews = 0;
  let dailyHistory: { date: string; users: number; views: number }[] = [];
  let weeklyHistory: { week: string; users: number; views: number }[] = [];

  try {
    const todayKey = getDayKey(now);
    const todayRow = await db.select().from(statusDailyStats).where(eq(statusDailyStats.date, todayKey));
    if (todayRow.length > 0) {
      todayUsers = todayRow[0].users;
      todayViews = todayRow[0].views;
    }

    const thisWeekKey = getWeekKey(now);
    const weekRow = await db.select().from(statusWeeklyStats).where(eq(statusWeeklyStats.week, thisWeekKey));
    if (weekRow.length > 0) {
      thisWeekUsers = weekRow[0].users;
      thisWeekViews = weekRow[0].views;
    }

    for (let i = 6; i >= 0; i--) {
      const dayTs = now - i * 24 * 60 * 60 * 1000;
      const key = getDayKey(dayTs);
      const d = new Date(dayTs);
      const row = await db.select().from(statusDailyStats).where(eq(statusDailyStats.date, key));
      dailyHistory.push({
        date: d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }),
        users: row.length > 0 ? row[0].users : 0,
        views: row.length > 0 ? row[0].views : 0,
      });
    }

    for (let i = 3; i >= 0; i--) {
      const weekTs = now - i * 7 * 24 * 60 * 60 * 1000;
      const key = getWeekKey(weekTs);
      const d = new Date(weekTs);
      const row = await db.select().from(statusWeeklyStats).where(eq(statusWeeklyStats.week, key));
      weeklyHistory.push({
        week: `W${key.split("-W")[1]} (${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })})`,
        users: row.length > 0 ? row[0].users : 0,
        views: row.length > 0 ? row[0].views : 0,
      });
    }
  } catch (e) {
    console.error("Status getStatus daily/weekly error:", (e as Error).message);
  }

  const memUsage = process.memoryUsage();

  return {
    activeUsers,
    activeSessions: activeSessions.size,
    totalPageViews,
    totalUniqueUsers,
    totalUniqueSessions,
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

export async function pruneOldData() {
  try {
    const now = Date.now();
    const cutoff30d = new Date(now - 30 * 24 * 60 * 60 * 1000);
    const cutoffDay = getDayKey(now - 30 * 24 * 60 * 60 * 1000);
    const cutoffWeek = getWeekKey(now - 90 * 24 * 60 * 60 * 1000);

    await db.delete(statusPageViews).where(sql`${statusPageViews.timestamp} < ${cutoff30d}`);
    await db.delete(statusDailyStats).where(sql`${statusDailyStats.date} < ${cutoffDay}`);
    await db.delete(statusDailyIps).where(sql`${statusDailyIps.date} < ${cutoffDay}`);
    await db.delete(statusWeeklyStats).where(sql`${statusWeeklyStats.week} < ${cutoffWeek}`);
    await db.delete(statusWeeklyIps).where(sql`${statusWeeklyIps.week} < ${cutoffWeek}`);
  } catch (e) {
    console.error("Status prune error:", (e as Error).message);
  }
}

setInterval(() => { pruneOldData().catch(() => {}); }, 6 * 60 * 60 * 1000);

function formatUptime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h ${minutes % 60}m`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  return `${minutes}m ${seconds % 60}s`;
}
