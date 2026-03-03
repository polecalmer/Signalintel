import React, { useState, useEffect, useMemo } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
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
  GitCompareArrows,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine } from "recharts";
import { useUserProfile } from "@/hooks/use-user-profile";
import { TrendingUp, TrendingDown, Target, BarChart3, ArrowUpDown } from "lucide-react";

const LINE_COLORS = [
  "#00d4aa", "#4a9eff", "#ff9f43", "#60a5fa", "#ff6b6b",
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
        <span className="text-sm">Loading your leagues...</span>
      </div>
    );
  }

  if (leagues.length === 0) {
    return (
      <div className="flex items-center justify-center h-full gap-2 text-muted-foreground">
        <AlertTriangle className="w-4 h-4" />
        <span className="text-sm">No leagues found. Log in with your Team ID on the Terminal page first.</span>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto custom-scrollbar">
      <div className="grid border-b border-white/[0.04] bg-white/[0.03] sticky top-0 z-10 text-[9px] text-white/40" style={{ gridTemplateColumns: '48px 1fr 120px 48px' }}>
        <div className="h-7 flex items-center justify-center border-r border-white/[0.04]">#</div>
        <div className="h-7 flex items-center px-4 border-r border-white/[0.04]">League Name</div>
        <div className="h-7 flex items-center justify-end px-4 border-r border-white/[0.04]">Your Rank</div>
        <div className="h-7 flex items-center justify-center"></div>
      </div>
      {leagues.map((league, i) => (
        <div
          key={league.id}
          data-testid={`row-league-list-${league.id}`}
          onClick={() => onSelect(league)}
          className="grid border-b border-white/[0.02] hover:bg-white/[0.04] transition-colors cursor-pointer group text-[12px]"
          style={{ gridTemplateColumns: '48px 1fr 120px 48px' }}
        >
          <div className="flex items-center justify-center px-1 py-3 border-r border-white/[0.04]">
            <span className="text-muted-foreground font-bold font-mono tabular-nums">{i + 1}</span>
          </div>
          <div className="flex items-center px-4 py-3 border-r border-white/[0.04] overflow-hidden gap-3">
            <div className="p-1.5 bg-white/[0.06] rounded-lg group-hover:bg-foreground group-hover:text-background transition-colors">
              <Trophy className="w-3.5 h-3.5" />
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="font-semibold text-foreground truncate group-hover:text-primary transition-colors" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{league.name}</span>
              <span className="text-[9px] text-muted-foreground font-mono tabular-nums">ID: {league.id}</span>
            </div>
          </div>
          <div className="flex items-center justify-end px-4 py-3 border-r border-white/[0.04]">
            {league.rank ? (
              <span className="font-mono tabular-nums text-foreground font-medium">{formatRank(league.rank)}</span>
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
      <div className="h-9 border-b border-white/[0.04] flex items-center justify-between px-3 bg-background shrink-0">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            data-testid="button-back-to-leagues"
            onClick={onBack}
            className="h-7 px-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
          >
            <ArrowLeft className="w-3.5 h-3.5 mr-1" /> All Leagues
          </Button>
          <div className="h-4 w-px bg-white/[0.06]" />
          <div className="p-1 bg-white/[0.06] rounded-lg">
            <Trophy className="w-3.5 h-3.5 text-foreground" />
          </div>
          <div>
            <h1 className="text-xs font-semibold text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{league.name}</h1>
            <p className="text-[9px] text-muted-foreground">FPL League <span className="font-mono tabular-nums">#{league.id}</span> — Live Data</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" className="h-7 text-xs font-medium border-white/[0.04] hover:bg-white/[0.04] text-muted-foreground rounded-lg" onClick={() => {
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

      <div className="grid grid-cols-4 border-b border-white/[0.04] bg-white/[0.02] divide-x divide-border shrink-0">
        {kpiData.map((stat, i) => (
          <div key={i} className="px-3 py-1.5 flex flex-col">
            <span className="text-[9px] text-white/40 font-medium">{stat.label}</span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm font-medium text-foreground tracking-tight" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{stat.value}</span>
              <span className="text-[9px] text-muted-foreground">{stat.change}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-1 min-h-0">
        <div className="flex-1 flex flex-col bg-background min-w-0">
          <div className="h-8 border-b border-white/[0.04] flex items-center justify-between px-3 bg-background">
            <div className="flex items-center gap-3">
              <h2 className="text-xs font-bold text-foreground flex items-center gap-2" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                {leagueInfo?.name || league.name}
                <span className="text-[9px] font-normal text-muted-foreground font-mono tabular-nums px-1 py-0.5 bg-white/[0.04] rounded-lg">ID: {league.id}</span>
              </h2>
              <div className="h-3 w-px bg-white/[0.06]" />
              <div className="flex gap-3 text-[10px]">
                <span className="text-muted-foreground">Managers: <span className="text-foreground font-mono tabular-nums">{standings.length}</span></span>
                <span className="text-muted-foreground">GW: <span className="text-foreground font-mono tabular-nums">{currentGW}</span></span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {["Overview", "Analytics", "Compare"].map(tab => (
                <button
                  key={tab}
                  data-testid={`button-detail-${tab.toLowerCase()}`}
                  onClick={() => setDetailTab(tab)}
                  className={cn(
                    "px-2 py-1 text-[10px] font-medium rounded-lg transition-colors flex items-center gap-1",
                    detailTab === tab ? "bg-foreground text-background border border-foreground" : "text-muted-foreground hover:text-foreground hover:bg-white/[0.04]"
                  )}
                >
                  {tab === "Compare" && <GitCompareArrows className="w-3 h-3" />}
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-auto custom-scrollbar">
            {isLoading && (
              <div className="flex items-center justify-center h-full gap-2 text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">Loading FPL data...</span>
              </div>
            )}
            {error && (
              <div className="flex items-center justify-center h-full text-rose-500 text-sm">
                Failed to load league data. Please try again.
              </div>
            )}
            {detailTab === "Analytics" && !isLoading && standings.length > 0 && (
              <div className="p-6 space-y-4">
                <div className="text-xs font-bold text-muted-foreground mb-4">Performance Analytics — {leagueInfo?.name || league.name}</div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="bg-white/[0.03] border border-white/[0.04] p-4 rounded-lg">
                    <div className="text-[10px] text-white/40 mb-1">Avg GW Points</div>
                    <div className="text-xl font-medium text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{standings.length > 0 && currentGW > 0 ? (avgEstTotal / currentGW).toFixed(1) : "--"}</div>
                    <div className="text-[10px] text-muted-foreground">per gameweek avg</div>
                  </div>
                  <div className="bg-white/[0.03] border border-white/[0.04] p-4 rounded-lg">
                    <div className="text-[10px] text-white/40 mb-1">Leader PPG</div>
                    <div className="text-xl font-medium text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{currentGW > 0 ? (estLeaderTotal / currentGW).toFixed(1) : "--"}</div>
                    <div className="text-[10px] text-emerald-600">{estLeader?.entry_name}</div>
                  </div>
                  <div className="bg-white/[0.03] border border-white/[0.04] p-4 rounded-lg">
                    <div className="text-[10px] text-white/40 mb-1">Competitiveness</div>
                    <div className="text-xl font-medium text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{standings.length > 1 && estLeaderTotal > 0 ? Math.round((estLastTotal / estLeaderTotal) * 100) : 100}%</div>
                    <div className="text-[10px] text-muted-foreground">last/first ratio</div>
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
                    <div className="bg-white/[0.03] border border-white/[0.04] flex flex-col rounded-lg">
                      <div className="px-4 py-3 border-b border-white/[0.04] flex items-center justify-between bg-white/[0.02]">
                        <span className="text-[10px] text-white/40 font-bold">Squad Heatmap — Live GW</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[8px] text-muted-foreground/50">PTS:</span>
                          {[
                            { label: "0", bg: "rgba(255,255,255,0.03)" },
                            { label: "1-3", bg: "rgba(0,212,170,0.15)" },
                            { label: "4-5", bg: "rgba(0,212,170,0.30)" },
                            { label: "6+", bg: "rgba(0,212,170,0.50)" },
                            { label: "9+", bg: "rgba(0,212,170,0.70)" },
                            { label: "13+", bg: "rgba(0,212,170,0.90)" },
                          ].map((item) => (
                            <div key={item.label} className="flex items-center gap-0.5">
                              <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: item.bg }} />
                              <span className="text-[7px] text-muted-foreground/40 font-mono tabular-nums">{item.label}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="divide-y divide-border/50">
                        {standings.map((team: any, teamIdx: number) => {
                          const picks: any[] = heatmap[team.entry] || [];
                          const teamTotal = picks.reduce((s: number, p: any) => s + p.total, 0);
                          return (
                            <div key={team.entry} data-testid={`heatmap-row-${team.entry}`} className="hover:bg-white/[0.04] transition-colors">
                              <div className="flex items-center justify-between px-4 py-2">
                                <Link href={`/manager/${team.entry}`} className="flex items-center gap-2 min-w-0 no-underline cursor-pointer hover:opacity-80 transition-opacity">
                                  <span className="text-[9px] font-mono text-muted-foreground tabular-nums w-4 shrink-0">{team.rank}</span>
                                  <span className="text-[10px] font-bold text-foreground truncate" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{team.entry_name}</span>
                                </Link>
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
                                          "flex flex-col items-center justify-center py-1 px-0.5 rounded-sm transition-all",
                                          pick.total > 5 && "ring-1 ring-[#00d4aa]/40"
                                        )}
                                        style={{ backgroundColor: getHeatBg(pick.total, pick.minutes) }}
                                        title={`${pick.web_name}${pick.is_captain ? " (C)" : ""}: ${pick.live_points} pts${pick.est_bonus > 0 ? ` + ${pick.est_bonus} est. bonus` : ""}${pick.multiplier > 1 ? ` ×${pick.multiplier}` : ""}${pick.minutes === 0 ? " — Not played" : ""}`}
                                      >
                                        <span
                                          className="text-[7px] truncate w-full text-center leading-tight"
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
                                <div className="px-4 pb-2 text-[9px] text-muted-foreground/50">No squad data</div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {(winProbData.length > 0 || gwPointsData.length > 0) && (
                  <div className="bg-white/[0.03] border border-white/[0.04] flex flex-col rounded-lg">
                    <div className="px-4 py-3 border-b border-white/[0.04] flex items-center justify-between bg-white/[0.02]">
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] text-white/40 font-bold">
                          {analyticsChart === "winprob" ? "Implied Win Probability by Gameweek" : "GW Points by Gameweek"}
                        </span>
                        <div className="flex items-center border border-white/[0.04] rounded-lg overflow-hidden">
                          <button
                            data-testid="button-vaults-chart-winprob"
                            className={`px-2 py-0.5 text-[9px] transition-colors ${analyticsChart === "winprob" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
                            onClick={() => setAnalyticsChart("winprob")}
                          >
                            Win %
                          </button>
                          <button
                            data-testid="button-vaults-chart-gwpoints"
                            className={`px-2 py-0.5 text-[9px] transition-colors ${analyticsChart === "gwpoints" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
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
                                "flex items-center gap-1 px-1.5 py-0.5 border rounded-lg transition-all",
                                isHidden
                                  ? "border-white/[0.02] opacity-30 hover:opacity-60"
                                  : "border-white/[0.04] hover:bg-white/[0.04]"
                              )}
                            >
                              <div
                                className="w-2 h-2 shrink-0 rounded-sm"
                                data-testid={`swatch-team-${team.entry}`}
                                style={{ backgroundColor: isHidden ? "transparent" : LINE_COLORS[i % LINE_COLORS.length], border: isHidden ? `1px solid ${LINE_COLORS[i % LINE_COLORS.length]}` : "none" }}
                              />
                              <span data-testid={`text-team-${team.entry}`} className={cn("text-[9px]", isHidden ? "text-muted-foreground line-through" : "text-muted-foreground")}>{team.entry_name}</span>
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
                                background: 'rgba(15,15,20,0.85)',
                                backdropFilter: 'blur(12px)',
                                border: '1px solid rgba(255,255,255,0.08)',
                                borderRadius: '12px',
                                fontSize: '10px',
                                fontFamily: 'var(--font-mono)',
                                padding: '8px 10px',
                                maxHeight: '300px',
                                overflowY: 'auto',
                                boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                              }}
                              labelStyle={{ fontWeight: '600', marginBottom: '4px', color: 'rgba(255,255,255,0.7)', fontSize: '9px' }}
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
                                background: 'rgba(15,15,20,0.85)',
                                backdropFilter: 'blur(12px)',
                                border: '1px solid rgba(255,255,255,0.08)',
                                borderRadius: '12px',
                                fontSize: '10px',
                                fontFamily: 'var(--font-mono)',
                                padding: '8px 10px',
                                maxHeight: '300px',
                                overflowY: 'auto',
                                boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                              }}
                              labelStyle={{ fontWeight: '600', marginBottom: '4px', color: 'rgba(255,255,255,0.7)', fontSize: '9px' }}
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
                        <div className="h-full flex items-center justify-center text-muted-foreground text-[10px]">No win probability data available</div>
                      )}
                      {analyticsChart === "gwpoints" && gwPointsData.length === 0 && (
                        <div className="h-full flex items-center justify-center text-muted-foreground text-[10px]">No GW points data available</div>
                      )}
                    </div>
                  </div>
                )}

                {(() => {
                  const chipNames: Record<string, string> = { wildcard: "Wildcard", freehit: "Free Hit", bboost: "Bench Boost", "3xc": "Triple Captain" };
                  const chipKeys = ["wildcard", "freehit", "bboost", "3xc"];
                  const allChips: Record<number, any[]> = leagueData?.chips || {};
                  return (
                    <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg">
                      <div className="px-4 py-2 border-b border-white/[0.04] flex items-center gap-2">
                        <Zap className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[10px] font-bold text-white/40">Chip Usage</span>
                      </div>
                      <div className="grid bg-white/[0.03] border-b border-white/[0.04] text-[9px] text-white/40" style={{ gridTemplateColumns: '1fr 100px 100px 100px 100px' }}>
                        <div className="h-6 flex items-center px-3 border-r border-white/[0.04]">Team</div>
                        {chipKeys.map(ck => (
                          <div key={ck} className="h-6 flex items-center justify-center border-r border-white/[0.04] last:border-r-0">{chipNames[ck]}</div>
                        ))}
                      </div>
                      {standings.map((s: any) => {
                        const entryChips = allChips[s.entry] || [];
                        return (
                          <div key={s.entry} data-testid={`row-chip-${s.entry}`} className="grid border-b border-white/[0.02] hover:bg-white/[0.04] transition-colors text-[11px] last:border-b-0" style={{ gridTemplateColumns: '1fr 100px 100px 100px 100px' }}>
                            <Link href={`/manager/${s.entry}`} className="flex items-center px-3 py-1.5 border-r border-white/[0.04] overflow-hidden no-underline cursor-pointer hover:opacity-80 transition-opacity">
                              <span className="font-semibold text-foreground truncate">{s.entry_name}</span>
                            </Link>
                            {chipKeys.map(ck => {
                              const used = entryChips.find((c: any) => c.name === ck);
                              return (
                                <div key={ck} className="flex items-center justify-center py-1.5 border-r border-white/[0.04] last:border-r-0">
                                  {used ? (
                                    <span className="text-emerald-500 text-[10px] font-mono tabular-nums">GW{used.event}</span>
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
            {detailTab === "Compare" && !isLoading && standings.length > 0 && (
              <VaultsCompareView standings={standings} histories={histories} chips={leagueData?.chips || {}} />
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
                <div className="grid border-b border-white/[0.04] bg-white/[0.03] sticky top-0 z-10 text-[9px] text-white/40" style={{ gridTemplateColumns: '40px 1fr 70px 80px 56px 72px 56px 48px 100px' }}>
                  <div className="h-6 flex items-center justify-center border-r border-white/[0.04]">#</div>
                  <div className="h-6 flex items-center px-3 border-r border-white/[0.04]">Team / Manager</div>
                  <div className="h-6 flex items-center justify-end px-3 border-r border-white/[0.04]">Est GW</div>
                  <div className="h-6 flex items-center justify-end px-3 border-r border-white/[0.04]">Est Total</div>
                  <div className="h-6 flex items-center justify-end px-3 border-r border-white/[0.04]">Gap</div>
                  <div className="h-6 flex items-center justify-end px-3 border-r border-white/[0.04]">OR</div>
                  <div className="h-6 flex items-center justify-end px-3 border-r border-white/[0.04]">Hits</div>
                  <div className="h-6 flex items-center justify-end px-3 border-r border-white/[0.04]">TF</div>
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
                    <div key={row.entry} data-testid={`row-league-${i + 1}`} className="grid border-b border-white/[0.02] hover:bg-white/[0.04] transition-colors text-[11px]" style={{ gridTemplateColumns: '40px 1fr 70px 80px 56px 72px 56px 48px 100px' }}>
                      <div className="flex items-center justify-center px-1 py-1.5 border-r border-white/[0.04]">
                        <span className={cn("font-bold font-mono tabular-nums", i === 0 ? "text-foreground" : "text-muted-foreground")}>{i + 1}</span>
                      </div>
                      <div className="flex items-center px-3 py-1.5 border-r border-white/[0.04] overflow-hidden gap-1.5">
                        <span className="font-semibold text-foreground text-[11px] truncate">{row.entry_name}</span>
                        {rankMove > 0 && <span className="text-[8px] text-emerald-500 shrink-0">+{rankMove}</span>}
                        {rankMove < 0 && <span className="text-[8px] text-rose-500 shrink-0">{rankMove}</span>}
                        {row.active_chip && <span className="text-[8px] px-1 py-0.5 bg-amber-500/20 text-amber-500 border border-amber-500/30 rounded-lg shrink-0">{chipLabels[row.active_chip] || row.active_chip}</span>}
                        <span className="text-[9px] text-muted-foreground/60 ml-auto truncate shrink-0">{row.player_name}</span>
                      </div>
                      <div className="flex items-center justify-end px-3 py-1.5 border-r border-white/[0.04] font-mono tabular-nums" title={row.est_bonus > 0 || row.auto_sub_points > 0 ? `Est bonus: +${row.est_bonus}, Auto-subs: +${row.auto_sub_points}` : undefined}>
                        <span className="text-foreground">{estGW}</span>
                        {(row.est_bonus > 0 || row.auto_sub_points > 0) && <span className="text-[8px] text-emerald-500 ml-0.5">*</span>}
                      </div>
                      <div className="flex items-center justify-end px-3 py-1.5 border-r border-white/[0.04] font-mono tabular-nums font-bold text-foreground">{estTotal}</div>
                      <div className={cn("flex items-center justify-end px-3 py-1.5 border-r border-white/[0.04] font-mono tabular-nums", gap === 0 ? "text-muted-foreground" : "text-rose-600 font-medium")}>{gap === 0 ? "—" : gap}</div>
                      <div className="flex items-center justify-end px-3 py-1.5 border-r border-white/[0.04] font-mono tabular-nums text-muted-foreground text-[10px]">{row.overall_rank ? formatRank(row.overall_rank) : "—"}</div>
                      <div className={cn("flex items-center justify-end px-3 py-1.5 border-r border-white/[0.04] font-mono tabular-nums", row.total_hits > 0 ? "text-rose-500" : "text-muted-foreground")}>{row.total_hits > 0 ? `-${row.total_hits}` : "0"}</div>
                      <div className="flex items-center justify-end px-3 py-1.5 border-r border-white/[0.04] font-mono tabular-nums text-muted-foreground">{row.gw_transfers}</div>
                      <div className="flex items-center justify-end px-3 py-1.5 gap-2">
                        <div className="w-8 h-1 bg-white/[0.04] overflow-hidden rounded-full shrink-0">
                          <div className="h-full rounded-full" style={{ width: `${(winProb / maxProb) * 100}%`, backgroundColor: LINE_COLORS[i % LINE_COLORS.length] }} />
                        </div>
                        <span className="font-bold font-mono tabular-nums text-[10px]" style={{ color: LINE_COLORS[i % LINE_COLORS.length], width: 40, textAlign: 'right', display: 'inline-block' }}>{winProb.toFixed(1)}%</span>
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

const CHIP_LABELS: Record<string, string> = { wildcard: "WC", freehit: "FH", bboost: "BB", "3xc": "TC" };

function VaultsCompareView({ standings, histories, chips }: { standings: any[]; histories: Record<number, any[]>; chips: Record<number, any[]> }) {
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

  const maxGW = useMemo(() => Math.max(...Object.values(histories).map((h: any) => (h as any[]).length), 1), [histories]);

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
        row[s.entry_name] = gwTotals.findIndex((t) => t.entry === s.entry) + 1 || null;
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
      const variance = pts.length ? pts.reduce((sum: number, p: number) => sum + Math.pow(p - avg, 2), 0) / pts.length : 0;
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
        consistency: Math.sqrt(variance).toFixed(1),
        chips: managerChips,
      };
    });
  }, [selectedStandings, histories, chips, colorMap]);

  const chipTimeline = useMemo(() => {
    const events: { gw: number; name: string; chip: string; color: string }[] = [];
    for (const s of selectedStandings) {
      for (const c of (chips[s.entry] || [])) {
        events.push({ gw: c.event, name: s.entry_name, chip: CHIP_LABELS[c.name] || c.name, color: colorMap.get(s.entry) || "#fff" });
      }
    }
    events.sort((a, b) => a.gw - b.gw);
    return events;
  }, [selectedStandings, chips, colorMap]);

  const tooltipStyle = {
    background: "rgba(15,15,20,0.85)",
    backdropFilter: "blur(12px)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "12px",
    fontSize: "10px",
    fontFamily: "var(--font-mono)",
    padding: "8px 10px",
    boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
  };

  const chartViews = [
    { key: "cumulative" as const, label: "Cumulative Points", icon: <TrendingUp className="w-3 h-3" /> },
    { key: "rank" as const, label: "Rank Progression", icon: <ArrowUpDown className="w-3 h-3" /> },
    { key: "gwpoints" as const, label: "GW Points", icon: <BarChart3 className="w-3 h-3" /> },
  ];

  return (
    <div className="p-6 space-y-6">
      <div>
        <div className="text-xs font-bold text-muted-foreground mb-3">Select Managers to Compare (1-5)</div>
        <div className="flex items-center gap-2 flex-wrap">
          {standings.map((s: any) => {
            const isSelected = selectedEntries.includes(s.entry);
            const color = colorMap.get(s.entry);
            return (
              <button
                key={s.entry}
                data-testid={`button-compare-manager-${s.entry}`}
                onClick={() => toggleEntry(s.entry)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium rounded-xl transition-all border",
                  isSelected
                    ? "border-white/20 bg-white/[0.08] text-white"
                    : "border-white/[0.06] bg-white/[0.02] text-white/40 hover:text-white/60 hover:bg-white/[0.04]"
                )}
              >
                {isSelected && <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />}
                <span className="truncate max-w-[120px]">{s.entry_name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white/[0.03] border border-white/[0.04] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.04] flex items-center justify-between bg-white/[0.02]">
          <div className="flex items-center gap-2">
            {chartViews.map((cv) => (
              <button
                key={cv.key}
                data-testid={`button-compare-chart-${cv.key}`}
                onClick={() => setChartView(cv.key)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 text-[10px] font-medium rounded-lg transition-colors",
                  chartView === cv.key ? "bg-foreground text-background" : "text-white/35 hover:text-white/60 hover:bg-white/[0.04]"
                )}
              >
                {cv.icon}
                {cv.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {selectedStandings.map((s: any) => (
              <div key={s.entry} className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: colorMap.get(s.entry) }} />
                <span className="text-[9px] text-muted-foreground">{s.entry_name.split(" ")[0]}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4" style={{ height: 420 }}>
          {chartView === "cumulative" && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={cumulativeData} margin={{ top: 10, right: 20, left: 5, bottom: 5 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="" />
                <XAxis dataKey="gw" tick={{ fontSize: 9, fill: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickLine={false} interval={1} height={25} />
                <YAxis tick={{ fontSize: 9, fill: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickLine={false} width={35} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ fontWeight: "600", marginBottom: "4px", color: "rgba(255,255,255,0.7)", fontSize: "9px" }} formatter={(value: number, name: string) => [`${value} pts`, name]} separator=" " itemSorter={(item: any) => -(item.value || 0)} />
                {selectedStandings.map((s: any) => (
                  <Line key={s.entry} type="monotone" dataKey={s.entry_name} stroke={colorMap.get(s.entry)} strokeWidth={2} dot={false} activeDot={{ r: 3, strokeWidth: 0, fill: colorMap.get(s.entry) }} connectNulls />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
          {chartView === "rank" && (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rankData} margin={{ top: 10, right: 20, left: 5, bottom: 5 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="" />
                <XAxis dataKey="gw" tick={{ fontSize: 9, fill: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickLine={false} interval={1} height={25} />
                <YAxis reversed tick={{ fontSize: 9, fill: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickLine={false} width={25} domain={[1, standings.length]} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ fontWeight: "600", marginBottom: "4px", color: "rgba(255,255,255,0.7)", fontSize: "9px" }} formatter={(value: number, name: string) => [`#${value}`, name]} separator=" " itemSorter={(item: any) => (item.value || 0)} />
                <ReferenceLine y={1} stroke="rgba(255,215,0,0.15)" strokeDasharray="3 3" />
                {selectedStandings.map((s: any) => (
                  <Line key={s.entry} type="monotone" dataKey={s.entry_name} stroke={colorMap.get(s.entry)} strokeWidth={2} dot={false} activeDot={{ r: 3, strokeWidth: 0, fill: colorMap.get(s.entry) }} connectNulls />
                ))}
              </LineChart>
            </ResponsiveContainer>
          )}
          {chartView === "gwpoints" && (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={gwPointsData} margin={{ top: 10, right: 20, left: 5, bottom: 5 }}>
                <CartesianGrid stroke="rgba(255,255,255,0.04)" strokeDasharray="" />
                <XAxis dataKey="gw" tick={{ fontSize: 9, fill: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickLine={false} interval={1} height={25} />
                <YAxis tick={{ fontSize: 9, fill: "rgba(255,255,255,0.3)", fontFamily: "var(--font-mono)" }} axisLine={{ stroke: "rgba(255,255,255,0.08)" }} tickLine={false} width={30} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ fontWeight: "600", marginBottom: "4px", color: "rgba(255,255,255,0.7)", fontSize: "9px" }} formatter={(value: number, name: string) => [`${value} pts`, name]} separator=" " itemSorter={(item: any) => -(item.value || 0)} />
                {selectedStandings.map((s: any) => (
                  <Bar key={s.entry} dataKey={s.entry_name} fill={colorMap.get(s.entry)} opacity={0.7} radius={[2, 2, 0, 0]} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="grid gap-4" style={{ gridTemplateColumns: `repeat(${Math.min(selectedStandings.length, 5)}, 1fr)` }}>
        {statsCards.map((card) => (
          <div key={card.entry} data-testid={`card-compare-stats-${card.entry}`} className="bg-white/[0.03] border border-white/[0.04] rounded-xl p-4 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: card.color }} />
              <span className="text-[12px] font-bold text-white truncate" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{card.name}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
              <CompareStatRow icon={<Trophy className="w-3 h-3" />} label="Rank" value={`#${card.rank}`} />
              <CompareStatRow icon={<Target className="w-3 h-3" />} label="Total" value={`${card.total}`} />
              <CompareStatRow icon={<BarChart3 className="w-3 h-3" />} label="Avg/GW" value={card.avgPts} />
              <CompareStatRow icon={<TrendingUp className="w-3 h-3" />} label="Best GW" value={card.bestGW} />
              <CompareStatRow icon={<TrendingDown className="w-3 h-3" />} label="Worst GW" value={card.worstGW} />
              <CompareStatRow icon={<Zap className="w-3 h-3" />} label="Hits" value={`-${card.totalHits}`} />
              <CompareStatRow label="Consistency" value={`±${card.consistency}`} />
            </div>
            {card.chips.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-white/[0.06]">
                <span className="text-[8px] text-white/30">Chips:</span>
                {card.chips.map((c: any, i: number) => (
                  <span key={i} className="text-[8px] px-1.5 py-0.5 rounded-lg bg-white/[0.06] text-white/50 font-mono">
                    {CHIP_LABELS[c.name] || c.name} GW{c.event}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {chipTimeline.length > 0 && (
        <div className="bg-white/[0.03] border border-white/[0.04] rounded-xl p-4">
          <h4 className="text-[10px] font-bold text-white/40 mb-3">CHIP TIMELINE</h4>
          <div className="flex flex-wrap gap-2">
            {chipTimeline.map((c, i) => (
              <div key={i} data-testid={`chip-timeline-${i}`} className="flex items-center gap-1.5 px-2 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: c.color }} />
                <span className="text-[9px] text-white/60 font-semibold">{c.chip}</span>
                <span className="text-[8px] text-white/30 font-mono">GW{c.gw}</span>
                <span className="text-[8px] text-white/20">{c.name.split(" ")[0]}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function CompareStatRow({ icon, label, value }: { icon?: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5">
      {icon && <span className="text-white/20">{icon}</span>}
      <span className="text-[9px] text-white/30">{label}</span>
      <span className="text-[10px] text-white/80 font-mono font-medium ml-auto">{value}</span>
    </div>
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
            <div className="h-9 border-b border-white/[0.04] flex items-center justify-between px-3 bg-background shrink-0">
              <div className="flex items-center gap-2">
                <div className="p-1.5 flex items-center justify-center" style={{
                  background: "linear-gradient(135deg, rgba(59,130,246,0.15), rgba(59,130,246,0.1))",
                  borderRadius: "0.5rem",
                  border: "1px solid rgba(59,130,246,0.15)",
                }}>
                  <Trophy className="w-3.5 h-3.5 text-purple-400" />
                </div>
                <div>
                  <h1 className="text-xs font-semibold text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>My Mini-Leagues</h1>
                  <p className="text-[9px] text-muted-foreground">
                    {teamId ? `${leagues.length} league${leagues.length !== 1 ? 's' : ''} found` : 'Log in on Terminal page to see your leagues'}
                  </p>
                </div>
              </div>
              {teamData?.entry?.name && (
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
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
