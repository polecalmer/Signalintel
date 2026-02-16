import React, { useState, useCallback } from "react";
import { useQuery } from "@tanstack/react-query";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import {
  Users,
  Eye,
  Clock,
  Activity,
  Cpu,
  Globe,
  ArrowUp,
  BarChart3,
  Zap,
  Lock,
  LogOut,
  Calendar,
  CalendarDays,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
  Legend,
} from "recharts";

interface StatusData {
  activeUsers: number;
  activeSessions: number;
  totalPageViews: number;
  totalUniqueUsers: number;
  totalUniqueSessions: number;
  viewsLast5m: number;
  viewsLastHour: number;
  viewsLast24h: number;
  usersLast5m: number;
  usersLastHour: number;
  usersLast24h: number;
  todayUsers: number;
  todayViews: number;
  thisWeekUsers: number;
  thisWeekViews: number;
  uptime: { ms: number; formatted: string };
  currentPages: Record<string, number>;
  topPages: { page: string; views: number }[];
  hourlyActivity: { hour: string; views: number; users: number }[];
  dailyHistory: { date: string; users: number; views: number }[];
  weeklyHistory: { week: string; users: number; views: number }[];
  memory: { heapUsed: number; heapTotal: number; rss: number };
  serverTime: string;
}

const PAGE_LABELS: Record<string, string> = {
  "/": "Terminal",
  "/markets": "Markets",
  "/research": "Analysis",
  "/simulations": "Transfers & Squad",
  "/history": "Player Data",
  "/scout": "Scout AI",
  "/vaults": "Mini-Leagues",
  "/portfolio": "Portfolio",
  "/status": "Status",
};

function StatCard({ icon: Icon, label, value, sub, accent }: {
  icon: React.ElementType;
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className={cn(
      "border border-white/[0.04] bg-white/[0.04] rounded-xl p-5 backdrop-blur-md flex flex-col gap-2",
      accent && "border-primary/40"
    )} data-testid={`stat-${label.toLowerCase().replace(/\s/g, "-")}`}>
      <div className="flex items-center gap-2 text-white/40">
        <Icon size={14} />
        <span className="text-[10px]">{label}</span>
      </div>
      <div className={cn(
        "text-2xl font-bold font-mono tabular-nums",
        accent && "text-primary"
      )}>
        {value}
      </div>
      {sub && <span className="text-[10px] text-white/50">{sub}</span>}
    </div>
  );
}

function ActiveViewersPanel({ data }: { data: StatusData }) {
  const pages = Object.entries(data.currentPages);
  return (
    <div className="border border-white/[0.04] bg-white/[0.04] rounded-xl p-5 backdrop-blur-md">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
        <span className="text-xs text-white/40">Live Users by Page</span>
      </div>
      {pages.length === 0 ? (
        <p className="text-xs text-white/50">No active users tracked yet</p>
      ) : (
        <div className="space-y-2">
          {pages.sort((a, b) => b[1] - a[1]).map(([page, count]) => (
            <div key={page} className="flex items-center justify-between" data-testid={`viewer-page-${page}`}>
              <span className="text-xs text-foreground">{PAGE_LABELS[page] || page}</span>
              <div className="flex items-center gap-2">
                <div className="h-1.5 rounded-lg bg-primary/30" style={{ width: `${Math.max(20, count * 40)}px` }} />
                <span className="text-xs font-mono font-bold tabular-nums w-6 text-right">{count}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function TopPagesPanel({ data }: { data: StatusData }) {
  return (
    <div className="border border-white/[0.04] bg-white/[0.04] rounded-xl p-5 backdrop-blur-md">
      <div className="flex items-center gap-2 mb-3">
        <BarChart3 size={14} className="text-white/40" />
        <span className="text-xs text-white/40">Top Pages (24h)</span>
      </div>
      {data.topPages.length === 0 ? (
        <p className="text-xs text-white/50">No page view data yet</p>
      ) : (
        <div className="space-y-2">
          {data.topPages.map((p, i) => (
            <div key={p.page} className="flex items-center justify-between" data-testid={`top-page-${i}`}>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono tabular-nums text-white/40 w-4">{i + 1}.</span>
                <span className="text-xs text-foreground">{PAGE_LABELS[p.page] || p.page}</span>
              </div>
              <span className="text-xs font-mono font-bold tabular-nums">{p.views}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function HourlyChart({ data }: { data: StatusData["hourlyActivity"] }) {
  const maxViews = Math.max(...data.map(d => d.views), 1);
  return (
    <div className="border border-white/[0.04] bg-white/[0.04] rounded-xl p-5 backdrop-blur-md">
      <div className="flex items-center gap-2 mb-3">
        <Activity size={14} className="text-white/40" />
        <span className="text-xs text-white/40">24h Activity</span>
        <div className="flex items-center gap-3 ml-auto">
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: "hsl(var(--primary))" }} />
            <span className="text-[8px] text-white/50">Views</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: "#4a9eff" }} />
            <span className="text-[8px] text-white/50">Users</span>
          </div>
        </div>
      </div>
      <div className="h-[180px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
            <XAxis
              dataKey="hour"
              tick={{ fontSize: 9, fontFamily: "JetBrains Mono", fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={{ stroke: "hsl(var(--border))" }}
              interval={3}
            />
            <YAxis
              tick={{ fontSize: 9, fontFamily: "JetBrains Mono", fill: "hsl(var(--muted-foreground))" }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 12,
                fontFamily: "JetBrains Mono",
                fontSize: 11,
                backdropFilter: "blur(12px)",
              }}
              labelStyle={{ color: "rgba(255,255,255,0.5)", fontSize: 10 }}
              itemStyle={{ color: "hsl(var(--foreground))" }}
            />
            <Bar dataKey="views" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} name="Views" />
            <Bar dataKey="users" fill="#4a9eff" radius={[4, 4, 0, 0]} name="Users" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function DailyWeeklyChart({ daily, weekly }: { daily: StatusData["dailyHistory"]; weekly: StatusData["weeklyHistory"] }) {
  const [tab, setTab] = useState<"daily" | "weekly">("daily");
  const chartData = tab === "daily" ? daily : weekly;
  const xKey = tab === "daily" ? "date" : "week";

  return (
    <div className="border border-white/[0.04] bg-white/[0.04] rounded-xl p-5 backdrop-blur-md">
      <div className="flex items-center gap-2 mb-3">
        {tab === "daily" ? <Calendar size={14} className="text-white/40" /> : <CalendarDays size={14} className="text-white/40" />}
        <span className="text-xs text-white/40">
          {tab === "daily" ? "Last 7 Days" : "Last 4 Weeks"}
        </span>
        <div className="ml-auto flex items-center border border-white/[0.04] rounded-lg overflow-hidden">
          <button
            onClick={() => setTab("daily")}
            className={cn(
              "px-2 py-0.5 text-[9px]",
              tab === "daily" ? "bg-primary text-primary-foreground" : "text-white/50 hover:text-foreground"
            )}
            data-testid="button-daily-tab"
          >
            Daily
          </button>
          <button
            onClick={() => setTab("weekly")}
            className={cn(
              "px-2 py-0.5 text-[9px]",
              tab === "weekly" ? "bg-primary text-primary-foreground" : "text-white/50 hover:text-foreground"
            )}
            data-testid="button-weekly-tab"
          >
            Weekly
          </button>
        </div>
      </div>
      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={chartData} margin={{ top: 5, right: 10, left: -15, bottom: 5 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
            <XAxis
              dataKey={xKey}
              tick={{ fontSize: 9, fontFamily: "JetBrains Mono", fill: "rgba(255,255,255,0.4)" }}
              tickLine={false}
              axisLine={{ stroke: "rgba(255,255,255,0.06)" }}
            />
            <YAxis
              tick={{ fontSize: 9, fontFamily: "JetBrains Mono", fill: "rgba(255,255,255,0.4)" }}
              tickLine={false}
              axisLine={false}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "rgba(255,255,255,0.06)",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 12,
                fontFamily: "JetBrains Mono",
                fontSize: 11,
                backdropFilter: "blur(12px)",
              }}
              labelStyle={{ color: "rgba(255,255,255,0.5)", fontSize: 10 }}
            />
            <Legend
              wrapperStyle={{ fontSize: 9, fontFamily: "JetBrains Mono" }}
              iconSize={8}
            />
            <Line type="monotone" dataKey="users" stroke="#4a9eff" strokeWidth={2} dot={{ r: 3 }} name="Users" />
            <Line type="monotone" dataKey="views" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} name="Views" />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function SystemPanel({ data }: { data: StatusData }) {
  const memPercent = Math.round((data.memory.heapUsed / data.memory.heapTotal) * 100);
  return (
    <div className="border border-white/[0.04] bg-white/[0.04] rounded-xl p-5 backdrop-blur-md">
      <div className="flex items-center gap-2 mb-3">
        <Cpu size={14} className="text-white/40" />
        <span className="text-xs text-white/40">System</span>
      </div>
      <div className="space-y-3">
        <div>
          <div className="flex justify-between text-[10px] text-white/50 mb-1">
            <span>Heap Memory</span>
            <span className="font-mono tabular-nums">{data.memory.heapUsed}MB / {data.memory.heapTotal}MB</span>
          </div>
          <div className="h-2 bg-white/[0.06] rounded-lg overflow-hidden">
            <div
              className={cn("h-full transition-all rounded-lg", memPercent > 80 ? "bg-red-500" : "bg-primary")}
              style={{ width: `${memPercent}%` }}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-white/50 text-[10px]">RSS</span>
            <p className="font-bold font-mono tabular-nums">{data.memory.rss}MB</p>
          </div>
          <div>
            <span className="text-white/50 text-[10px]">Server Time</span>
            <p className="font-bold font-mono tabular-nums">{new Date(data.serverTime).toLocaleTimeString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminLogin({ onAuth }: { onAuth: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (res.ok) {
        sessionStorage.setItem("admin_token", json.token);
        onAuth();
      } else {
        setError("Invalid password");
      }
    } catch {
      setError("Connection error");
    } finally {
      setLoading(false);
    }
  }, [password, onAuth]);

  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <form onSubmit={handleSubmit} className="border border-white/[0.1] rounded-xl p-6 space-y-4 w-full max-w-sm" style={{ background: "linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))" }}>
        <div className="flex items-center gap-2 mb-2">
          <Lock size={16} className="text-primary" />
          <h2 className="text-sm font-bold" data-testid="text-admin-login-title">Admin Access Required</h2>
        </div>
        <p className="text-xs text-white/50">Enter the admin password to view system status.</p>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="w-full bg-white/[0.04] border border-white/[0.04] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-primary"
          autoFocus
          data-testid="input-admin-password"
        />
        {error && <p className="text-xs text-red-500" data-testid="text-login-error">{error}</p>}
        <button
          type="submit"
          disabled={loading || !password}
          className="w-full bg-primary text-primary-foreground px-3 py-2 text-xs rounded-lg hover:bg-primary/90 disabled:opacity-50"
          data-testid="button-admin-login"
        >
          {loading ? "Verifying..." : "Authenticate"}
        </button>
      </form>
    </div>
  );
}

export default function Status() {
  const [authed, setAuthed] = useState(() => !!sessionStorage.getItem("admin_token"));

  const { data, isLoading } = useQuery<StatusData>({
    queryKey: ["/api/status"],
    queryFn: async () => {
      const res = await fetch("/api/status", {
        headers: { "x-admin-token": sessionStorage.getItem("admin_token") || "" },
      });
      if (!res.ok) throw new Error("Failed to fetch status");
      return res.json();
    },
    refetchInterval: 5000,
    enabled: authed,
  });

  const handleLogout = useCallback(() => {
    sessionStorage.removeItem("admin_token");
    setAuthed(false);
  }, []);

  return (
    <TerminalLayout>
      <div className="p-4 sm:p-6 space-y-6 max-w-6xl mx-auto">
        {!authed ? (
          <AdminLogin onAuth={() => setAuthed(true)} />
        ) : (
          <>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Globe size={18} className="text-primary" />
                <h1 className="text-lg font-bold" data-testid="text-page-title">
                  System Status
                </h1>
              </div>
              <div className="flex items-center gap-4">
                {data && (
                  <div className="flex items-center gap-2 text-xs text-white/50">
                    <ArrowUp size={12} className="text-green-500" />
                    <span data-testid="text-uptime">Uptime: <span className="font-mono tabular-nums">{data.uptime.formatted}</span></span>
                  </div>
                )}
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1 text-xs text-white/50 hover:text-foreground transition-colors"
                  data-testid="button-admin-logout"
                >
                  <LogOut size={12} />
                  <span>Logout</span>
                </button>
              </div>
            </div>

            {isLoading || !data ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-xs text-white/50 animate-pulse">Loading status data...</div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <StatCard icon={Users} label="Live Users" value={data.activeUsers} accent sub={`${data.activeSessions} sessions`} />
                  <StatCard icon={Users} label="Total Users" value={data.totalUniqueUsers} sub="all time" />
                  <StatCard icon={Eye} label="Total Views" value={data.totalPageViews} />
                  <StatCard icon={Zap} label="Users (5m)" value={data.usersLast5m} sub={`${data.viewsLast5m} views`} />
                  <StatCard icon={Activity} label="Users (1h)" value={data.usersLastHour} sub={`${data.viewsLastHour} views`} />
                  <StatCard icon={Clock} label="Users (24h)" value={data.usersLast24h} sub={`${data.viewsLast24h} views`} />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <StatCard icon={Calendar} label="Today Users" value={data.todayUsers} accent sub={`${data.todayViews} views`} />
                  <StatCard icon={Eye} label="Today Views" value={data.todayViews} />
                  <StatCard icon={CalendarDays} label="This Week Users" value={data.thisWeekUsers} accent sub={`${data.thisWeekViews} views`} />
                  <StatCard icon={Eye} label="This Week Views" value={data.thisWeekViews} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  <HourlyChart data={data.hourlyActivity} />
                  <DailyWeeklyChart daily={data.dailyHistory} weekly={data.weeklyHistory} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                  <ActiveViewersPanel data={data} />
                  <TopPagesPanel data={data} />
                  <SystemPanel data={data} />
                </div>
              </>
            )}
          </>
        )}
      </div>
    </TerminalLayout>
  );
}
