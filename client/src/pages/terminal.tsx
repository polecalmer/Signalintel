import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Pitch } from "@/components/fpl/Pitch";
import { IntelligenceFeed } from "@/components/fpl/IntelligenceFeed";
import { MiniLeague } from "@/components/fpl/MiniLeague";
import { EdgeSignalsWidget } from "@/components/terminal/EdgeSignalsWidget";
import { ProjectionsWidget } from "@/components/terminal/ProjectionsWidget";
import { MarketsTickerWidget } from "@/components/terminal/MarketsTickerWidget";
import { WidgetGrid, WidgetDropdown, useWidgetLayout, type WidgetConfig } from "@/components/terminal/WidgetGrid";
import { Button } from "@/components/ui/button";
import {
  Users,
  LogOut,
  Loader2,
  AlertTriangle,
  Trophy,
  Zap,
  TrendingUp,
  Calculator,
  Activity,
  BarChart3,
  Newspaper,
  Table2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { PortalLoginCard } from "@/components/PortalCard";
import portalTerminalImg from "@/assets/images/portal-terminal.png";
import { Terminal as TerminalIcon } from "lucide-react";
import { useUserProfile } from "@/hooks/use-user-profile";

const TEAM_ID_KEY = "bespoke-fpl-team-id";

function formatRankShort(rank: number): string {
  if (rank >= 1000000) return (rank / 1000000).toFixed(1) + "M";
  if (rank >= 1000) return Math.round(rank / 1000) + "k";
  return rank.toLocaleString();
}

function getPercentile(rank: number): string {
  const totalPlayers = 11_500_000;
  const pct = (rank / totalPlayers) * 100;
  if (pct < 0.1) return "Top 0.1%";
  if (pct < 1) return `Top ${pct.toFixed(1)}%`;
  if (pct < 10) return `Top ${pct.toFixed(0)}%`;
  return `Top ${Math.round(pct)}%`;
}

const DEFAULT_WIDGETS: WidgetConfig[] = [
  { id: "pitch", title: "Squad View", icon: <Users className="w-3 h-3" />, visible: true, order: 0, size: "sm", cols: 1, rows: 2 },
  { id: "mini-league", title: "Mini-League", icon: <Trophy className="w-3 h-3" />, visible: true, order: 1, size: "sm", cols: 1, rows: 2 },
  { id: "projections", title: "Top Projections", icon: <Calculator className="w-3 h-3" />, visible: true, order: 2, size: "sm", cols: 1, rows: 1 },
  { id: "xstats", title: "xStats Leaderboard", icon: <BarChart3 className="w-3 h-3" />, visible: true, order: 3, size: "sm", cols: 1, rows: 1 },
  { id: "intel-feed", title: "Intelligence Feed", icon: <Newspaper className="w-3 h-3" />, visible: true, order: 4, size: "lg", cols: 2, rows: 2 },
  { id: "markets-ticker", title: "Markets Ticker", icon: <TrendingUp className="w-3 h-3" />, visible: true, order: 5, size: "sm", cols: 1, rows: 2 },
  { id: "gw-status", title: "GW Status", icon: <Activity className="w-3 h-3" />, visible: false, order: 6, size: "sm", cols: 1, rows: 1 },
  { id: "edge-signals", title: "Edge Signals", icon: <Zap className="w-3 h-3" />, visible: false, order: 7, size: "sm", cols: 1, rows: 1 },
  { id: "pl-table", title: "PL Table", icon: <Table2 className="w-3 h-3" />, visible: false, order: 8, size: "sm", cols: 1, rows: 1 },
];

function GWStatusWidget({ teamData, autoSubResults }: { teamData: any; autoSubResults: Set<number> }) {
  const gwPicks = teamData?.picks || [];
  const gwStarters = gwPicks.filter((p: any) => p.position <= 11);
  const gwBench = gwPicks.filter((p: any) => p.position > 11);
  const gwPlayersPlayed = gwStarters.filter((p: any) => p.minutes > 0).length;
  const gwPlayersFixtureStarted = gwStarters.filter((p: any) => p.has_played).length;
  const gwPlayersLeft = gwStarters.length - gwPlayersFixtureStarted;
  const gwLivePoints = gwStarters.reduce((sum: number, p: any) => sum + (p.event_points || 0) * (p.multiplier || 1), 0);
  const gwAutoSubPoints = gwBench.filter((p: any) => autoSubResults.has(p.element)).reduce((sum: number, p: any) => sum + (p.event_points || 0), 0);
  const gwTotalBonus = gwStarters.reduce((sum: number, p: any) => sum + (p.bonus || 0) * (p.multiplier || 1), 0);
  const gwTransferCost = teamData?.gw_history?.event_transfers_cost || 0;
  const gwCurrentLiveScore = gwLivePoints - gwTransferCost;
  const gwAvgPts = gwPlayersPlayed > 0 ? gwLivePoints / gwPlayersPlayed : 4;
  const gwEstRemaining = gwPlayersLeft > 0 ? Math.round(gwAvgPts * gwPlayersLeft) : 0;
  const gwEstFinal = gwCurrentLiveScore + gwAutoSubPoints + gwEstRemaining;

  const rows = [
    { label: "Played", value: `${gwPlayersPlayed}/${gwStarters.length}`, highlight: gwPlayersPlayed === gwStarters.length },
    { label: "Live Score", value: gwCurrentLiveScore.toString(), highlight: true },
    { label: "Bonus", value: `+${gwTotalBonus}`, highlight: gwTotalBonus > 0 },
    ...(autoSubResults.size > 0 ? [{ label: "Auto-Subs", value: `+${gwAutoSubPoints}`, highlight: true }] : []),
    ...(gwPlayersLeft > 0 || autoSubResults.size > 0 ? [{ label: "Est. Final", value: `~${gwEstFinal}`, highlight: true }] : []),
  ];

  return (
    <div className="grid grid-cols-2 gap-0">
      {rows.map((row, i) => (
        <div key={i} className="p-3 last:border-r-0 flex flex-col items-center text-center">
          <span className="text-[9px] text-white/40 mb-1">{row.label}</span>
          <span className={cn(
            "font-mono text-lg font-bold tabular-nums",
            row.highlight ? "text-foreground" : "text-muted-foreground"
          )}>{row.value}</span>
        </div>
      ))}
      {gwTransferCost > 0 && (
        <div className="p-3 flex flex-col items-center text-center">
          <span className="text-[9px] text-white/40 mb-1">Hit</span>
          <span className="font-mono text-lg font-bold tabular-nums text-red-400">-{gwTransferCost}</span>
        </div>
      )}
    </div>
  );
}

function XStatsWidget() {
  const { data: fplData } = useQuery<any>({ queryKey: ["/api/fpl/players"] });
  const allPlayers = fplData?.players || [];

  const playerStats = [...allPlayers]
    .sort((a: any, b: any) => b.total_points - a.total_points)
    .slice(0, 12)
    .map((p: any) => ({
      name: p.name,
      team: p.team_short,
      xG: p.xG.toFixed(2),
      xA: p.xA.toFixed(2),
      price: "\u00A3" + p.price.toFixed(1),
      own: p.ownership_pct.toFixed(1) + "%",
      pts: p.total_points,
    }));

  return (
    <div className="overflow-x-auto -webkit-overflow-scrolling-touch">
      <table className="w-full text-left border-collapse min-w-[280px]">
        <thead className="bg-white/[0.03] backdrop-blur-md sticky top-0 z-10">
          <tr>
            <th className="p-1.5 sm:p-2 text-[9px] text-white/40 font-normal">Player</th>
            <th className="p-1.5 sm:p-2 text-[9px] text-white/40 font-normal text-right">Pts</th>
            <th className="p-1.5 sm:p-2 text-[9px] text-white/40 font-normal text-right">xG</th>
            <th className="p-1.5 sm:p-2 text-[9px] text-white/40 font-normal text-right">xA</th>
            <th className="p-1.5 sm:p-2 text-[9px] text-white/40 font-normal text-right">Own%</th>
          </tr>
        </thead>
        <tbody>
          {playerStats.map((p: any, i: number) => (
            <tr key={i} className="hover:bg-white/[0.04] transition-colors" data-testid={`xstats-row-${i}`}>
              <td className="p-1.5 sm:p-2">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{p.name}</span>
                  <span className="text-[9px] text-white/40">{p.team} <span className="font-mono tabular-nums">{p.price}</span></span>
                </div>
              </td>
              <td className="p-1.5 sm:p-2 text-[11px] font-mono text-right font-bold tabular-nums">{p.pts}</td>
              <td className="p-1.5 sm:p-2 text-[11px] font-mono text-right tabular-nums">{p.xG}</td>
              <td className="p-1.5 sm:p-2 text-[11px] font-mono text-right tabular-nums">{p.xA}</td>
              <td className="p-1.5 sm:p-2 text-[11px] font-mono text-right text-muted-foreground tabular-nums">{p.own}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PLStandingsWidget() {
  const { data } = useQuery<any>({ queryKey: ["/api/fpl/standings"], staleTime: 5 * 60 * 1000 });
  const standings = data?.standings || [];

  const zones = {
    ucl: 4,
    uel: 5,
    uecl: 6,
    relegation: 17,
  };

  return (
    <div className="overflow-x-auto -webkit-overflow-scrolling-touch">
    <table className="w-full text-left border-collapse min-w-[300px]">
      <thead className="bg-white/[0.03] backdrop-blur-md sticky top-0 z-10">
        <tr>
          <th className="p-1 sm:p-1.5 pl-1.5 sm:pl-2 text-[9px] text-white/40 font-normal w-6">#</th>
          <th className="p-1 sm:p-1.5 text-[9px] text-white/40 font-normal">Team</th>
          <th className="p-1 sm:p-1.5 text-[9px] text-white/40 font-normal text-right">P</th>
          <th className="p-1 sm:p-1.5 text-[9px] text-white/40 font-normal text-right">W</th>
          <th className="p-1 sm:p-1.5 text-[9px] text-white/40 font-normal text-right">D</th>
          <th className="p-1 sm:p-1.5 text-[9px] text-white/40 font-normal text-right">L</th>
          <th className="p-1 sm:p-1.5 text-[9px] text-white/40 font-normal text-right">GD</th>
          <th className="p-1 sm:p-1.5 pr-1.5 sm:pr-2 text-[9px] text-white/40 font-normal text-right">Pts</th>
        </tr>
      </thead>
      <tbody>
        {standings.map((t: any) => {
          let zoneColor = "";
          if (t.pos <= zones.ucl) zoneColor = "bg-blue-500/20";
          else if (t.pos === zones.uel) zoneColor = "bg-orange-500/15";
          else if (t.pos === zones.uecl) zoneColor = "bg-emerald-500/15";
          else if (t.pos > zones.relegation) zoneColor = "bg-red-500/15";

          return (
            <tr key={t.short} className={cn("hover:bg-white/[0.04] transition-colors", zoneColor)} data-testid={`pl-table-row-${t.pos}`}>
              <td className="p-1 sm:p-1.5 pl-1.5 sm:pl-2 text-[10px] font-mono tabular-nums text-white/50">{t.pos}</td>
              <td className="p-1 sm:p-1.5">
                <span className="text-[11px] font-bold text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{t.short}</span>
              </td>
              <td className="p-1 sm:p-1.5 text-[10px] font-mono text-right tabular-nums text-white/50">{t.played}</td>
              <td className="p-1 sm:p-1.5 text-[10px] font-mono text-right tabular-nums text-white/50">{t.won}</td>
              <td className="p-1 sm:p-1.5 text-[10px] font-mono text-right tabular-nums text-white/50">{t.drawn}</td>
              <td className="p-1 sm:p-1.5 text-[10px] font-mono text-right tabular-nums text-white/50">{t.lost}</td>
              <td className={cn("p-1 sm:p-1.5 text-[10px] font-mono text-right tabular-nums", t.gd > 0 ? "text-emerald-400" : t.gd < 0 ? "text-red-400" : "text-white/50")}>
                {t.gd > 0 ? `+${t.gd}` : t.gd}
              </td>
              <td className="p-1 sm:p-1.5 pr-1.5 sm:pr-2 text-[11px] font-mono text-right font-bold tabular-nums">{t.pts}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
    </div>
  );
}

function PitchWidget({ picks, bench, bank, autoSubResults, teamData }: { picks: any[]; bench: any[]; bank: number; autoSubResults: Set<number>; teamData: any }) {
  const { data: simData } = useQuery<any>({ queryKey: ["/api/simulations"] });
  const projections: any[] = simData?.projections || [];

  const gwStarters = picks.filter((p: any) => p.position <= 11);
  const gwBench = picks.filter((p: any) => p.position > 11);
  const gwPlayersPlayed = gwStarters.filter((p: any) => p.minutes > 0).length;
  const gwPlayersFixtureStarted = gwStarters.filter((p: any) => p.has_played).length;
  const gwPlayersLeft = gwStarters.length - gwPlayersFixtureStarted;
  const gwLivePoints = gwStarters.reduce((sum: number, p: any) => sum + (p.event_points || 0) * (p.multiplier || 1), 0);
  const gwAutoSubPoints = gwBench.filter((p: any) => autoSubResults.has(p.element)).reduce((sum: number, p: any) => sum + (p.event_points || 0), 0);
  const gwTotalBonus = gwStarters.reduce((sum: number, p: any) => sum + (p.bonus || 0) * (p.multiplier || 1), 0);
  const gwTransferCost = teamData?.gw_history?.event_transfers_cost || 0;
  const gwCurrentLiveScore = gwLivePoints - gwTransferCost;

  const gwEstFinal = (() => {
    if (projections.length === 0) {
      const gwAvgPts = gwPlayersPlayed > 0 ? gwLivePoints / gwPlayersPlayed : 4;
      const gwEstRemaining = gwPlayersLeft > 0 ? Math.round(gwAvgPts * gwPlayersLeft) : 0;
      return gwCurrentLiveScore + gwAutoSubPoints + gwEstRemaining;
    }
    const projMap = new Map(projections.map((p: any) => [p.id, p]));
    let projected = 0;
    for (const p of gwStarters) {
      if (p.has_played) {
        projected += (p.event_points || 0) * (p.multiplier || 1);
      } else {
        const proj = projMap.get(p.element);
        projected += (proj?.projected_pts || 0) * (p.multiplier || 1);
      }
    }
    projected += gwAutoSubPoints;
    projected -= gwTransferCost;
    return Math.round(projected * 10) / 10;
  })();

  return (
    <div className="space-y-0">
      <div className="flex items-center gap-2 px-3 py-1 bg-white/[0.02] overflow-x-auto no-scrollbar" data-testid="gw-status-bar">
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[8px] text-white/40">Played</span>
          <span className="text-[11px] font-mono font-bold tabular-nums text-foreground">{gwPlayersPlayed}/{gwStarters.length}</span>
        </div>
        <div className="w-px h-3.5 bg-white/[0.04] shrink-0" />
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[8px] text-white/40">Live</span>
          <span className="text-[11px] font-mono font-bold tabular-nums text-foreground">{gwCurrentLiveScore}</span>
        </div>
        {gwTotalBonus > 0 && (
          <>
            <div className="w-px h-3.5 bg-white/[0.04] shrink-0" />
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-[8px] text-white/40">Bonus</span>
              <span className="text-[11px] font-mono font-bold tabular-nums text-emerald-400">+{gwTotalBonus}</span>
            </div>
          </>
        )}
        {gwTransferCost > 0 && (
          <>
            <div className="w-px h-3.5 bg-white/[0.04] shrink-0" />
            <div className="flex items-center gap-1 shrink-0">
              <span className="text-[8px] text-white/40">Hit</span>
              <span className="text-[11px] font-mono font-bold tabular-nums text-red-400">-{gwTransferCost}</span>
            </div>
          </>
        )}
        <div className="w-px h-3.5 bg-white/[0.04] shrink-0" />
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[8px] text-white/40">Est</span>
          <span className="text-[11px] font-mono font-bold tabular-nums text-foreground">~{gwEstFinal}</span>
        </div>
      </div>
      <div className="p-1">
        <Pitch picks={picks} />
      </div>

      <div className="p-3 bg-white/[0.01]">
        <div className="text-[10px] text-white/40 mb-2 flex justify-between">
          <span>Substitutes</span>
          <div className="flex items-center gap-3">
            {autoSubResults.size > 0 && (
              <span className="text-emerald-400/70 flex items-center gap-1">
                <span className="w-1 h-1 bg-emerald-400/70 rounded-full" />
                {autoSubResults.size} auto-sub{autoSubResults.size > 1 ? "s" : ""}
              </span>
            )}
            <span>Bank: <span className="font-mono tabular-nums">{"\u00A3"}{bank.toFixed(1)}m</span></span>
          </div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {bench.length > 0 ? bench.map((p: any) => {
            const isComingOn = autoSubResults.has(p.element);
            return (
              <div key={p.element} className={cn(
                "flex-1 flex items-center gap-1.5 px-2 py-1.5 transition-all cursor-pointer group relative rounded-xl",
                isComingOn
                  ? "bg-emerald-500/[0.08]"
                  : "bg-white/[0.02] opacity-50 hover:opacity-80"
              )}>
                {isComingOn && (
                  <div className="absolute -top-2 left-1 text-[7px] text-emerald-400/80 uppercase bg-background px-1 rounded-lg">sub</div>
                )}
                <div className={cn("text-[9px] shrink-0", isComingOn ? "text-emerald-400/70" : "text-muted-foreground/50")}>
                  {p.element_type === "GKP" ? "GK" : p.element_type}
                </div>
                <div className="flex flex-col overflow-hidden flex-1">
                  <span className={cn("text-[10px] font-bold leading-none truncate", isComingOn ? "text-foreground" : "text-muted-foreground")}>{p.name}</span>
                  <span className="text-[8px] text-white/30">{p.team_short}</span>
                </div>
                {isComingOn && <span className="text-[10px] font-bold font-mono text-emerald-400/80 tabular-nums">{p.event_points}</span>}
              </div>
            );
          }) : [1,2,3,4].map(i => (
            <div key={i} className="flex-1 flex items-center gap-1.5 bg-white/[0.02] rounded-xl px-2 py-1.5 opacity-30">
              <div className="text-[9px] text-white/20">---</div>
              <span className="text-[10px] text-white/20">Empty</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TerminalDashboard({ teamId, onLogout }: { teamId: number; onLogout: () => void }) {
  const { widgets, toggleWidget, reorder, moveToIndex, resetLayout } = useWidgetLayout(DEFAULT_WIDGETS);

  const { data: teamData, isLoading } = useQuery<any>({
    queryKey: [`/api/fpl/team/${teamId}`],
  });

  const currentGW = teamData?.entry?.current_event;
  const picks = teamData?.picks || [];
  const bench = picks.filter((p: any) => p.position > 11);
  const bank = teamData?.gw_history?.bank ?? teamData?.entry?.bank ?? 0;
  const teamValue = teamData?.gw_history?.value ?? teamData?.entry?.team_value ?? 0;
  const autoSubResults = new Set<number>(teamData?.auto_subs || []);
  const firstLeague = teamData?.leagues?.[0];

  if (isLoading || !teamData) {
    return (
      <TerminalLayout>
        <div className="flex items-center justify-center h-full bg-background">
          <div className="flex items-center gap-3 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="text-sm">Loading your FPL data...</span>
          </div>
        </div>
      </TerminalLayout>
    );
  }

  const renderWidget = (id: string) => {
    switch (id) {
      case "pitch":
        return <PitchWidget picks={picks} bench={bench} bank={bank} autoSubResults={autoSubResults} teamData={teamData} />;
      case "gw-status":
        return <GWStatusWidget teamData={teamData} autoSubResults={autoSubResults} />;
      case "mini-league":
        return <MiniLeague leagueId={firstLeague?.id} leagues={teamData?.leagues} />;
      case "edge-signals":
        return <EdgeSignalsWidget />;
      case "projections":
        return <ProjectionsWidget />;
      case "xstats":
        return <XStatsWidget />;
      case "markets-ticker":
        return <MarketsTickerWidget />;
      case "pl-table":
        return <PLStandingsWidget />;
      case "intel-feed":
        return <IntelligenceFeed />;
      default:
        return null;
    }
  };

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full overflow-hidden bg-background text-foreground transition-colors duration-300 relative">
        <div className="sticky top-0 z-20 bg-background/80 backdrop-blur-xl px-3 sm:px-4 py-2 sm:py-3 shrink-0">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-foreground shrink-0" style={{ fontFamily: "system-ui, -apple-system, sans-serif", letterSpacing: "-0.01em" }}>
                GW {currentGW || "\u2014"}
              </h1>
              <span className="text-white/20 hidden sm:inline">|</span>
              <span className="text-[10px] sm:text-xs text-white/50 truncate">{teamData?.entry?.name || "Loading..."}</span>
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <WidgetDropdown
                widgets={widgets}
                onToggle={toggleWidget}
                onReset={resetLayout}
              />
              <Button
                variant="outline"
                size="sm"
                className="h-6 text-[9px] sm:text-[10px] rounded-lg px-1.5 sm:px-2 normal-case"
                onClick={onLogout}
              >
                <LogOut className="w-3 h-3 sm:mr-1.5" /> <span className="hidden sm:inline">Change Team</span>
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-1.5 mt-1.5 sm:mt-2 overflow-x-auto no-scrollbar">
            <div className="flex-1 flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-white/[0.03] rounded-xl min-w-0">
              <span className="text-[8px] sm:text-[9px] text-white/40 shrink-0">Overall</span>
              <span className="text-xs sm:text-sm font-bold text-foreground font-mono tabular-nums">{teamData?.entry?.overall_rank ? formatRankShort(teamData.entry.overall_rank) : "\u2014"}</span>
              <span className="text-[8px] sm:text-[9px] text-white/40 hidden sm:inline"><span className="font-mono tabular-nums">{teamData?.entry?.overall_points ?? "\u2014"}</span> pts</span>
              {teamData?.entry?.overall_rank && <span className="text-[7px] sm:text-[8px] text-white/30 hidden sm:inline font-mono tabular-nums">{getPercentile(teamData.entry.overall_rank)}</span>}
            </div>
            <div className="flex-1 flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-white/[0.03] rounded-xl min-w-0">
              <span className="text-[8px] sm:text-[9px] text-white/40 shrink-0 uppercase">GW</span>
              <span className="text-xs sm:text-sm font-bold text-foreground font-mono tabular-nums">{teamData?.entry?.gw_rank ? formatRankShort(teamData.entry.gw_rank) : "\u2014"}</span>
              <span className="text-[8px] sm:text-[9px] text-white/40 hidden sm:inline"><span className="font-mono tabular-nums">{teamData?.entry?.gw_points ?? "\u2014"}</span> pts</span>
              {teamData?.entry?.gw_rank && <span className="text-[7px] sm:text-[8px] text-emerald-500/80 hidden sm:inline font-mono tabular-nums">{getPercentile(teamData.entry.gw_rank)}</span>}
            </div>
            <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 sm:py-2.5 bg-white/[0.03] rounded-xl shrink-0">
              <span className="text-[8px] sm:text-[9px] text-white/40">Value</span>
              <span className="text-xs sm:text-sm font-bold text-foreground font-mono tabular-nums">{"\u00A3"}{teamValue.toFixed(1)}m</span>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-2 sm:p-4">
          <WidgetGrid
            widgets={widgets}
            reorder={reorder}
            moveToIndex={moveToIndex}
            renderWidget={renderWidget}
          />
        </div>
      </div>
    </TerminalLayout>
  );
}

export default function Terminal() {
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

  const handleLogout = () => {
    localStorage.removeItem(TEAM_ID_KEY);
    setTeamId(null);
  };

  if (profileLoading) {
    return (
      <TerminalLayout>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      </TerminalLayout>
    );
  }

  if (!teamId) {
    return (
      <TerminalLayout>
        <PortalLoginCard
          title="Terminal"
          tagline="Live FPL dashboard — rankings, projections, edge signals"
          image={portalTerminalImg}
          accentColor="#00d4aa"
          icon={TerminalIcon}
          onLogin={(id) => {
            setTeamId(id);
            localStorage.setItem(TEAM_ID_KEY, String(id));
          }}
          fullScreen
        />
      </TerminalLayout>
    );
  }

  return <TerminalDashboard teamId={teamId} onLogout={handleLogout} />;
}
