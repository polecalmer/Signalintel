import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Pitch } from "@/components/fpl/Pitch";
import { IntelligenceFeed } from "@/components/fpl/IntelligenceFeed";
import { MiniLeague } from "@/components/fpl/MiniLeague";
import { EdgeSignalsWidget } from "@/components/terminal/EdgeSignalsWidget";
import { ProjectionsWidget } from "@/components/terminal/ProjectionsWidget";
import { MarketsTickerWidget } from "@/components/terminal/MarketsTickerWidget";
import { WidgetCard, WidgetCustomizer, useWidgetLayout, type WidgetConfig } from "@/components/terminal/WidgetGrid";
import { Button } from "@/components/ui/button";
import {
  Users,
  LogOut,
  Loader2,
  AlertTriangle,
  LayoutGrid,
  Trophy,
  Zap,
  TrendingUp,
  Calculator,
  Activity,
  BarChart3,
  Newspaper,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const TEAM_ID_KEY = "bespoke-fpl-team-id";

function TeamIdGate({ onLogin }: { onLogin: (id: number) => void }) {
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseInt(inputValue.trim());
    if (isNaN(id) || id < 1) {
      setError("Please enter a valid FPL Team ID (a number).");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/fpl/team/${id}`);
      if (!res.ok) {
        const data = await res.json();
        setError(data.message || "Team not found. Check your ID and try again.");
        setLoading(false);
        return;
      }
      localStorage.setItem(TEAM_ID_KEY, id.toString());
      onLogin(id);
    } catch {
      setError("Failed to connect. Please try again.");
    }
    setLoading(false);
  };

  return (
    <TerminalLayout>
      <div className="flex items-center justify-center h-full bg-background">
        <div className="w-full max-w-md p-8 border border-border bg-background">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold font-serif text-foreground mb-2">BESPOKE TERMINAL</h1>
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">FPL Analytics Dashboard</p>
          </div>

          <div className="border border-border p-6 mb-6">
            <div className="text-[10px] font-mono uppercase text-muted-foreground mb-4 tracking-wider">Enter your FPL Team ID to continue</div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-mono uppercase text-muted-foreground mb-1.5 block">Team ID</label>
                <input
                  data-testid="input-team-id"
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="e.g. 1234567"
                  className="w-full bg-background border border-border px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-foreground transition-colors"
                  autoFocus
                />
              </div>
              {error && (
                <div className="flex items-center gap-2 text-destructive text-xs font-mono">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  {error}
                </div>
              )}
              <Button
                data-testid="button-login"
                type="submit"
                disabled={loading}
                className="w-full bg-foreground text-background hover:bg-foreground/90 font-bold h-10 rounded-none text-sm font-mono uppercase"
              >
                {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Connecting...</> : "Connect"}
              </Button>
            </form>
          </div>

          <div className="text-[10px] font-mono text-muted-foreground text-center space-y-1">
            <p>Find your Team ID in the FPL app URL:</p>
            <p className="text-foreground">fantasy.premierleague.com/entry/<span className="text-primary">YOUR_ID</span>/event/25</p>
          </div>
        </div>
      </div>
    </TerminalLayout>
  );
}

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
  { id: "pitch", title: "Squad View", icon: <Users className="w-3 h-3" />, visible: true, order: 0, size: "lg" },
  { id: "gw-status", title: "GW Status", icon: <Activity className="w-3 h-3" />, visible: true, order: 1, size: "sm" },
  { id: "mini-league", title: "Mini-League", icon: <Trophy className="w-3 h-3" />, visible: true, order: 2, size: "sm" },
  { id: "edge-signals", title: "Edge Signals", icon: <Zap className="w-3 h-3" />, visible: true, order: 3, size: "md" },
  { id: "projections", title: "Top Projections", icon: <Calculator className="w-3 h-3" />, visible: true, order: 4, size: "md" },
  { id: "xstats", title: "xStats Leaderboard", icon: <BarChart3 className="w-3 h-3" />, visible: true, order: 5, size: "sm" },
  { id: "markets-ticker", title: "Markets Ticker", icon: <TrendingUp className="w-3 h-3" />, visible: true, order: 6, size: "sm" },
  { id: "intel-feed", title: "Intelligence Feed", icon: <Newspaper className="w-3 h-3" />, visible: false, order: 7, size: "full" },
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
        <div key={i} className="p-3 border-r border-b border-border/30 last:border-r-0 flex flex-col items-center text-center">
          <span className="text-muted-foreground font-mono text-[9px] uppercase mb-1">{row.label}</span>
          <span className={cn(
            "font-mono text-lg font-bold tabular-nums",
            row.highlight ? "text-foreground" : "text-muted-foreground"
          )}>{row.value}</span>
        </div>
      ))}
      {gwTransferCost > 0 && (
        <div className="p-3 border-r border-b border-border/30 flex flex-col items-center text-center">
          <span className="text-muted-foreground font-mono text-[9px] uppercase mb-1">Hit</span>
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
    <table className="w-full text-left border-collapse">
      <thead className="bg-secondary/20 sticky top-0 z-10">
        <tr>
          <th className="p-2 text-[9px] font-mono text-muted-foreground font-normal uppercase">Player</th>
          <th className="p-2 text-[9px] font-mono text-muted-foreground font-normal text-right uppercase">Pts</th>
          <th className="p-2 text-[9px] font-mono text-muted-foreground font-normal text-right uppercase">xG</th>
          <th className="p-2 text-[9px] font-mono text-muted-foreground font-normal text-right uppercase">xA</th>
          <th className="p-2 text-[9px] font-mono text-muted-foreground font-normal text-right uppercase">Own%</th>
        </tr>
      </thead>
      <tbody>
        {playerStats.map((p: any, i: number) => (
          <tr key={i} className="border-b border-border/30 hover:bg-secondary/10 transition-colors" data-testid={`xstats-row-${i}`}>
            <td className="p-2">
              <div className="flex flex-col">
                <span className="text-[11px] font-bold font-serif text-foreground">{p.name}</span>
                <span className="text-[9px] text-muted-foreground font-mono uppercase">{p.team} {p.price}</span>
              </div>
            </td>
            <td className="p-2 text-[11px] font-mono text-right font-bold tabular-nums">{p.pts}</td>
            <td className="p-2 text-[11px] font-mono text-right tabular-nums">{p.xG}</td>
            <td className="p-2 text-[11px] font-mono text-right tabular-nums">{p.xA}</td>
            <td className="p-2 text-[11px] font-mono text-right text-muted-foreground tabular-nums">{p.own}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PitchWidget({ picks, bench, bank, autoSubResults }: { picks: any[]; bench: any[]; bank: number; autoSubResults: Set<number> }) {
  return (
    <div className="space-y-0">
      <div className="p-1">
        <Pitch picks={picks} />
      </div>

      <div className="p-3 border-t border-border">
        <div className="text-[10px] font-mono uppercase text-muted-foreground mb-2 flex justify-between">
          <span>Substitutes</span>
          <div className="flex items-center gap-3">
            {autoSubResults.size > 0 && (
              <span className="text-emerald-400/70 flex items-center gap-1">
                <span className="w-1 h-1 bg-emerald-400/70 rounded-full" />
                {autoSubResults.size} auto-sub{autoSubResults.size > 1 ? "s" : ""}
              </span>
            )}
            <span>Bank: {"\u00A3"}{bank.toFixed(1)}m</span>
          </div>
        </div>
        <div className="flex justify-between gap-1.5">
          {bench.length > 0 ? bench.map((p: any) => {
            const isComingOn = autoSubResults.has(p.element);
            return (
              <div key={p.element} className={cn(
                "flex-1 flex items-center gap-1.5 px-2 py-1.5 transition-all cursor-pointer group relative border",
                isComingOn
                  ? "bg-background border-emerald-500/40"
                  : "bg-background border-border/50 opacity-50 hover:opacity-80"
              )}>
                {isComingOn && (
                  <div className="absolute -top-2 left-1 text-[7px] font-mono text-emerald-400/80 uppercase tracking-wider bg-background px-1">sub</div>
                )}
                <div className={cn("text-[9px] font-mono shrink-0", isComingOn ? "text-emerald-400/70" : "text-muted-foreground/50")}>
                  {p.element_type === "GKP" ? "GK" : p.element_type}
                </div>
                <div className="flex flex-col overflow-hidden flex-1">
                  <span className={cn("text-[10px] font-bold leading-none truncate font-mono", isComingOn ? "text-foreground" : "text-muted-foreground")}>{p.name}</span>
                  <span className="text-[8px] font-mono text-muted-foreground/40 uppercase">{p.team_short}</span>
                </div>
                {isComingOn && <span className="text-[10px] font-bold font-mono text-emerald-400/80 tabular-nums">{p.event_points}</span>}
              </div>
            );
          }) : [1,2,3,4].map(i => (
            <div key={i} className="flex-1 flex items-center gap-1.5 bg-background border border-border/30 px-2 py-1.5 opacity-30">
              <div className="text-[9px] font-mono text-muted-foreground/40">---</div>
              <span className="text-[10px] text-muted-foreground/40 font-mono">Empty</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TerminalDashboard({ teamId, onLogout }: { teamId: number; onLogout: () => void }) {
  const { toast } = useToast();
  const [customizerOpen, setCustomizerOpen] = useState(false);

  const { widgets, toggleWidget, moveWidget, resetLayout } = useWidgetLayout(DEFAULT_WIDGETS);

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
            <span className="font-mono text-sm">Loading your FPL data...</span>
          </div>
        </div>
      </TerminalLayout>
    );
  }

  const renderWidget = (id: string) => {
    switch (id) {
      case "pitch":
        return <PitchWidget picks={picks} bench={bench} bank={bank} autoSubResults={autoSubResults} />;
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
      case "intel-feed":
        return <IntelligenceFeed />;
      default:
        return null;
    }
  };

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full overflow-hidden bg-background text-foreground transition-colors duration-300 relative">
        <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border px-4 py-3 shrink-0">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-3">
              <h1 className="text-base font-bold font-serif uppercase tracking-wider text-foreground">
                GW {currentGW || "\u2014"}
              </h1>
              <span className="text-muted-foreground/30 font-mono">|</span>
              <span className="text-xs font-mono text-muted-foreground">{teamData?.entry?.name || "Loading..."}</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                className="h-6 border-border text-[10px] rounded-none font-mono uppercase hover:bg-secondary text-muted-foreground hover:text-foreground px-2"
                onClick={() => setCustomizerOpen(!customizerOpen)}
                data-testid="button-customize-widgets"
              >
                <LayoutGrid className="w-3 h-3 mr-1.5" /> Customize
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-6 border-border text-[10px] rounded-none font-mono uppercase hover:bg-secondary text-muted-foreground hover:text-foreground px-2"
                onClick={onLogout}
              >
                <LogOut className="w-3 h-3 mr-1.5" /> Change Team
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-0 mt-2">
            <div className="flex-1 flex items-center gap-2 px-2 py-1.5 border border-border bg-secondary/5">
              <span className="text-[9px] font-mono uppercase text-muted-foreground">Overall</span>
              <span className="text-sm font-serif font-bold text-foreground tabular-nums">{teamData?.entry?.overall_rank ? formatRankShort(teamData.entry.overall_rank) : "\u2014"}</span>
              <span className="text-[9px] font-mono text-muted-foreground">{teamData?.entry?.overall_points ?? "\u2014"} pts</span>
              {teamData?.entry?.overall_rank && <span className="text-[8px] font-mono text-muted-foreground/70">{getPercentile(teamData.entry.overall_rank)}</span>}
            </div>
            <div className="flex-1 flex items-center gap-2 px-2 py-1.5 border border-border border-l-0 bg-secondary/5">
              <span className="text-[9px] font-mono uppercase text-muted-foreground">GW</span>
              <span className="text-sm font-serif font-bold text-foreground tabular-nums">{teamData?.entry?.gw_rank ? formatRankShort(teamData.entry.gw_rank) : "\u2014"}</span>
              <span className="text-[9px] font-mono text-muted-foreground">{teamData?.entry?.gw_points ?? "\u2014"} pts</span>
              {teamData?.entry?.gw_rank && <span className="text-[8px] font-mono text-emerald-500/80">{getPercentile(teamData.entry.gw_rank)}</span>}
            </div>
            <div className="flex items-center gap-2 px-2 py-1.5 border border-border border-l-0 bg-secondary/5">
              <span className="text-[9px] font-mono uppercase text-muted-foreground">Value</span>
              <span className="text-sm font-serif font-bold text-foreground tabular-nums">{"\u00A3"}{teamValue.toFixed(1)}m</span>
            </div>
          </div>
        </div>

        <WidgetCustomizer
          widgets={widgets}
          onToggle={toggleWidget}
          onMove={moveWidget}
          onReset={resetLayout}
          isOpen={customizerOpen}
          onClose={() => setCustomizerOpen(false)}
        />

        <div className="flex-1 overflow-y-auto custom-scrollbar p-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-auto">
            {widgets.filter(w => w.visible).map(w => (
              <WidgetCard key={w.id} config={w}>
                {renderWidget(w.id)}
              </WidgetCard>
            ))}
          </div>
        </div>
      </div>
    </TerminalLayout>
  );
}

export default function Terminal() {
  const [teamId, setTeamId] = useState<number | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(TEAM_ID_KEY);
    if (stored) {
      const id = parseInt(stored);
      if (!isNaN(id) && id > 0) setTeamId(id);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem(TEAM_ID_KEY);
    setTeamId(null);
  };

  if (!teamId) {
    return <TeamIdGate onLogin={(id) => setTeamId(id)} />;
  }

  return <TerminalDashboard teamId={teamId} onLogout={handleLogout} />;
}
