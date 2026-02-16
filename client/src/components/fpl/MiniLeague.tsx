import React, { useState, useRef, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Crown, BarChart3, List, Loader2, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

const LINE_COLORS = [
  "#00d4aa", "#4a9eff", "#ff9f43", "#a78bfa", "#ff6b6b",
  "#48dbfb", "#f368e0", "#7bed9f", "#ff7f50", "#778beb",
  "#55efc4", "#fd79a8", "#c56cf0",
];

const DEFAULT_LEAGUE_ID = 798883;

function formatRank(rank: number): string {
  if (rank >= 1000000) return (rank / 1000000).toFixed(1) + "M";
  if (rank >= 1000) return (rank / 1000).toFixed(0) + "k";
  return rank.toString();
}

interface LeagueOption {
  id: number;
  name: string;
}

function LeagueSelector({ leagues, activeLeagueId, leagueName, onSelect }: {
  leagues?: LeagueOption[];
  activeLeagueId: number;
  leagueName: string;
  onSelect: (id: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  if (!leagues || leagues.length <= 1) {
    return (
      <h2 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
        <Crown className="w-3 h-3 text-foreground" /> {leagueName}
      </h2>
    );
  }

  return (
    <div className="relative" ref={ref}>
      <button
        data-testid="button-league-selector"
        onClick={() => setOpen(!open)}
        className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground hover:text-primary transition-colors" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
      >
        <Crown className="w-3 h-3" />
        <span className="max-w-[140px] truncate">{leagueName}</span>
        <ChevronDown className={cn("w-3 h-3 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="absolute left-0 top-full mt-1 z-50 w-56 bg-background/95 backdrop-blur-md border border-white/10 shadow-lg rounded-xl max-h-60 overflow-y-auto overflow-hidden">
          {leagues.map((league) => (
            <button
              key={league.id}
              data-testid={`button-league-option-${league.id}`}
              onClick={() => { onSelect(league.id); setOpen(false); }}
              className={cn(
                "w-full text-left px-3 py-2 text-[11px] font-mono hover:bg-secondary/20 transition-colors border-b border-border/50 truncate",
                league.id === activeLeagueId ? "bg-secondary/30 text-foreground font-bold" : "text-muted-foreground"
              )}
            >
              {league.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

interface MiniLeagueProps {
  leagueId?: number;
  leagues?: LeagueOption[];
}

export function MiniLeague({ leagueId, leagues }: MiniLeagueProps) {
  const [view, setView] = useState<"table" | "chart">("table");
  const [chartType, setChartType] = useState<"winprob" | "gwpoints">("winprob");
  const [selectedLeagueId, setSelectedLeagueId] = useState<number | null>(() => {
    const saved = localStorage.getItem("bespoke-mini-league-id");
    return saved ? parseInt(saved, 10) : null;
  });

  const activeLeagueId = selectedLeagueId || leagueId || DEFAULT_LEAGUE_ID;

  const { data: leagueData, isLoading } = useQuery<any>({
    queryKey: ["/api/fpl/league/" + activeLeagueId],
  });

  const standings = leagueData?.standings || [];
  const winProbData = leagueData?.win_probabilities || [];
  const histories = leagueData?.histories || {};
  const leagueInfo = leagueData?.league;
  const lastGWProbs = winProbData.length > 0 ? winProbData[winProbData.length - 1] : {};

  const gwPointsData = useMemo(() => {
    if (!standings.length || !Object.keys(histories).length) return [];

    const maxGW = Math.max(
      ...Object.values(histories).map((h: any) => (h as any[]).length),
      1
    );

    const data: Record<string, any>[] = [];
    for (let gw = 1; gw <= maxGW; gw++) {
      const row: Record<string, any> = { gw: `GW${gw}` };
      for (const team of standings) {
        const teamHistory = histories[team.entry] || [];
        const gwEntry = teamHistory.find((h: any) => h.event === gw);
        row[team.entry_name] = gwEntry?.points ?? null;
      }
      data.push(row);
    }
    return data;
  }, [standings, histories]);

  const chartLegend = (
    <div className="flex items-center gap-2 flex-wrap">
      {standings.slice(0, 4).map((team: any, i: number) => (
        <div key={team.entry} className="flex items-center gap-1">
          <div className="w-1.5 h-1.5" style={{ backgroundColor: LINE_COLORS[i % LINE_COLORS.length] }} />
          <span className="text-[8px] font-mono text-muted-foreground">{team.entry_name.split(' ')[0]}</span>
        </div>
      ))}
      {standings.length > 4 && <span className="text-[8px] font-mono text-muted-foreground">+{standings.length - 4}</span>}
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-background border-t border-border overflow-hidden">
      <div className="p-3 border-b border-border bg-background flex justify-between items-center">
        <LeagueSelector
          leagues={leagues}
          activeLeagueId={activeLeagueId}
          leagueName={leagueInfo?.name || "Mini-League"}
          onSelect={(id) => { setSelectedLeagueId(id); localStorage.setItem("bespoke-mini-league-id", String(id)); }}
        />
        <div className="flex items-center border border-border">
          <button
            data-testid="button-mini-league-table"
            className={cn("px-2 py-1 text-[10px] font-mono uppercase flex items-center gap-1 transition-colors", view === "table" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
            onClick={() => setView("table")}
          >
            <List className="w-3 h-3" />
            Table
          </button>
          <button
            data-testid="button-mini-league-chart"
            className={cn("px-2 py-1 text-[10px] font-mono uppercase flex items-center gap-1 transition-colors", view === "chart" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
            onClick={() => setView("chart")}
          >
            <BarChart3 className="w-3 h-3" />
            Chart
          </button>
        </div>
      </div>

      {isLoading && (
        <div className="flex-1 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="w-3 h-3 animate-spin" />
          <span className="text-[10px] font-mono">Loading league...</span>
        </div>
      )}

      {!isLoading && view === "table" && (
        <>
          <div className="grid border-b border-border bg-secondary/10 text-[9px] font-mono text-muted-foreground uppercase tracking-wider" style={{ gridTemplateColumns: '28px 1fr 36px 48px 52px 48px' }}>
            <div className="h-5 flex items-center justify-center border-r border-border">#</div>
            <div className="h-5 flex items-center px-2 border-r border-border">Team</div>
            <div className="h-5 flex items-center justify-end px-1.5 border-r border-border">GW</div>
            <div className="h-5 flex items-center justify-end px-1.5 border-r border-border">Tot</div>
            <div className="h-5 flex items-center justify-end px-1.5 border-r border-border">OR</div>
            <div className="h-5 flex items-center justify-end px-2">Win%</div>
          </div>

          <ScrollArea className="flex-1 custom-scrollbar bg-background">
            {standings.map((team: any, i: number) => {
              const winProb = lastGWProbs[team.entry_name] || 0;
              return (
                <div key={team.entry} data-testid={`row-mini-league-${team.rank}`} className="grid border-b border-border items-center hover:bg-secondary/5 transition-colors cursor-pointer" style={{ gridTemplateColumns: '28px 1fr 36px 48px 52px 48px' }}>
                  <div className="flex items-center justify-center py-1.5 border-r border-border">
                    <span className={cn("text-[10px] font-mono font-bold tabular-nums", team.rank === 1 ? "text-foreground" : "text-muted-foreground")}>{team.rank}</span>
                  </div>
                  <div className="flex flex-col overflow-hidden px-2 py-1 border-r border-border">
                    <span className="text-[10px] font-bold text-foreground truncate" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{team.entry_name}</span>
                    <span className="text-[8px] text-muted-foreground/60 truncate font-mono">{team.player_name}</span>
                  </div>
                  <div className="text-right font-mono text-[10px] text-foreground/80 px-1.5 py-1.5 border-r border-border tabular-nums">{team.event_total}</div>
                  <div className="text-right font-mono text-[10px] font-bold text-foreground px-1.5 py-1.5 border-r border-border tabular-nums">{team.total}</div>
                  <div className="text-right font-mono text-[9px] text-muted-foreground px-1.5 py-1.5 border-r border-border tabular-nums">{team.overall_rank ? formatRank(team.overall_rank) : "—"}</div>
                  <div className="flex items-center justify-end px-2 py-1.5">
                    <span className="text-[9px] font-mono font-bold tabular-nums" style={{ color: LINE_COLORS[i % LINE_COLORS.length] }}>{winProb.toFixed(1)}%</span>
                  </div>
                </div>
              );
            })}
          </ScrollArea>
        </>
      )}

      {!isLoading && view === "chart" && (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-3 py-2 border-b border-border bg-secondary/10 flex items-center justify-between gap-2">
            <div className="flex items-center border border-border shrink-0">
              <button
                data-testid="button-chart-winprob"
                className={cn("px-2 py-0.5 text-[9px] font-mono uppercase transition-colors", chartType === "winprob" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
                onClick={() => setChartType("winprob")}
              >
                Win %
              </button>
              <button
                data-testid="button-chart-gwpoints"
                className={cn("px-2 py-0.5 text-[9px] font-mono uppercase transition-colors", chartType === "gwpoints" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
                onClick={() => setChartType("gwpoints")}
              >
                GW Pts
              </button>
            </div>
            {chartLegend}
          </div>

          {chartType === "winprob" && winProbData.length > 0 && (
            <div className="px-1 pt-3 pb-1" style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={winProbData} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={true} horizontal={true} strokeDasharray="" />
                  <XAxis
                    dataKey="gw"
                    tick={{ fontSize: 8, fill: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-mono)' }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                    tickLine={false}
                    interval={3}
                    height={22}
                  />
                  <YAxis
                    tick={{ fontSize: 8, fill: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-mono)' }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                    tickLine={false}
                    width={28}
                    tickFormatter={(value) => `${value}%`}
                    domain={['dataMin - 1', 'dataMax + 1']}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'rgba(0,0,0,0.92)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '0px',
                      fontSize: '9px',
                      fontFamily: 'var(--font-mono)',
                      padding: '6px 8px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                    }}
                    labelStyle={{ fontWeight: '600', marginBottom: '4px', color: 'rgba(255,255,255,0.7)', fontSize: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                    itemStyle={{ padding: '1px 0', color: 'rgba(255,255,255,0.8)' }}
                    formatter={(value: number, name: string) => [`${value.toFixed(1)}%`, name]}
                    separator=" "
                    itemSorter={(item: any) => -(item.value || 0)}
                  />
                  {standings.map((team: any, i: number) => (
                    <Line
                      key={team.entry}
                      type="linear"
                      dataKey={team.entry_name}
                      stroke={LINE_COLORS[i % LINE_COLORS.length]}
                      strokeWidth={i === 0 ? 1.5 : 0.8}
                      dot={false}
                      activeDot={{ r: 2, strokeWidth: 0, fill: LINE_COLORS[i % LINE_COLORS.length] }}
                      name={team.entry_name}
                      opacity={i < 3 ? 0.9 : i < 6 ? 0.5 : 0.25}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {chartType === "gwpoints" && gwPointsData.length > 0 && (
            <div className="px-1 pt-3 pb-1" style={{ height: 280 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={gwPointsData} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={true} horizontal={true} strokeDasharray="" />
                  <XAxis
                    dataKey="gw"
                    tick={{ fontSize: 8, fill: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-mono)' }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                    tickLine={false}
                    interval={3}
                    height={22}
                  />
                  <YAxis
                    tick={{ fontSize: 8, fill: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-mono)' }}
                    axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                    tickLine={false}
                    width={28}
                    domain={['dataMin - 5', 'dataMax + 5']}
                  />
                  <Tooltip
                    contentStyle={{
                      background: 'rgba(0,0,0,0.92)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: '0px',
                      fontSize: '9px',
                      fontFamily: 'var(--font-mono)',
                      padding: '6px 8px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                    }}
                    labelStyle={{ fontWeight: '600', marginBottom: '4px', color: 'rgba(255,255,255,0.7)', fontSize: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                    itemStyle={{ padding: '1px 0', color: 'rgba(255,255,255,0.8)' }}
                    formatter={(value: number, name: string) => [`${value}`, name]}
                    separator=" "
                    itemSorter={(item: any) => -(item.value || 0)}
                  />
                  {standings.map((team: any, i: number) => (
                    <Line
                      key={team.entry}
                      type="linear"
                      dataKey={team.entry_name}
                      stroke={LINE_COLORS[i % LINE_COLORS.length]}
                      strokeWidth={i === 0 ? 1.5 : 0.8}
                      dot={false}
                      activeDot={{ r: 2, strokeWidth: 0, fill: LINE_COLORS[i % LINE_COLORS.length] }}
                      name={team.entry_name}
                      opacity={i < 3 ? 0.9 : i < 6 ? 0.5 : 0.25}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          {chartType === "winprob" && winProbData.length === 0 && (
            <div className="flex-1 flex items-center justify-center text-muted-foreground text-[10px] font-mono">No win probability data available</div>
          )}
          {chartType === "gwpoints" && gwPointsData.length === 0 && (
            <div className="flex-1 flex items-center justify-center text-muted-foreground text-[10px] font-mono">No GW points data available</div>
          )}
        </div>
      )}
    </div>
  );
}
