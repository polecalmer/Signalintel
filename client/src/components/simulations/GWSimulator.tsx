import React, { useState, useMemo } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Filter,
  Shield,
} from "lucide-react";
import { cn } from "@/lib/utils";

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

function DefconBadge({ level }: { level: number }) {
  const color = level <= 1 ? "text-emerald-400 border-emerald-500/30"
    : level <= 2 ? "text-emerald-400/70 border-emerald-500/20"
    : level <= 3 ? "text-amber-400/70 border-amber-500/20"
    : level <= 4 ? "text-rose-400/70 border-rose-500/20"
    : "text-rose-400 border-rose-500/30";
  return (
    <span className={cn("text-[8px] font-mono border px-1 py-0 leading-tight rounded-lg", color)} data-testid={`defcon-badge-${level}`}>
      DC{level}
    </span>
  );
}

function FixtureCard({ fixture }: { fixture: SimFixture }) {
  const kickoff = new Date(fixture.kickoff_time);
  const timeStr = kickoff.toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" });
  
  return (
    <div className="bg-white/[0.03] border border-white/[0.06] p-3 hover:border-foreground/30 transition-colors group rounded-xl" data-testid={`fixture-card-${fixture.id}`}>
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2 font-bold text-sm">
          <span className="text-foreground">{fixture.home_short}</span>
          <span className="text-muted-foreground/40 text-xs">v</span>
          <span className="text-foreground">{fixture.away_short}</span>
        </div>
        <Badge variant="outline" className={cn(
          "text-[8px] h-4 border rounded-lg",
          fixture.confidence === "High" ? "text-emerald-400/80 border-emerald-500/30"
            : fixture.confidence === "Med" ? "text-amber-400/80 border-amber-500/30"
            : "text-muted-foreground border-white/[0.06]"
        )}>
          {fixture.confidence}
        </Badge>
      </div>
      
      <div className="flex h-1.5 w-full overflow-hidden mb-1.5 rounded-lg">
        <div className="bg-emerald-500/70 h-full transition-all" style={{ width: `${fixture.home_win_pct}%` }} />
        <div className="bg-muted-foreground/20 h-full transition-all" style={{ width: `${fixture.draw_pct}%` }} />
        <div className="bg-rose-500/70 h-full transition-all" style={{ width: `${fixture.away_win_pct}%` }} />
      </div>
      
      <div className="flex justify-between text-[9px] text-muted-foreground font-mono tabular-nums mb-2">
        <span>{fixture.home_win_pct}%</span>
        <span>{fixture.draw_pct}%</span>
        <span>{fixture.away_win_pct}%</span>
      </div>

      <div className="flex justify-between items-center border-t border-white/[0.04] pt-1.5 mb-1">
        <div className="text-[9px] text-muted-foreground">
          xG <span className="font-mono tabular-nums text-foreground/70">{fixture.predicted_home_goals}</span>
          <span className="text-muted-foreground/30 mx-1">-</span>
          <span className="font-mono tabular-nums text-foreground/70">{fixture.predicted_away_goals}</span>
        </div>
        <div className="text-[8px] text-muted-foreground/50">
          {fixture.finished ? (
            <span className="text-foreground/60 font-mono tabular-nums">FT {fixture.actual_score}</span>
          ) : timeStr}
        </div>
      </div>

      <div className="flex justify-between items-center text-[8px] text-muted-foreground/60">
        <div className="flex items-center gap-1.5">
          <Shield className="w-2.5 h-2.5" />
          <DefconBadge level={fixture.home_defcon} />
          <span className="text-muted-foreground/30">|</span>
          <DefconBadge level={fixture.away_defcon} />
        </div>
        <div className="flex items-center gap-1">
          <span>CS</span>
          <span className="font-mono tabular-nums text-foreground/50">{fixture.home_cs_pct}%</span>
          <span className="text-muted-foreground/30">-</span>
          <span className="font-mono tabular-nums text-foreground/50">{fixture.away_cs_pct}%</span>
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
      <div className="flex gap-1 px-3 py-2 border-b border-white/[0.06]">
        {["ALL", "FWD", "MID", "DEF", "GKP"].map(pos => (
          <button
            key={pos}
            data-testid={`filter-position-${pos}`}
            className={cn(
              "text-[9px] px-2 py-0.5 transition-colors rounded-lg",
              posFilter === pos
                ? "text-foreground bg-white/[0.06]"
                : "text-muted-foreground/50 hover:text-muted-foreground"
            )}
            onClick={() => setPosFilter(pos)}
          >
            {pos}
          </button>
        ))}
      </div>

      <div className="overflow-y-auto flex-1 custom-scrollbar">
        <table className="w-full text-[10px]">
          <thead className="sticky top-0 bg-white/[0.03] z-10">
            <tr className="border-b border-white/[0.06] text-white/40">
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
              <tr key={p.id} className="border-b border-white/[0.04] hover:bg-white/[0.04] transition-colors" data-testid={`player-projection-${p.id}`}>
                <td className="py-1.5 px-2">
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1">
                      <span className="text-foreground font-bold text-[10px] truncate">{p.name}</span>
                      {(p.position === "GKP" || p.position === "DEF" || p.position === "MID") && (
                        <DefconBadge level={p.defcon} />
                      )}
                    </div>
                    <span className="text-muted-foreground/40 text-[8px]">{p.team_short} · {p.position} · <span className="font-mono tabular-nums">£{p.price.toFixed(1)}</span></span>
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
                          "text-[8px] px-1 py-0 border rounded-lg",
                          isEasy ? "text-emerald-400/80 border-emerald-500/20" 
                            : isHard ? "text-rose-400/80 border-rose-500/20" 
                            : "text-foreground/50 border-white/[0.06]"
                        )}>
                          {label}
                        </span>
                      );
                    })}
                  </div>
                </td>
                <td className="text-center py-1.5 px-1">
                  <span className={cn(
                    "font-mono tabular-nums",
                    p.form >= 6 ? "text-emerald-400/80" : p.form >= 4 ? "text-foreground/70" : "text-muted-foreground/50"
                  )}>{p.form.toFixed(1)}</span>
                </td>
                <td className="text-center py-1.5 px-1 text-foreground/60 font-mono tabular-nums">{p.xGI.toFixed(1)}</td>
                <td className="text-center py-1.5 px-1 text-muted-foreground/50 font-mono tabular-nums">{p.ownership_pct.toFixed(0)}%</td>
                <td className="text-center py-1.5 px-1 font-mono tabular-nums">
                  <span className="text-muted-foreground/40">{p.floor}</span>
                  <span className="text-muted-foreground/20 mx-0.5">-</span>
                  <span className="text-muted-foreground/60">{p.ceiling}</span>
                </td>
                <td className="text-center py-1.5 px-1">
                  <span className={cn(
                    "font-mono tabular-nums",
                    p.prob_return >= 60 ? "text-emerald-400/80" : p.prob_return >= 40 ? "text-amber-400/70" : "text-muted-foreground/50"
                  )}>{p.prob_return}%</span>
                </td>
                <td className="text-right py-1.5 px-1">
                  <span className={cn(
                    "font-bold font-mono tabular-nums",
                    p.projected_pts >= 6 ? "text-emerald-400" : p.projected_pts >= 4 ? "text-foreground" : "text-muted-foreground/60"
                  )}>{p.projected_pts.toFixed(1)}</span>
                </td>
                <td className="text-right py-1.5 px-2">
                  <span className={cn(
                    "font-bold font-mono tabular-nums",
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

interface GWSimulatorProps {
  fixtures: SimFixture[];
  gameweeks: number[];
  activeGw: number;
  onSelectGw: (gw: number) => void;
  players: PlayerProjection[];
}

export default function GWSimulator({ fixtures, gameweeks, activeGw, onSelectGw, players }: GWSimulatorProps) {
  return (
    <div className="flex flex-col sm:flex-row flex-1 overflow-hidden">
      <div className="hidden sm:flex w-64 border-r border-white/[0.06] bg-background flex-col shrink-0">
        <div className="p-3 border-b border-white/[0.06]">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-[10px] font-bold text-muted-foreground flex items-center gap-1.5">
              <Activity className="w-3 h-3" /> Match Probabilities
            </h3>
          </div>
          <div className="flex gap-1">
            {gameweeks.map(gw => (
              <button
                key={gw}
                data-testid={`gw-tab-${gw}`}
                className={cn(
                  "text-[9px] px-2 py-0.5 transition-colors rounded-lg",
                  activeGw === gw
                    ? "text-foreground bg-white/[0.06]"
                    : "text-muted-foreground/50 hover:text-muted-foreground"
                )}
                onClick={() => onSelectGw(gw)}
              >
                GW{gw}
              </button>
            ))}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2 custom-scrollbar">
          {fixtures.map(fixture => (
            <FixtureCard key={fixture.id} fixture={fixture} />
          ))}
          {fixtures.length === 0 && (
            <div className="text-center py-8">
              <span className="text-[10px] text-muted-foreground/50">No fixtures for this gameweek</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 flex flex-col min-w-0 bg-background">
        <div className="h-9 border-b border-white/[0.06] flex items-center justify-between px-3">
          <div className="flex items-center gap-2">
            <Filter className="w-3 h-3 text-muted-foreground/50" />
            <span className="text-[10px] font-bold text-muted-foreground">Player Projections</span>
          </div>
          <span className="text-[8px] text-muted-foreground/40">DEFCON + xG + Form + FDR · 3GW Lookahead</span>
        </div>
        <PlayerTable players={players} />
      </div>
    </div>
  );
}
