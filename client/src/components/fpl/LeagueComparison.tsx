import React, { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import { TrendingUp, TrendingDown, Zap, Target, BarChart3, Trophy, ArrowUpDown } from "lucide-react";

const LINE_COLORS = [
  "#00d4aa", "#4a9eff", "#ff9f43", "#60a5fa", "#ff6b6b",
  "#48dbfb", "#f368e0", "#7bed9f", "#ff7f50", "#778beb",
];

const CHIP_LABELS: Record<string, string> = {
  wildcard: "WC",
  freehit: "FH",
  bboost: "BB",
  "3xc": "TC",
};

interface LeagueComparisonProps {
  standings: any[];
  histories: Record<number, any[]>;
  chips: Record<number, any[]>;
}

export function LeagueComparison({ standings, histories, chips }: LeagueComparisonProps) {
  const [selectedEntries, setSelectedEntries] = useState<number[]>(() =>
    standings.slice(0, 3).map((s: any) => s.entry)
  );
  const [chartView, setChartView] = useState<"cumulative" | "rank" | "gwpoints">("cumulative");

  const toggleEntry = (entry: number) => {
    setSelectedEntries((prev) => {
      if (prev.includes(entry)) {
        if (prev.length <= 1) return prev;
        return prev.filter((e) => e !== entry);
      }
      if (prev.length >= 5) return prev;
      return [...prev, entry];
    });
  };

  const selectedStandings = standings.filter((s: any) => selectedEntries.includes(s.entry));
  const colorMap = useMemo(() => {
    const map = new Map<number, string>();
    selectedEntries.forEach((entry, i) => map.set(entry, LINE_COLORS[i % LINE_COLORS.length]));
    return map;
  }, [selectedEntries]);

  const maxGW = useMemo(() => {
    return Math.max(
      ...Object.values(histories).map((h: any) => (h as any[]).length),
      1
    );
  }, [histories]);

  const cumulativeData = useMemo(() => {
    const data: Record<string, any>[] = [];
    for (let gw = 1; gw <= maxGW; gw++) {
      const row: Record<string, any> = { gw: `GW${gw}` };
      for (const s of selectedStandings) {
        const h = (histories[s.entry] || []).find((x: any) => x.event === gw);
        row[s.entry_name] = h?.total_points ?? null;
      }
      data.push(row);
    }
    return data;
  }, [selectedStandings, histories, maxGW]);

  const rankData = useMemo(() => {
    const data: Record<string, any>[] = [];
    for (let gw = 1; gw <= maxGW; gw++) {
      const gwTotals = standings.map((s: any) => {
        const h = (histories[s.entry] || []).find((x: any) => x.event === gw);
        return { entry: s.entry, total: h?.total_points ?? 0 };
      });
      gwTotals.sort((a, b) => b.total - a.total);

      const row: Record<string, any> = { gw: `GW${gw}` };
      for (const s of selectedStandings) {
        const rank = gwTotals.findIndex((t) => t.entry === s.entry) + 1;
        row[s.entry_name] = rank || null;
      }
      data.push(row);
    }
    return data;
  }, [selectedStandings, standings, histories, maxGW]);

  const gwPointsData = useMemo(() => {
    const data: Record<string, any>[] = [];
    for (let gw = 1; gw <= maxGW; gw++) {
      const row: Record<string, any> = { gw: `GW${gw}` };
      for (const s of selectedStandings) {
        const h = (histories[s.entry] || []).find((x: any) => x.event === gw);
        row[s.entry_name] = h?.points ?? null;
      }
      data.push(row);
    }
    return data;
  }, [selectedStandings, histories, maxGW]);

  const statsCards = useMemo(() => {
    return selectedStandings.map((s: any) => {
      const h = histories[s.entry] || [];
      const pts = h.map((x: any) => x.points || 0);
      const avg = pts.length ? pts.reduce((a: number, b: number) => a + b, 0) / pts.length : 0;
      const best = pts.length ? Math.max(...pts) : 0;
      const bestGW = pts.length ? h[pts.indexOf(best)]?.event || 0 : 0;
      const worst = pts.length ? Math.min(...pts) : 0;
      const worstGW = pts.length ? h[pts.indexOf(worst)]?.event || 0 : 0;
      const totalHits = h.reduce((sum: number, x: any) => sum + (x.event_transfers_cost || 0), 0);
      const mean = avg;
      const variance = pts.length ? pts.reduce((sum: number, p: number) => sum + Math.pow(p - mean, 2), 0) / pts.length : 0;
      const stdDev = Math.sqrt(variance);
      const managerChips = chips[s.entry] || [];
      return {
        entry: s.entry,
        name: s.entry_name,
        color: colorMap.get(s.entry) || "#fff",
        total: s.total,
        rank: s.rank,
        avgPts: avg.toFixed(1),
        bestGW: `${best} (GW${bestGW})`,
        worstGW: `${worst} (GW${worstGW})`,
        totalHits,
        consistency: stdDev.toFixed(1),
        chips: managerChips,
      };
    });
  }, [selectedStandings, histories, chips, colorMap]);

  const chipTimeline = useMemo(() => {
    const events: { gw: number; name: string; chip: string; color: string }[] = [];
    for (const s of selectedStandings) {
      const managerChips = chips[s.entry] || [];
      for (const c of managerChips) {
        events.push({
          gw: c.event,
          name: s.entry_name,
          chip: CHIP_LABELS[c.name] || c.name,
          color: colorMap.get(s.entry) || "#fff",
        });
      }
    }
    events.sort((a, b) => a.gw - b.gw);
    return events;
  }, [selectedStandings, chips, colorMap]);

  const chartViews = [
    { key: "cumulative" as const, label: "Cumulative", icon: <TrendingUp className="w-3 h-3" /> },
    { key: "rank" as const, label: "Rank", icon: <ArrowUpDown className="w-3 h-3" /> },
    { key: "gwpoints" as const, label: "GW Pts", icon: <BarChart3 className="w-3 h-3" /> },
  ];

  const tooltipStyle = {
    background: "rgba(0,0,0,0.92)",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: "8px",
    fontSize: "9px",
    fontFamily: "var(--font-mono)",
    padding: "6px 8px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.5)",
  };
  const tooltipLabelStyle = { fontWeight: "600", marginBottom: "4px", color: "rgba(255,255,255,0.7)", fontSize: "8px" };

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <div className="px-3 pt-2 pb-1.5">
        <div className="flex items-center gap-1.5 mb-2 flex-wrap">
          {standings.map((s: any) => {
            const isSelected = selectedEntries.includes(s.entry);
            const color = colorMap.get(s.entry);
            return (
              <button
                key={s.entry}
                data-testid={`button-compare-manager-${s.entry}`}
                onClick={() => toggleEntry(s.entry)}
                className={cn(
                  "flex items-center gap-1 px-2 py-1 text-[9px] font-medium rounded-lg transition-all border",
                  isSelected
                    ? "border-white/20 bg-white/[0.08] text-white"
                    : "border-white/[0.06] bg-white/[0.02] text-white/40 hover:text-white/60 hover:bg-white/[0.04]"
                )}
              >
                {isSelected && (
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color }} />
                )}
                <span className="truncate max-w-[80px]">{s.entry_name}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[8px] text-white/25">Select 1-5 managers to compare</p>
      </div>

      <div className="px-3 py-1.5 flex items-center gap-1 bg-white/[0.02]">
        {chartViews.map((cv) => (
          <button
            key={cv.key}
            data-testid={`button-chart-${cv.key}`}
            onClick={() => setChartView(cv.key)}
            className={cn(
              "flex items-center gap-1 px-2 py-1 text-[9px] font-medium rounded-lg transition-colors",
              chartView === cv.key
                ? "bg-white/[0.1] text-white"
                : "text-white/35 hover:text-white/60"
            )}
          >
            {cv.icon}
            {cv.label}
          </button>
        ))}
      </div>

      <div className="px-1 pt-2 pb-1" style={{ height: 200 }}>
        {chartView === "cumulative" && (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={cumulativeData} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="" />
              <XAxis
                dataKey="gw"
                tick={{ fontSize: 7, fill: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }}
                axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                tickLine={false}
                interval={4}
                height={18}
              />
              <YAxis
                tick={{ fontSize: 7, fill: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }}
                axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                tickLine={false}
                width={32}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={tooltipLabelStyle}
                itemStyle={{ padding: "1px 0", color: "rgba(255,255,255,0.8)" }}
                formatter={(value: number, name: string) => [`${value} pts`, name]}
                separator=" "
                itemSorter={(item: any) => -(item.value || 0)}
              />
              {selectedStandings.map((s: any) => (
                <Line
                  key={s.entry}
                  type="monotone"
                  dataKey={s.entry_name}
                  stroke={colorMap.get(s.entry)}
                  strokeWidth={1.5}
                  dot={false}
                  activeDot={{ r: 2, strokeWidth: 0, fill: colorMap.get(s.entry) }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}

        {chartView === "rank" && (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={rankData} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="" />
              <XAxis
                dataKey="gw"
                tick={{ fontSize: 7, fill: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }}
                axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                tickLine={false}
                interval={4}
                height={18}
              />
              <YAxis
                reversed
                tick={{ fontSize: 7, fill: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }}
                axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                tickLine={false}
                width={20}
                domain={[1, standings.length]}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={tooltipLabelStyle}
                itemStyle={{ padding: "1px 0", color: "rgba(255,255,255,0.8)" }}
                formatter={(value: number, name: string) => [`#${value}`, name]}
                separator=" "
                itemSorter={(item: any) => (item.value || 0)}
              />
              <ReferenceLine y={1} stroke="rgba(255,215,0,0.15)" strokeDasharray="3 3" />
              {selectedStandings.map((s: any) => (
                <Line
                  key={s.entry}
                  type="monotone"
                  dataKey={s.entry_name}
                  stroke={colorMap.get(s.entry)}
                  strokeWidth={1.5}
                  dot={false}
                  activeDot={{ r: 2, strokeWidth: 0, fill: colorMap.get(s.entry) }}
                  connectNulls
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        )}

        {chartView === "gwpoints" && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={gwPointsData} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="" />
              <XAxis
                dataKey="gw"
                tick={{ fontSize: 7, fill: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }}
                axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                tickLine={false}
                interval={4}
                height={18}
              />
              <YAxis
                tick={{ fontSize: 7, fill: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }}
                axisLine={{ stroke: "rgba(255,255,255,0.08)" }}
                tickLine={false}
                width={24}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                labelStyle={tooltipLabelStyle}
                itemStyle={{ padding: "1px 0", color: "rgba(255,255,255,0.8)" }}
                formatter={(value: number, name: string) => [`${value} pts`, name]}
                separator=" "
                itemSorter={(item: any) => -(item.value || 0)}
              />
              {selectedStandings.map((s: any) => (
                <Bar
                  key={s.entry}
                  dataKey={s.entry_name}
                  fill={colorMap.get(s.entry)}
                  opacity={0.7}
                  radius={[1, 1, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <ScrollArea className="flex-1 min-h-0 custom-scrollbar">
        <div className="px-3 pt-2 pb-1">
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(selectedStandings.length, 3)}, 1fr)` }}>
            {statsCards.map((card) => (
              <div
                key={card.entry}
                data-testid={`card-stats-${card.entry}`}
                className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5 space-y-2"
              >
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: card.color }} />
                  <span className="text-[10px] font-bold text-white truncate">{card.name}</span>
                </div>

                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                  <StatRow icon={<Trophy className="w-2.5 h-2.5" />} label="Rank" value={`#${card.rank}`} />
                  <StatRow icon={<Target className="w-2.5 h-2.5" />} label="Total" value={`${card.total}`} />
                  <StatRow icon={<BarChart3 className="w-2.5 h-2.5" />} label="Avg/GW" value={card.avgPts} />
                  <StatRow icon={<TrendingUp className="w-2.5 h-2.5" />} label="Best" value={card.bestGW} />
                  <StatRow icon={<TrendingDown className="w-2.5 h-2.5" />} label="Worst" value={card.worstGW} />
                  <StatRow icon={<Zap className="w-2.5 h-2.5" />} label="Hits" value={`-${card.totalHits}`} />
                  <StatRow label="Consistency" value={`±${card.consistency}`} />
                </div>

                {card.chips.length > 0 && (
                  <div className="flex items-center gap-1 flex-wrap pt-1 border-t border-white/[0.06]">
                    <span className="text-[7px] text-white/30">Chips:</span>
                    {card.chips.map((c: any, i: number) => (
                      <span key={i} className="text-[7px] px-1 py-0.5 rounded bg-white/[0.06] text-white/50">
                        {CHIP_LABELS[c.name] || c.name} GW{c.event}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {chipTimeline.length > 0 && (
          <div className="px-3 pt-3 pb-2">
            <h4 className="text-[9px] font-bold text-white/40 mb-2">CHIP TIMELINE</h4>
            <div className="flex flex-wrap gap-1.5">
              {chipTimeline.map((c, i) => (
                <div
                  key={i}
                  data-testid={`chip-event-${i}`}
                  className="flex items-center gap-1 px-1.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.06]"
                >
                  <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: c.color }} />
                  <span className="text-[8px] text-white/60 font-medium">{c.chip}</span>
                  <span className="text-[7px] text-white/30">GW{c.gw}</span>
                  <span className="text-[7px] text-white/20">{c.name.split(" ")[0]}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

function StatRow({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-1">
      {icon && <span className="text-white/20">{icon}</span>}
      <span className="text-[8px] text-white/30">{label}</span>
      <span className="text-[9px] text-white/80 font-mono font-medium ml-auto">{value}</span>
    </div>
  );
}
