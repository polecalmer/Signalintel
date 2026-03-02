import React, { useState, useEffect } from "react";
import {
  TrendingUp,
  TrendingDown,
  Users,
  BarChart3,
  Activity,
  ChevronRight,
  ExternalLink,
  Flame,
  Target,
  Zap,
  RefreshCw,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MarketItem {
  id: string;
  question: string;
  yes_price: number;
  volume: number;
  category?: string;
}

interface PlayerStat {
  name: string;
  team: string;
  position: string;
  points: number;
  form: number;
  price: number;
  selected_by: number;
  trend: "up" | "down" | "flat";
}

type PanelTab = "markets" | "players" | "live";

function MarketsPanel() {
  const [markets, setMarkets] = useState<MarketItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/markets")
      .then((r) => r.json())
      .then((data) => {
        const items = (data || []).slice(0, 15).map((m: any) => {
          let yesPrice = 0;
          if (m.outcomePrices) {
            try {
              const prices = typeof m.outcomePrices === "string" ? JSON.parse(m.outcomePrices) : m.outcomePrices;
              yesPrice = parseFloat(prices[0]) || 0;
            } catch { yesPrice = 0; }
          } else if (m.yes_price) {
            yesPrice = m.yes_price;
          }
          return {
            id: m.id || m.condition_id || "",
            question: m.question || m.name || "",
            yes_price: yesPrice,
            volume: parseFloat(m.volume) || 0,
            category: m.category || "Sports",
          };
        });
        setMarkets(items);
      })
      .catch(() => setMarkets([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-4 h-4 animate-spin text-white/20" />
      </div>
    );
  }

  if (markets.length === 0) {
    return (
      <div className="text-center py-8 px-4">
        <BarChart3 className="w-5 h-5 text-white/15 mx-auto mb-2" />
        <p className="text-[11px] text-white/25">No markets loaded</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-white/[0.03]">
      {markets.map((m) => {
        const yesPercent = typeof m.yes_price === "number" ? (m.yes_price > 1 ? m.yes_price : m.yes_price * 100) : 0;
        const volStr = m.volume >= 1000000 ? `$${(m.volume / 1000000).toFixed(1)}M` : m.volume >= 1000 ? `$${(m.volume / 1000).toFixed(0)}K` : `$${m.volume}`;
        return (
          <div key={m.id} className="px-3 py-2.5 hover:bg-white/[0.02] transition-colors group cursor-pointer">
            <div className="flex items-start justify-between gap-2 mb-1">
              <span className="text-[11px] text-white/60 leading-tight flex-1 group-hover:text-white/80 transition-colors">
                {m.question.length > 60 ? m.question.slice(0, 60) + "..." : m.question}
              </span>
              <span className={cn(
                "text-xs font-mono font-bold shrink-0 tabular-nums",
                yesPercent >= 50 ? "text-emerald-400/80" : "text-red-400/80"
              )}>
                {yesPercent.toFixed(0)}¢
              </span>
            </div>
            <div className="flex items-center gap-2 text-[9px] text-white/20 font-mono">
              <span>{volStr} vol</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function PlayersPanel() {
  const [players, setPlayers] = useState<PlayerStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<"form" | "points" | "price">("form");

  useEffect(() => {
    fetch("/api/fpl/players")
      .then((r) => r.json())
      .then((data) => {
        const raw = Array.isArray(data) ? data : data?.elements || [];
        const posMap: Record<number, string> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };
        const items = raw
          .map((p: any) => ({
            name: p.web_name || p.second_name || "Unknown",
            team: p.team_short_name || `T${p.team}`,
            position: posMap[p.element_type] || "MID",
            points: p.total_points || 0,
            form: parseFloat(p.form) || 0,
            price: (p.now_cost || 0) / 10,
            selected_by: parseFloat(p.selected_by_percent) || 0,
            trend: parseFloat(p.form) >= 6 ? "up" as const : parseFloat(p.form) <= 3 ? "down" as const : "flat" as const,
          }))
          .sort((a: PlayerStat, b: PlayerStat) => b.form - a.form)
          .slice(0, 20);
        setPlayers(items);
      })
      .catch(() => setPlayers([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-4 h-4 animate-spin text-white/20" />
      </div>
    );
  }

  const sorted = [...players].sort((a, b) =>
    sortBy === "form" ? b.form - a.form : sortBy === "points" ? b.points - a.points : b.price - a.price
  );

  return (
    <div>
      <div className="flex items-center gap-1 px-3 py-2 border-b border-white/[0.04]">
        {(["form", "points", "price"] as const).map((s) => (
          <button
            key={s}
            data-testid={`btn-sort-${s}`}
            onClick={() => setSortBy(s)}
            className={cn(
              "px-2 py-1 text-[9px] font-bold uppercase tracking-wider rounded transition-colors",
              sortBy === s ? "bg-white/[0.08] text-white/70" : "text-white/25 hover:text-white/40"
            )}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="divide-y divide-white/[0.03]">
        {sorted.slice(0, 12).map((p, i) => (
          <div key={i} className="px-3 py-2 hover:bg-white/[0.02] transition-colors flex items-center gap-2.5">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-medium text-white/70 truncate">{p.name}</span>
                <span className="text-[8px] font-mono text-white/20 uppercase">{p.team}</span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[9px] font-mono text-white/25">{p.position}</span>
                <span className="text-[9px] font-mono text-white/25">£{p.price.toFixed(1)}m</span>
                <span className="text-[9px] font-mono text-white/25">{p.selected_by}% owned</span>
              </div>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <div className="text-[10px] font-mono font-bold text-white/50 tabular-nums">{p.points}pts</div>
                <div className={cn(
                  "text-[9px] font-mono font-bold tabular-nums flex items-center gap-0.5 justify-end",
                  p.trend === "up" ? "text-emerald-400/70" : p.trend === "down" ? "text-red-400/70" : "text-white/30"
                )}>
                  {p.trend === "up" ? <ArrowUpRight className="w-2.5 h-2.5" /> : p.trend === "down" ? <ArrowDownRight className="w-2.5 h-2.5" /> : null}
                  {p.form.toFixed(1)}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LivePanel() {
  const [fixtures, setFixtures] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/fixtures")
      .then((r) => r.json())
      .then((data) => {
        const upcoming = (data || [])
          .filter((f: any) => !f.finished && !f.started)
          .slice(0, 10);
        setFixtures(upcoming.length > 0 ? upcoming : (data || []).slice(0, 10));
      })
      .catch(() => setFixtures([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <RefreshCw className="w-4 h-4 animate-spin text-white/20" />
      </div>
    );
  }

  if (fixtures.length === 0) {
    return (
      <div className="text-center py-8 px-4">
        <Activity className="w-5 h-5 text-white/15 mx-auto mb-2" />
        <p className="text-[11px] text-white/25">No upcoming fixtures</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-white/[0.03]">
      {fixtures.slice(0, 10).map((f: any, i: number) => (
        <div key={i} className="px-3 py-2.5 hover:bg-white/[0.02] transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-white/60 font-medium">{f.team_h_name || `Team ${f.team_h}`}</span>
              <span className="text-[9px] text-white/20 font-mono">vs</span>
              <span className="text-[11px] text-white/60 font-medium">{f.team_a_name || `Team ${f.team_a}`}</span>
            </div>
            <span className="text-[9px] font-mono text-white/20">GW{f.event || "?"}</span>
          </div>
          {f.difficulty_h && f.difficulty_a && (
            <div className="flex items-center gap-2 mt-1">
              <div className="flex items-center gap-1">
                <span className="text-[8px] font-mono text-white/15">FDR</span>
                <span className={cn(
                  "text-[9px] font-mono font-bold",
                  f.difficulty_h <= 2 ? "text-emerald-400/60" : f.difficulty_h >= 4 ? "text-red-400/60" : "text-white/30"
                )}>{f.difficulty_h}</span>
                <span className="text-[8px] text-white/10">-</span>
                <span className={cn(
                  "text-[9px] font-mono font-bold",
                  f.difficulty_a <= 2 ? "text-emerald-400/60" : f.difficulty_a >= 4 ? "text-red-400/60" : "text-white/30"
                )}>{f.difficulty_a}</span>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function DataPanel({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const [activeTab, setActiveTab] = useState<PanelTab>("markets");

  if (collapsed) {
    return (
      <div className="w-10 border-r border-white/[0.04] flex flex-col items-center py-3 gap-3 bg-black/20 shrink-0">
        <button
          data-testid="btn-expand-panel"
          onClick={onToggle}
          className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/[0.06] transition-colors text-white/25 hover:text-white/50"
          title="Expand data panel"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
        <div className="w-5 border-t border-white/[0.04]" />
        {[
          { tab: "markets" as PanelTab, icon: <BarChart3 className="w-3.5 h-3.5" />, label: "Markets" },
          { tab: "players" as PanelTab, icon: <Users className="w-3.5 h-3.5" />, label: "Players" },
          { tab: "live" as PanelTab, icon: <Activity className="w-3.5 h-3.5" />, label: "Fixtures" },
        ].map(({ tab, icon, label }) => (
          <button
            key={tab}
            onClick={() => { setActiveTab(tab); onToggle(); }}
            className={cn(
              "w-7 h-7 flex items-center justify-center rounded-lg transition-colors",
              activeTab === tab ? "bg-white/[0.08] text-white/50" : "text-white/20 hover:text-white/40 hover:bg-white/[0.04]"
            )}
            title={label}
          >
            {icon}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="w-64 xl:w-72 border-r border-white/[0.04] flex flex-col bg-black/20 shrink-0 overflow-hidden">
      <div className="h-10 border-b border-white/[0.04] flex items-center px-3 justify-between shrink-0">
        <div className="flex items-center gap-1">
          {[
            { tab: "markets" as PanelTab, icon: <BarChart3 className="w-3 h-3" />, label: "Markets" },
            { tab: "players" as PanelTab, icon: <Users className="w-3 h-3" />, label: "Players" },
            { tab: "live" as PanelTab, icon: <Activity className="w-3 h-3" />, label: "Fixtures" },
          ].map(({ tab, icon, label }) => (
            <button
              key={tab}
              data-testid={`tab-${tab}`}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex items-center gap-1 px-2 py-1 text-[9px] font-bold uppercase tracking-wider rounded transition-colors",
                activeTab === tab
                  ? "bg-white/[0.08] text-white/60"
                  : "text-white/20 hover:text-white/40 hover:bg-white/[0.04]"
              )}
            >
              {icon}
              <span className="hidden xl:inline">{label}</span>
            </button>
          ))}
        </div>
        <button
          data-testid="btn-collapse-panel"
          onClick={onToggle}
          className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white/[0.06] transition-colors text-white/20 hover:text-white/40"
        >
          <ChevronRight className="w-3 h-3 rotate-180" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === "markets" && <MarketsPanel />}
        {activeTab === "players" && <PlayersPanel />}
        {activeTab === "live" && <LivePanel />}
      </div>
    </div>
  );
}
