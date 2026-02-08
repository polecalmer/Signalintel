import React, { useState } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Badge } from "@/components/ui/badge";
import { 
  Activity,
  Calculator,
  ChevronDown,
  ChevronUp,
  Filter,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";

interface SimFixture {
  id: number;
  gameweek: number;
  home_team: string;
  away_team: string;
  home_short: string;
  away_short: string;
  kickoff_time: string;
  home_win_pct: number;
  draw_pct: number;
  away_win_pct: number;
  predicted_home_goals: number;
  predicted_away_goals: number;
  predicted_score: string;
  confidence: string;
  finished: boolean;
  actual_score: string | null;
  home_defcon: number;
  away_defcon: number;
  home_cs_pct: number;
  away_cs_pct: number;
}

interface PlayerProjection {
  id: number;
  name: string;
  team: string;
  team_short: string;
  position: string;
  price: number;
  form: number;
  ownership_pct: number;
  xG: number;
  xA: number;
  xGI: number;
  ppg: number;
  minutes: number;
  starts: number;
  total_points: number;
  projected_pts: number;
  projected_3gw: number;
  floor: number;
  ceiling: number;
  prob_return: number;
  fixture_difficulty: number;
  opponent: string;
  fixtures_3gw: string[];
  availability: number;
  defcon: number;
}

interface DefconRating {
  team_id: number;
  conceded_per_game: number;
  cs_pct: number;
  defcon: number;
}

interface SimulationData {
  gameweek: number;
  gameweeks: number[];
  fixtures: SimFixture[];
  fixtures_by_gw: Record<number, SimFixture[]>;
  player_projections: PlayerProjection[];
  defcon_ratings: Record<number, DefconRating>;
  gw_avg_projected: number;
  timestamp: string;
}

function DefconBadge({ level }: { level: number }) {
  const color = level <= 1 ? "text-emerald-400 border-emerald-500/30"
    : level <= 2 ? "text-emerald-400/70 border-emerald-500/20"
    : level <= 3 ? "text-amber-400/70 border-amber-500/20"
    : level <= 4 ? "text-rose-400/70 border-rose-500/20"
    : "text-rose-400 border-rose-500/30";
  return (
    <span className={cn("text-[8px] font-mono border px-1 py-0 leading-tight", color)} data-testid={`defcon-badge-${level}`}>
      DC{level}
    </span>
  );
}

function FixtureCard({ fixture }: { fixture: SimFixture }) {
  const kickoff = new Date(fixture.kickoff_time);
  const timeStr = kickoff.toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" });
  
  return (
    <div className="bg-background border border-border p-3 hover:border-foreground/30 transition-colors group" data-testid={`fixture-card-${fixture.id}`}>
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2 font-bold text-sm font-mono">
          <span className="text-foreground">{fixture.home_short}</span>
          <span className="text-muted-foreground/40 text-xs">v</span>
          <span className="text-foreground">{fixture.away_short}</span>
        </div>
        <Badge variant="outline" className={cn(
          "text-[8px] h-4 font-mono border rounded-none uppercase",
          fixture.confidence === "High" ? "text-emerald-400/80 border-emerald-500/30"
            : fixture.confidence === "Med" ? "text-amber-400/80 border-amber-500/30"
            : "text-muted-foreground border-border"
        )}>
          {fixture.confidence}
        </Badge>
      </div>
      
      <div className="flex h-1.5 w-full overflow-hidden mb-1.5">
        <div className="bg-emerald-500/70 h-full transition-all" style={{ width: `${fixture.home_win_pct}%` }} />
        <div className="bg-muted-foreground/20 h-full transition-all" style={{ width: `${fixture.draw_pct}%` }} />
        <div className="bg-rose-500/70 h-full transition-all" style={{ width: `${fixture.away_win_pct}%` }} />
      </div>
      
      <div className="flex justify-between text-[9px] text-muted-foreground font-mono mb-2">
        <span>{fixture.home_win_pct}%</span>
        <span>{fixture.draw_pct}%</span>
        <span>{fixture.away_win_pct}%</span>
      </div>

      <div className="flex justify-between items-center border-t border-border/30 pt-1.5 mb-1">
        <div className="text-[9px] text-muted-foreground font-mono">
          xG <span className="text-foreground/70">{fixture.predicted_home_goals}</span>
          <span className="text-muted-foreground/30 mx-1">-</span>
          <span className="text-foreground/70">{fixture.predicted_away_goals}</span>
        </div>
        <div className="text-[8px] font-mono text-muted-foreground/50">
          {fixture.finished ? (
            <span className="text-foreground/60">FT {fixture.actual_score}</span>
          ) : timeStr}
        </div>
      </div>

      <div className="flex justify-between items-center text-[8px] font-mono text-muted-foreground/60">
        <div className="flex items-center gap-1.5">
          <Shield className="w-2.5 h-2.5" />
          <DefconBadge level={fixture.home_defcon} />
          <span className="text-muted-foreground/30">|</span>
          <DefconBadge level={fixture.away_defcon} />
        </div>
        <div className="flex items-center gap-1">
          <span>CS</span>
          <span className="text-foreground/50">{fixture.home_cs_pct}%</span>
          <span className="text-muted-foreground/30">-</span>
          <span className="text-foreground/50">{fixture.away_cs_pct}%</span>
        </div>
      </div>
    </div>
  );
}

type SortField = "projected_pts" | "projected_3gw" | "form" | "xGI" | "ownership_pct" | "price" | "prob_return";

function PlayerTable({ players }: { players: PlayerProjection[] }) {
  const [sortBy, setSortBy] = useState<SortField>("projected_pts");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [posFilter, setPosFilter] = useState<string>("ALL");

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDir(d => d === "desc" ? "asc" : "desc");
    } else {
      setSortBy(field);
      setSortDir("desc");
    }
  };

  const filtered = posFilter === "ALL" ? players : players.filter(p => p.position === posFilter);
  const sorted = [...filtered].sort((a, b) => {
    const av = a[sortBy];
    const bv = b[sortBy];
    return sortDir === "desc" ? (bv as number) - (av as number) : (av as number) - (bv as number);
  });

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortBy !== field) return null;
    return sortDir === "desc" 
      ? <ChevronDown className="w-2.5 h-2.5 inline ml-0.5" /> 
      : <ChevronUp className="w-2.5 h-2.5 inline ml-0.5" />;
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex gap-1 px-3 py-2 border-b border-border">
        {["ALL", "FWD", "MID", "DEF", "GKP"].map(pos => (
          <button
            key={pos}
            data-testid={`filter-position-${pos}`}
            className={cn(
              "text-[9px] font-mono px-2 py-0.5 border transition-colors uppercase",
              posFilter === pos
                ? "border-foreground/30 text-foreground bg-secondary/50"
                : "border-transparent text-muted-foreground/50 hover:text-muted-foreground"
            )}
            onClick={() => setPosFilter(pos)}
          >
            {pos}
          </button>
        ))}
      </div>

      <div className="overflow-y-auto flex-1 custom-scrollbar">
        <table className="w-full text-[10px] font-mono">
          <thead className="sticky top-0 bg-background z-10">
            <tr className="border-b border-border text-muted-foreground/60 uppercase">
              <th className="text-left py-1.5 px-2 font-normal w-[140px]">Player</th>
              <th className="text-center py-1.5 px-1 font-normal w-20">Fixtures</th>
              <th className="text-center py-1.5 px-1 font-normal w-8 cursor-pointer hover:text-foreground" onClick={() => toggleSort("form")}>
                Frm<SortIcon field="form" />
              </th>
              <th className="text-center py-1.5 px-1 font-normal w-10 cursor-pointer hover:text-foreground" onClick={() => toggleSort("xGI")}>
                xGI<SortIcon field="xGI" />
              </th>
              <th className="text-center py-1.5 px-1 font-normal w-10 cursor-pointer hover:text-foreground" onClick={() => toggleSort("ownership_pct")}>
                Own%<SortIcon field="ownership_pct" />
              </th>
              <th className="text-center py-1.5 px-1 font-normal w-12">Range</th>
              <th className="text-center py-1.5 px-1 font-normal w-10 cursor-pointer hover:text-foreground" onClick={() => toggleSort("prob_return")}>
                Ret%<SortIcon field="prob_return" />
              </th>
              <th className="text-right py-1.5 px-1 font-normal w-12 cursor-pointer hover:text-foreground" onClick={() => toggleSort("projected_pts")}>
                Proj<SortIcon field="projected_pts" />
              </th>
              <th className="text-right py-1.5 px-2 font-normal w-12 cursor-pointer hover:text-foreground" onClick={() => toggleSort("projected_3gw")}>
                3GW<SortIcon field="projected_3gw" />
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((p) => (
              <tr key={p.id} className="border-b border-border/20 hover:bg-secondary/20 transition-colors" data-testid={`player-projection-${p.id}`}>
                <td className="py-1.5 px-2">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1">
                      <span className="text-foreground font-bold text-[10px] truncate">{p.name}</span>
                      {(p.position === "GKP" || p.position === "DEF" || p.position === "MID") && (
                        <DefconBadge level={p.defcon} />
                      )}
                    </div>
                    <span className="text-muted-foreground/40 text-[8px]">{p.team_short} · {p.position} · £{p.price.toFixed(1)}</span>
                  </div>
                </td>
                <td className="text-center py-1.5 px-1">
                  <div className="flex items-center justify-center gap-0.5 flex-wrap">
                    {p.fixtures_3gw.map((fx, i) => {
                      const isEasy = fx.endsWith("+");
                      const isHard = fx.endsWith("-");
                      const label = fx.replace(/[+-]$/, "");
                      return (
                        <span key={i} className={cn(
                          "text-[8px] px-1 py-0 border",
                          isEasy ? "text-emerald-400/80 border-emerald-500/20" 
                            : isHard ? "text-rose-400/80 border-rose-500/20" 
                            : "text-foreground/50 border-border/50"
                        )}>
                          {label}
                        </span>
                      );
                    })}
                  </div>
                </td>
                <td className="text-center py-1.5 px-1">
                  <span className={cn(
                    p.form >= 6 ? "text-emerald-400/80" : p.form >= 4 ? "text-foreground/70" : "text-muted-foreground/50"
                  )}>{p.form.toFixed(1)}</span>
                </td>
                <td className="text-center py-1.5 px-1 text-foreground/60">{p.xGI.toFixed(1)}</td>
                <td className="text-center py-1.5 px-1 text-muted-foreground/50">{p.ownership_pct.toFixed(0)}%</td>
                <td className="text-center py-1.5 px-1">
                  <span className="text-muted-foreground/40">{p.floor}</span>
                  <span className="text-muted-foreground/20 mx-0.5">-</span>
                  <span className="text-muted-foreground/60">{p.ceiling}</span>
                </td>
                <td className="text-center py-1.5 px-1">
                  <span className={cn(
                    p.prob_return >= 60 ? "text-emerald-400/80" : p.prob_return >= 40 ? "text-amber-400/70" : "text-muted-foreground/50"
                  )}>{p.prob_return}%</span>
                </td>
                <td className="text-right py-1.5 px-1">
                  <span className={cn(
                    "font-bold",
                    p.projected_pts >= 6 ? "text-emerald-400" : p.projected_pts >= 4 ? "text-foreground" : "text-muted-foreground/60"
                  )}>{p.projected_pts.toFixed(1)}</span>
                </td>
                <td className="text-right py-1.5 px-2">
                  <span className={cn(
                    "font-bold",
                    p.projected_3gw >= 15 ? "text-emerald-400" : p.projected_3gw >= 10 ? "text-foreground" : "text-muted-foreground/60"
                  )}>{p.projected_3gw.toFixed(1)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Simulations() {
  const { data, isLoading, error } = useQuery<SimulationData>({
    queryKey: ["/api/simulations"],
  });
  const [selectedGw, setSelectedGw] = useState<number | null>(null);
  const activeGw = selectedGw ?? data?.gameweek ?? 0;

  const displayFixtures = data?.fixtures_by_gw?.[activeGw] || data?.fixtures || [];

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden transition-colors duration-300">
        
        <div className="h-12 border-b border-border flex items-center justify-between px-6 bg-background shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-secondary border border-border">
              <Calculator className="w-4 h-4 text-foreground" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-foreground font-mono uppercase tracking-wider">GW Simulator</h1>
              <p className="text-[9px] text-muted-foreground font-mono uppercase">
                {data ? `GW${data.gameweeks?.[0] ?? ""}–${data.gameweeks?.[data.gameweeks.length - 1] ?? ""} · DEFCON + Poisson · ${data.player_projections.length} players` : "Loading..."}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {data && (
              <div className="flex items-center gap-2 bg-secondary/30 border border-border px-3 py-1">
                <span className="text-[9px] text-muted-foreground font-mono uppercase">Top 15 Avg:</span>
                <span className="text-sm font-mono font-bold text-foreground tabular-nums">{data.gw_avg_projected}</span>
                <span className="text-[9px] text-muted-foreground font-mono">pts</span>
              </div>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-5 h-5 border border-foreground/30 border-t-foreground animate-spin" />
              <span className="text-[10px] font-mono text-muted-foreground uppercase">Running simulations...</span>
            </div>
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center">
            <span className="text-[10px] font-mono text-red-400">Failed to load simulation data</span>
          </div>
        ) : data ? (
          <div className="flex flex-1 overflow-hidden">
            
            <div className="w-64 border-r border-border bg-background flex flex-col shrink-0">
              <div className="p-3 border-b border-border">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5 font-mono">
                    <Activity className="w-3 h-3" /> Match Probabilities
                  </h3>
                </div>
                <div className="flex gap-1">
                  {data.gameweeks.map(gw => (
                    <button
                      key={gw}
                      data-testid={`gw-tab-${gw}`}
                      className={cn(
                        "text-[9px] font-mono px-2 py-0.5 border transition-colors",
                        activeGw === gw
                          ? "border-foreground/30 text-foreground bg-secondary/50"
                          : "border-transparent text-muted-foreground/50 hover:text-muted-foreground"
                      )}
                      onClick={() => setSelectedGw(gw)}
                    >
                      GW{gw}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
                {displayFixtures.map(fixture => (
                  <FixtureCard key={fixture.id} fixture={fixture} />
                ))}
                {displayFixtures.length === 0 && (
                  <div className="text-center py-8">
                    <span className="text-[10px] font-mono text-muted-foreground/50">No fixtures for this gameweek</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex-1 flex flex-col min-w-0 bg-background">
              <div className="h-9 border-b border-border flex items-center justify-between px-3">
                <div className="flex items-center gap-2">
                  <Filter className="w-3 h-3 text-muted-foreground/50" />
                  <span className="text-[10px] font-bold text-muted-foreground font-mono uppercase tracking-wider">Player Projections</span>
                </div>
                <span className="text-[8px] font-mono text-muted-foreground/40">DEFCON + xG + Form + FDR · 3GW Lookahead</span>
              </div>
              
              <PlayerTable players={data.player_projections} />
            </div>

          </div>
        ) : null}
      </div>
    </TerminalLayout>
  );
}
