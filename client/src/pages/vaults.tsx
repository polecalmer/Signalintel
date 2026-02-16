import React, { useState, useEffect, useMemo } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import {
  Trophy,
  Users,
  Crown,
  Download,
  Loader2,
  ChevronRight,
  ArrowLeft,
  BarChart2,
  List,
  AlertTriangle,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { useUserProfile } from "@/hooks/use-user-profile";

const LINE_COLORS = [
  "#00d4aa", "#4a9eff", "#ff9f43", "#a78bfa", "#ff6b6b",
  "#48dbfb", "#f368e0", "#7bed9f", "#ff7f50", "#778beb",
  "#55efc4", "#fd79a8", "#c56cf0",
];

const TEAM_ID_KEY = "bespoke-fpl-team-id";

function formatRank(rank: number): string {
  if (rank >= 1000000) return (rank / 1000000).toFixed(1) + "M";
  if (rank >= 1000) return (rank / 1000).toFixed(0) + "k";
  return rank.toString();
}

interface LeagueInfo {
  id: number;
  name: string;
  rank?: number;
}

function LeagueListView({ leagues, isLoading, onSelect }: {
  leagues: LeagueInfo[];
  isLoading: boolean;
  onSelect: (league: LeagueInfo) => void;
}) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full gap-2 text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span className="text-sm font-mono">Loading your leagues...</span>
      </div>
    );
  }

  if (leagues.length === 0) {
    return (
      <div className="flex items-center justify-center h-full gap-2 text-muted-foreground">
        <AlertTriangle className="w-4 h-4" />
        <span className="text-sm font-mono">No leagues found. Log in with your Team ID on the Terminal page first.</span>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto custom-scrollbar">
      <div className="grid border-b border-border bg-secondary/10 sticky top-0 z-10 text-[9px] text-muted-foreground font-medium uppercase tracking-wider font-mono" style={{ gridTemplateColumns: '48px 1fr 120px 48px' }}>
        <div className="h-7 flex items-center justify-center border-r border-border">#</div>
        <div className="h-7 flex items-center px-4 border-r border-border">League Name</div>
        <div className="h-7 flex items-center justify-end px-4 border-r border-border">Your Rank</div>
        <div className="h-7 flex items-center justify-center"></div>
      </div>
      {leagues.map((league, i) => (
        <div
          key={league.id}
          data-testid={`row-league-list-${league.id}`}
          onClick={() => onSelect(league)}
          className="grid border-b border-border hover:bg-secondary/10 transition-colors cursor-pointer group text-[12px] font-mono"
          style={{ gridTemplateColumns: '48px 1fr 120px 48px' }}
        >
          <div className="flex items-center justify-center px-1 py-3 border-r border-border">
            <span className="text-muted-foreground font-bold tabular-nums">{i + 1}</span>
          </div>
          <div className="flex items-center px-4 py-3 border-r border-border overflow-hidden gap-3">
            <div className="p-1.5 bg-secondary/50 border border-border group-hover:bg-foreground group-hover:text-background transition-colors">
              <Trophy className="w-3.5 h-3.5" />
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="font-semibold text-foreground truncate group-hover:text-primary transition-colors" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{league.name}</span>
              <span className="text-[9px] text-muted-foreground font-mono">ID: {league.id}</span>
            </div>
          </div>
          <div className="flex items-center justify-end px-4 py-3 border-r border-border">
            {league.rank ? (
              <span className="tabular-nums text-foreground font-medium">{formatRank(league.rank)}</span>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </div>
          <div className="flex items-center justify-center py-3">
            <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
          </div>
        </div>
      ))}
    </div>
  );
}

function LeagueDetailView({ league, onBack }: {
  league: LeagueInfo;
  onBack: () => void;
}) {
  const [detailTab, setDetailTab] = useState("Overview");
  const [analyticsChart, setAnalyticsChart] = useState<"winprob" | "gwpoints">("winprob");
  const [hiddenTeams, setHiddenTeams] = useState<Set<number>>(new Set());
  const { toast } = useToast();

  const { data: leagueData, isLoading, error } = useQuery<any>({
    queryKey: ["/api/fpl/league/" + league.id],
  });

  const standings = leagueData?.standings || [];
  const winProbData = leagueData?.win_probabilities || [];
  const histories: Record<number, any[]> = leagueData?.histories || {};
  const leagueInfo = leagueData?.league;

  const estSorted = [...standings].sort((a: any, b: any) => (b.est_total ?? b.total) - (a.est_total ?? a.total));
  const estLeader = estSorted[0];
  const estLeaderTotal = estLeader?.est_total ?? estLeader?.total ?? 0;
  const avgEstTotal = standings.length > 0 ? Math.round(standings.reduce((a: number, s: any) => a + (s.est_total ?? s.total), 0) / standings.length) : 0;
  const leaderTotal = standings[0]?.total || 0;
  const currentGW = winProbData.length;
  const lastGWProbs = winProbData.length > 0 ? winProbData[winProbData.length - 1] : {};
  const estLastTotal = estSorted.length > 0 ? (estSorted[estSorted.length - 1]?.est_total ?? estSorted[estSorted.length - 1]?.total ?? 0) : 0;

  const gwPointsData = useMemo(() => {
    if (!standings.length || !Object.keys(histories).length) return [];
    const maxGW = Math.max(...Object.values(histories).map((h: any[]) => h.length), 1);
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

  const kpiData = [
    { label: "League", value: leagueInfo?.name || league.name, change: `${standings.length} managers` },
    { label: "Est. Leader", value: estLeader?.entry_name || "--", change: `${estLeaderTotal} pts (est)` },
    { label: "Avg Est. Total", value: avgEstTotal.toString(), change: `GW ${currentGW}` },
    { label: "Est. Spread", value: standings.length > 0 ? `${estLeaderTotal - estLastTotal}` : "--", change: "1st to last" },
  ];

  return (
    <>
      <div className="h-9 border-b border-border flex items-center justify-between px-3 bg-background shrink-0">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            data-testid="button-back-to-leagues"
            onClick={onBack}
            className="h-7 px-2 rounded-none text-muted-foreground hover:text-foreground hover:bg-secondary"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> All Leagues
          </Button>
          <div className="h-4 w-px bg-border" />
          <div className="p-1 bg-secondary border border-border">
            <Trophy className="w-3.5 h-3.5 text-foreground" />
          </div>
          <div>
            <h1 className="text-xs font-semibold text-foreground uppercase tracking-wider" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{league.name}</h1>
            <p className="text-[9px] text-muted-foreground font-mono uppercase">FPL League #{league.id} — Live Data</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-7 text-xs font-medium border-border hover:bg-secondary text-muted-foreground font-mono uppercase rounded-none" onClick={() => {
            if (!standings.length) return;
            const headers = ["Rank","Team","Manager","GW Pts","Total Pts","Overall Rank","Hits","GW Transfers","Win Prob %"];
            const rows = standings.map((r: any) => [r.rank, r.entry_name, r.player_name, r.event_total, r.total, r.overall_rank || "", r.total_hits, r.gw_transfers, lastGWProbs[r.entry_name] || 0].join(","));
            const csv = [headers.join(","), ...rows].join("\n");
            const blob = new Blob([csv], { type: "text/csv" });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = `league-${league.id}-standings.csv`;
            a.click();
            URL.revokeObjectURL(url);
            toast({ title: "Export Complete", description: `Downloaded standings as CSV.` });
          }}>
            <Download className="w-3 h-3 mr-2" /> Export
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-4 border-b border-border bg-secondary/10 divide-x divide-border shrink-0">
        {kpiData.map((stat, i) => (
          <div key={i} className="px-3 py-1.5 flex flex-col">
            <span className="text-[9px] uppercase tracking-wider text-muted-foreground font-medium font-mono">{stat.label}</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-medium text-foreground tracking-tight" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{stat.value}</span>
              <span className="text-[9px] font-mono text-muted-foreground">{stat.change}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 flex flex-col bg-background min-w-0">
          <div className="h-8 border-b border-border flex items-center justify-between px-3 bg-background">
            <div className="flex items-center gap-3">
              <h2 className="text-xs font-bold text-foreground flex items-center gap-2 uppercase tracking-wider" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                {leagueInfo?.name || league.name}
                <span className="text-[9px] font-normal text-muted-foreground font-mono px-1 py-0.5 bg-secondary border border-border">ID: {league.id}</span>
              </h2>
              <div className="h-3 w-px bg-border" />
              <div className="flex gap-3 text-[10px] font-mono">
                <span className="text-muted-foreground">Managers: <span className="text-foreground">{standings.length}</span></span>
                <span className="text-muted-foreground">GW: <span className="text-foreground">{currentGW}</span></span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {["Overview", "Analytics"].map(tab => (
                <button
                  key={tab}
                  data-testid={`button-detail-${tab.toLowerCase()}`}
                  onClick={() => setDetailTab(tab)}
                  className={cn(
                    "px-2 py-1 text-[10px] font-medium rounded-none font-mono uppercase transition-colors",
                    detailTab === tab ? "bg-foreground text-background border border-foreground" : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                  )}
                >{tab}</button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-auto custom-scrollbar">
            {isLoading && (
              <div className="flex items-center justify-center h-full gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm font-mono">Loading FPL data...</span>
              </div>
            )}
            {error && (
              <div className="flex items-center justify-center h-full text-rose-500 text-sm font-mono">
                Failed to load league data. Please try again.
              </div>
            )}
            {detailTab === "Analytics" && !isLoading && standings.length > 0 && (
              <div className="p-6 space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono mb-4">Performance Analytics — {leagueInfo?.name || league.name}</div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-background border border-border p-4">
                    <div className="text-[10px] text-muted-foreground uppercase font-mono mb-1">Avg GW Points</div>
                    <div className="text-xl font-medium text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{standings.length > 0 && currentGW > 0 ? (avgEstTotal / currentGW).toFixed(1) : "--"}</div>
                    <div className="text-[10px] text-muted-foreground font-mono">per gameweek avg</div>
                  </div>
                  <div className="bg-background border border-border p-4">
                    <div className="text-[10px] text-muted-foreground uppercase font-mono mb-1">Leader PPG</div>
                    <div className="text-xl font-medium text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{currentGW > 0 ? (estLeaderTotal / currentGW).toFixed(1) : "--"}</div>
                    <div className="text-[10px] text-emerald-600 font-mono">{estLeader?.entry_name}</div>
                  </div>
                  <div className="bg-background border border-border p-4">
                    <div className="text-[10px] text-muted-foreground uppercase font-mono mb-1">Competitiveness</div>
                    <div className="text-xl font-medium text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{standings.length > 1 && estLeaderTotal > 0 ? Math.round((estLastTotal / estLeaderTotal) * 100) : 100}%</div>
                    <div className="text-[10px] text-muted-foreground font-mono">last/first ratio</div>
                  </div>
                </div>
                {(() => {
                  const heatmap: Record<number, any[]> = leagueData?.squad_heatmap || {};

                  function getHeatBg(pts: number, mins: number): string {
                    if (mins === 0) return "rgba(255,255,255,0.03)";
                    if (pts <= 1) return "rgba(255,255,255,0.06)";
                    if (pts <= 3) return "rgba(0,212,170,0.15)";
                    if (pts <= 5) return "rgba(0,212,170,0.30)";
                    if (pts <= 8) return "rgba(0,212,170,0.50)";
                    if (pts <= 12) return "rgba(0,212,170,0.70)";
                    return "rgba(0,212,170,0.90)";
                  }

                  function getHeatText(pts: number, mins: number): string {
                    if (mins === 0) return "rgba(255,255,255,0.2)";
                    if (pts <= 1) return "rgba(255,255,255,0.35)";
                    if (pts <= 5) return "rgba(255,255,255,0.7)";
                    return "rgba(255,255,255,0.95)";
                  }

                  return (
                    <div className="bg-background border border-border flex flex-col">
                      <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-secondary/10">
                        <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider font-bold">Squad Heatmap — Live GW</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[8px] font-mono text-muted-foreground/50">PTS:</span>
                          {[
                            { label: "0", bg: "rgba(255,255,255,0.03)" },
                            { label: "1-3", bg: "rgba(0,212,170,0.15)" },
                            { label: "4-5", bg: "rgba(0,212,170,0.30)" },
                            { label: "6+", bg: "rgba(0,212,170,0.50)" },
                            { label: "9+", bg: "rgba(0,212,170,0.70)" },
                            { label: "13+", bg: "rgba(0,212,170,0.90)" },
                          ].map((item) => (
                            <div key={item.label} className="flex items-center gap-0.5">
                              <div className="w-2 h-2" style={{ backgroundColor: item.bg }} />
                              <span className="text-[7px] font-mono text-muted-foreground/40">{item.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="divide-y divide-border/30">
                        {standings.map((team: any, teamIdx: number) => {
                          const picks: any[] = heatmap[team.entry] || [];
                          const teamTotal = picks.reduce((s: number, p: any) => s + p.total, 0);
                          return (
                            <div key={team.entry} data-testid={`heatmap-row-${team.entry}`} className="hover:bg-secondary/5 transition-colors">
                              <div className="flex items-center justify-between px-4 py-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-[9px] font-mono text-muted-foreground tabular-nums w-4 shrink-0">{team.rank}</span>
                                  <span className="text-[10px] font-bold text-foreground truncate" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{team.entry_name}</span>
                                </div>
                                <span className="text-[10px] font-mono font-bold tabular-nums shrink-0" style={{ color: LINE_COLORS[teamIdx % LINE_COLORS.length] }}>
                                  {picks.length > 0 ? `${teamTotal}` : `${team.event_total}`} pts
                                </span>
                              </div>
                              {picks.length > 0 ? (
                                <div className="px-4 pb-2">
                                  <div className="grid gap-[2px]" style={{ gridTemplateColumns: `repeat(${Math.min(picks.length, 11)}, 1fr)` }}>
                                    {picks.map((pick: any, idx: number) => (
                                      <div
                                        key={idx}
                                        data-testid={`heatmap-cell-${team.entry}-${idx}`}
                                        className={cn(
                                          "flex flex-col items-center justify-center py-1 px-0.5 transition-all",
                                          pick.total > 5 && "ring-1 ring-[#00d4aa]/40"
                                        )}
                                        style={{ backgroundColor: getHeatBg(pick.total, pick.minutes) }}
                                        title={`${pick.web_name}${pick.is_captain ? " (C)" : ""}: ${pick.live_points} pts${pick.est_bonus > 0 ? ` + ${pick.est_bonus} est. bonus` : ""}${pick.multiplier > 1 ? ` ×${pick.multiplier}` : ""}${pick.minutes === 0 ? " — Not played" : ""}`}
                                      >
                                        <span
                                          className="text-[7px] font-mono truncate w-full text-center leading-tight"
                                          style={{ color: getHeatText(pick.total, pick.minutes) }}
                                        >
                                          {pick.web_name}{pick.is_captain ? "*" : ""}
                                        </span>
                                        <span
                                          className="text-[9px] font-mono font-bold tabular-nums leading-none mt-0.5"
                                          style={{ color: getHeatText(pick.total, pick.minutes) }}
                                        >
                                          {pick.total}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <div className="px-4 pb-2 text-[9px] font-mono text-muted-foreground/50">No squad data</div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {(winProbData.length > 0 || gwPointsData.length > 0) && (
                  <div className="bg-background border border-border flex flex-col">
                    <div className="px-4 py-3 border-b border-border flex items-center justify-between bg-secondary/10">
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider font-bold">
                          {analyticsChart === "winprob" ? "Implied Win Probability by Gameweek" : "GW Points by Gameweek"}
                        </span>
                        <div className="flex items-center border border-border">
                          <button
                            data-testid="button-vaults-chart-winprob"
                            className={`px-2 py-0.5 text-[9px] font-mono uppercase transition-colors ${analyticsChart === "winprob" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
                            onClick={() => setAnalyticsChart("winprob")}
                          >
                            Win %
                          </button>
                          <button
                            data-testid="button-vaults-chart-gwpoints"
                            className={`px-2 py-0.5 text-[9px] font-mono uppercase transition-colors ${analyticsChart === "gwpoints" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
                            onClick={() => setAnalyticsChart("gwpoints")}
                          >
                            GW Pts
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-wrap max-h-[72px] overflow-y-auto custom-scrollbar">
                        {standings.map((team: any, i: number) => {
                          const isHidden = hiddenTeams.has(team.entry);
                          return (
                            <button
                              key={team.entry}
                              data-testid={`button-toggle-team-${team.entry}`}
                              onClick={() => {
                                setHiddenTeams(prev => {
                                  const next = new Set(prev);
                                  if (next.has(team.entry)) next.delete(team.entry);
                                  else next.add(team.entry);
                                  return next;
                                });
                              }}
                              className={cn(
                                "flex items-center gap-1 px-1.5 py-0.5 border transition-all",
                                isHidden
                                  ? "border-border/30 opacity-30 hover:opacity-60"
                                  : "border-border hover:bg-secondary/20"
                              )}
                            >
                              <div
                                className="w-2 h-2 shrink-0"
                                data-testid={`swatch-team-${team.entry}`}
                                style={{ backgroundColor: isHidden ? "transparent" : LINE_COLORS[i % LINE_COLORS.length], border: isHidden ? `1px solid ${LINE_COLORS[i % LINE_COLORS.length]}` : "none" }}
                              />
                              <span data-testid={`text-team-${team.entry}`} className={cn("text-[9px] font-mono", isHidden ? "text-muted-foreground line-through" : "text-muted-foreground")}>{team.entry_name}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="p-4" style={{ height: 520 }}>
                      {analyticsChart === "winprob" && winProbData.length > 0 && (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={winProbData} margin={{ top: 10, right: 20, left: 5, bottom: 5 }}>
                            <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={true} horizontal={true} strokeDasharray="" />
                            <XAxis
                              dataKey="gw"
                              tick={{ fontSize: 9, fill: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-mono)' }}
                              axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                              tickLine={false}
                              interval={1}
                              height={25}
                            />
                            <YAxis
                              tick={{ fontSize: 9, fill: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-mono)' }}
                              axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                              tickLine={false}
                              width={35}
                              tickFormatter={(value) => `${value}%`}
                              domain={['dataMin - 1', 'dataMax + 1']}
                            />
                            <Tooltip
                              contentStyle={{
                                background: 'rgba(0,0,0,0.92)',
                                border: '1px solid rgba(255,255,255,0.12)',
                                borderRadius: '0px',
                                fontSize: '10px',
                                fontFamily: 'var(--font-mono)',
                                padding: '8px 10px',
                                maxHeight: '300px',
                                overflowY: 'auto',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                              }}
                              labelStyle={{ fontWeight: '600', marginBottom: '4px', color: 'rgba(255,255,255,0.7)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                              itemStyle={{ padding: '1px 0', color: 'rgba(255,255,255,0.8)' }}
                              formatter={(value: number, name: string) => [`${value.toFixed(1)}%`, name]}
                              separator=" "
                              itemSorter={(item: any) => -(item.value || 0)}
                            />
                            {standings.filter((team: any) => !hiddenTeams.has(team.entry)).map((team: any) => {
                              const i = standings.findIndex((s: any) => s.entry === team.entry);
                              return (
                                <Line
                                  key={team.entry}
                                  type="linear"
                                  dataKey={team.entry_name}
                                  stroke={LINE_COLORS[i % LINE_COLORS.length]}
                                  strokeWidth={i === 0 ? 1.5 : 0.8}
                                  dot={false}
                                  activeDot={{ r: 2.5, strokeWidth: 0, fill: LINE_COLORS[i % LINE_COLORS.length] }}
                                  name={team.entry_name}
                                  opacity={i < 3 ? 0.9 : i < 6 ? 0.5 : 0.25}
                                />
                              );
                            })}
                          </LineChart>
                        </ResponsiveContainer>
                      )}
                      {analyticsChart === "gwpoints" && gwPointsData.length > 0 && (
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={gwPointsData} margin={{ top: 10, right: 15, left: 0, bottom: 5 }}>
                            <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={true} horizontal={true} strokeDasharray="" />
                            <XAxis
                              dataKey="gw"
                              tick={{ fontSize: 9, fill: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-mono)' }}
                              axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                              tickLine={false}
                              interval={1}
                              height={25}
                            />
                            <YAxis
                              tick={{ fontSize: 9, fill: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-mono)' }}
                              axisLine={{ stroke: 'rgba(255,255,255,0.08)' }}
                              tickLine={false}
                              width={35}
                              domain={['dataMin - 5', 'dataMax + 5']}
                            />
                            <Tooltip
                              contentStyle={{
                                background: 'rgba(0,0,0,0.92)',
                                border: '1px solid rgba(255,255,255,0.12)',
                                borderRadius: '0px',
                                fontSize: '10px',
                                fontFamily: 'var(--font-mono)',
                                padding: '8px 10px',
                                maxHeight: '300px',
                                overflowY: 'auto',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                              }}
                              labelStyle={{ fontWeight: '600', marginBottom: '4px', color: 'rgba(255,255,255,0.7)', fontSize: '9px', textTransform: 'uppercase', letterSpacing: '0.05em' }}
                              itemStyle={{ padding: '1px 0', color: 'rgba(255,255,255,0.8)' }}
                              formatter={(value: number, name: string) => [`${value}`, name]}
                              separator=" "
                              itemSorter={(item: any) => -(item.value || 0)}
                            />
                            {standings.filter((team: any) => !hiddenTeams.has(team.entry)).map((team: any) => {
                              const i = standings.findIndex((s: any) => s.entry === team.entry);
                              return (
                                <Line
                                  key={team.entry}
                                  type="linear"
                                  dataKey={team.entry_name}
                                  stroke={LINE_COLORS[i % LINE_COLORS.length]}
                                  strokeWidth={i === 0 ? 1.5 : 0.8}
                                  dot={false}
                                  activeDot={{ r: 2.5, strokeWidth: 0, fill: LINE_COLORS[i % LINE_COLORS.length] }}
                                  name={team.entry_name}
                                  opacity={i < 3 ? 0.9 : i < 6 ? 0.5 : 0.25}
                                  connectNulls
                                />
                              );
                            })}
                          </LineChart>
                        </ResponsiveContainer>
                      )}
                      {analyticsChart === "winprob" && winProbData.length === 0 && (
                        <div className="h-full flex items-center justify-center text-muted-foreground text-[10px] font-mono">No win probability data available</div>
                      )}
                      {analyticsChart === "gwpoints" && gwPointsData.length === 0 && (
                        <div className="h-full flex items-center justify-center text-muted-foreground text-[10px] font-mono">No GW points data available</div>
                      )}
                    </div>
                  </div>
                )}

                {(() => {
                  const chipNames: Record<string, string> = { wildcard: "Wildcard", freehit: "Free Hit", bboost: "Bench Boost", "3xc": "Triple Captain" };
                  const chipKeys = ["wildcard", "freehit", "bboost", "3xc"];
                  const allChips: Record<number, any[]> = leagueData?.chips || {};
                  return (
                    <div className="bg-background border border-border">
                      <div className="px-4 py-2 border-b border-border flex items-center gap-2">
                        <Zap className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground font-mono">Chip Usage</span>
                      </div>
                      <div className="grid bg-secondary/10 border-b border-border text-[9px] text-muted-foreground font-medium uppercase tracking-wider font-mono" style={{ gridTemplateColumns: '1fr 100px 100px 100px 100px' }}>
                        <div className="h-6 flex items-center px-3 border-r border-border">Team</div>
                        {chipKeys.map(ck => (
                          <div key={ck} className="h-6 flex items-center justify-center border-r border-border last:border-r-0">{chipNames[ck]}</div>
                        ))}
                      </div>
                      {standings.map((s: any) => {
                        const entryChips = allChips[s.entry] || [];
                        return (
                          <div key={s.entry} data-testid={`row-chip-${s.entry}`} className="grid border-b border-border hover:bg-secondary/5 transition-colors text-[11px] font-mono last:border-b-0" style={{ gridTemplateColumns: '1fr 100px 100px 100px 100px' }}>
                            <div className="flex items-center px-3 py-1.5 border-r border-border overflow-hidden">
                              <span className="font-semibold text-foreground truncate">{s.entry_name}</span>
                            </div>
                            {chipKeys.map(ck => {
                              const used = entryChips.find((c: any) => c.name === ck);
                              return (
                                <div key={ck} className="flex items-center justify-center py-1.5 border-r border-border last:border-r-0">
                                  {used ? (
                                    <span className="text-emerald-500 text-[10px]">GW{used.event}</span>
                                  ) : (
                                    <span className="text-muted-foreground/40">—</span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </div>
            )}
            {detailTab === "Overview" && !isLoading && standings.length > 0 && (() => {
              const chipLabels: Record<string, string> = { wildcard: "WC", freehit: "FH", bboost: "BB", "3xc": "TC" };
              const sorted = [...standings].sort((a: any, b: any) => {
                const aTotal = a.est_total ?? a.total;
                const bTotal = b.est_total ?? b.total;
                return bTotal - aTotal;
              });
              const topEstTotal = sorted[0]?.est_total ?? sorted[0]?.total ?? 0;
              return (
              <div className="w-full">
                <div className="grid border-b border-border bg-secondary/10 sticky top-0 z-10 text-[9px] text-muted-foreground font-medium uppercase tracking-wider font-mono" style={{ gridTemplateColumns: '40px 1fr 70px 80px 56px 72px 56px 48px 100px' }}>
                  <div className="h-6 flex items-center justify-center border-r border-border">#</div>
                  <div className="h-6 flex items-center px-3 border-r border-border">Team / Manager</div>
                  <div className="h-6 flex items-center justify-end px-3 border-r border-border">Est GW</div>
                  <div className="h-6 flex items-center justify-end px-3 border-r border-border">Est Total</div>
                  <div className="h-6 flex items-center justify-end px-3 border-r border-border">Gap</div>
                  <div className="h-6 flex items-center justify-end px-3 border-r border-border">OR</div>
                  <div className="h-6 flex items-center justify-end px-3 border-r border-border">Hits</div>
                  <div className="h-6 flex items-center justify-end px-3 border-r border-border">TF</div>
                  <div className="h-6 flex items-center justify-end px-3">Win Prob</div>
                </div>
                {sorted.map((row: any, i: number) => {
                  const estTotal = row.est_total ?? row.total;
                  const estGW = row.est_gw_points ?? row.event_total;
                  const gap = estTotal - topEstTotal;
                  const rankMove = row.rank - (row.est_rank || row.rank);
                  const winProb = lastGWProbs[row.entry_name] || 0;
                  const maxProb = Math.max(...Object.values(lastGWProbs).map((v: any) => Number(v) || 0), 1);
                  return (
                    <div key={row.entry} data-testid={`row-league-${i + 1}`} className="grid border-b border-border hover:bg-secondary/5 transition-colors text-[11px] font-mono" style={{ gridTemplateColumns: '40px 1fr 70px 80px 56px 72px 56px 48px 100px' }}>
                      <div className="flex items-center justify-center px-1 py-1.5 border-r border-border">
                        <span className={cn("font-bold tabular-nums", i === 0 ? "text-foreground" : "text-muted-foreground")}>{i + 1}</span>
                      </div>
                      <div className="flex items-center px-3 py-1.5 border-r border-border overflow-hidden gap-1.5">
                        <span className="font-semibold text-foreground text-[11px] truncate">{row.entry_name}</span>
                        {rankMove > 0 && <span className="text-[8px] text-emerald-500 shrink-0">+{rankMove}</span>}
                        {rankMove < 0 && <span className="text-[8px] text-rose-500 shrink-0">{rankMove}</span>}
                        {row.active_chip && <span className="text-[8px] px-1 py-0.5 bg-amber-500/20 text-amber-500 border border-amber-500/30 shrink-0">{chipLabels[row.active_chip] || row.active_chip}</span>}
                        <span className="text-[9px] text-muted-foreground/60 font-mono ml-auto truncate shrink-0">{row.player_name}</span>
                      </div>
                      <div className="flex items-center justify-end px-3 py-1.5 border-r border-border tabular-nums" title={row.est_bonus > 0 || row.auto_sub_points > 0 ? `Est bonus: +${row.est_bonus}, Auto-subs: +${row.auto_sub_points}` : undefined}>
                        <span className="text-foreground">{estGW}</span>
                        {(row.est_bonus > 0 || row.auto_sub_points > 0) && <span className="text-[8px] text-emerald-500 ml-0.5">*</span>}
                      </div>
                      <div className="flex items-center justify-end px-3 py-1.5 border-r border-border tabular-nums font-bold text-foreground">{estTotal}</div>
                      <div className={cn("flex items-center justify-end px-3 py-1.5 border-r border-border tabular-nums", gap === 0 ? "text-muted-foreground" : "text-rose-600 font-medium")}>{gap === 0 ? "—" : gap}</div>
                      <div className="flex items-center justify-end px-3 py-1.5 border-r border-border tabular-nums text-muted-foreground text-[10px]">{row.overall_rank ? formatRank(row.overall_rank) : "—"}</div>
                      <div className={cn("flex items-center justify-end px-3 py-1.5 border-r border-border tabular-nums", row.total_hits > 0 ? "text-rose-500" : "text-muted-foreground")}>{row.total_hits > 0 ? `-${row.total_hits}` : "0"}</div>
                      <div className="flex items-center justify-end px-3 py-1.5 border-r border-border tabular-nums text-muted-foreground">{row.gw_transfers}</div>
                      <div className="flex items-center justify-end px-3 py-1.5 gap-2">
                        <div className="w-8 h-1 bg-secondary/20 overflow-hidden shrink-0">
                          <div className="h-full" style={{ width: `${(winProb / maxProb) * 100}%`, backgroundColor: LINE_COLORS[i % LINE_COLORS.length] }} />
                        </div>
                        <span className="font-bold tabular-nums text-[10px] font-mono" style={{ color: LINE_COLORS[i % LINE_COLORS.length], width: 40, textAlign: 'right', display: 'inline-block' }}>{winProb.toFixed(1)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
              );
            })()}
          </div>
        </div>
      </div>
    </>
  );
}

export default function Vaults() {
  const [selectedLeague, setSelectedLeague] = useState<LeagueInfo | null>(null);
  const { teamId: linkedTeamId, profileLoading } = useUserProfile();
  const [teamId, setTeamId] = useState<number | null>(null);

  useEffect(() => {
    if (linkedTeamId) {
      setTeamId(linkedTeamId);
      localStorage.setItem(TEAM_ID_KEY, String(linkedTeamId));
      return;
    }
    const stored = localStorage.getItem(TEAM_ID_KEY);
    if (stored) {
      const id = parseInt(stored);
      if (!isNaN(id) && id > 0) setTeamId(id);
    }
  }, [linkedTeamId]);

  const { data: teamData, isLoading: teamLoading } = useQuery<any>({
    queryKey: [`/api/fpl/team/${teamId}`],
    enabled: !!teamId,
  });

  const leagues: LeagueInfo[] = teamData?.leagues || [];

  if (profileLoading) {
    return (
      <TerminalLayout>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      </TerminalLayout>
    );
  }

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden transition-colors duration-300">

        {!selectedLeague && (
          <>
            <div className="h-9 border-b border-border flex items-center justify-between px-3 bg-background shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-1.5 flex items-center justify-center" style={{
                  background: "linear-gradient(135deg, rgba(139,92,246,0.15), rgba(59,130,246,0.1))",
                  borderRadius: "0.5rem",
                  border: "1px solid rgba(139,92,246,0.15)",
                }}>
                  <Trophy className="w-3.5 h-3.5 text-purple-400" />
                </div>
                <div>
                  <h1 className="text-xs font-semibold text-foreground uppercase tracking-wider" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>My Mini-Leagues</h1>
                  <p className="text-[9px] text-muted-foreground font-mono uppercase">
                    {teamId ? `${leagues.length} league${leagues.length !== 1 ? 's' : ''} found` : 'Log in on Terminal page to see your leagues'}
                  </p>
                </div>
              </div>
              {teamData?.entry?.name && (
                <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
                  <Users className="w-3 h-3" />
                  <span>{teamData.entry.name}</span>
                </div>
              )}
            </div>
            <LeagueListView
              leagues={leagues}
              isLoading={teamLoading}
              onSelect={setSelectedLeague}
            />
          </>
        )}

        {selectedLeague && (
          <LeagueDetailView
            league={selectedLeague}
            onBack={() => setSelectedLeague(null)}
          />
        )}
      </div>
    </TerminalLayout>
  );
}
