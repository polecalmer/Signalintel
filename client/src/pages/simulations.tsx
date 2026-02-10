import React, { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Badge } from "@/components/ui/badge";
import { 
  Activity,
  ArrowRightLeft,
  Bot,
  Calculator,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Crown,
  Droplets,
  Filter,
  Loader2,
  Minus,
  Plus,
  Radar,
  RefreshCw,
  Shield,
  Star,
  TrendingUp,
  Users,
  X,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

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

type TargetSortField = "value_1gw" | "value_3gw" | "projected_pts" | "projected_3gw" | "form" | "differential" | "price";

interface TransferPair {
  out: PlayerProjection | null;
  in_: PlayerProjection | null;
}

function TransferPlanner({ players, userSquadPlayerIds }: { players: PlayerProjection[]; userSquadPlayerIds?: number[] }) {
  const [posFilter, setPosFilter] = useState<string>("ALL");
  const [maxPrice, setMaxPrice] = useState<number>(15);
  const [sortBy, setSortBy] = useState<TargetSortField>("value_3gw");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [diffMode, setDiffMode] = useState(false);
  const [freeTransfers, setFreeTransfers] = useState(1);
  const [transfers, setTransfers] = useState<TransferPair[]>([{ out: null, in_: null }]);
  const [searchOut, setSearchOut] = useState<Record<number, string>>({});
  const [searchIn, setSearchIn] = useState<Record<number, string>>({});
  const [activeDropdown, setActiveDropdown] = useState<string | null>(null);

  const userSquadPlayers = useMemo(() => {
    if (!userSquadPlayerIds?.length) return [];
    const playerMap = new Map(players.map(p => [p.id, p]));
    return userSquadPlayerIds.map(id => playerMap.get(id)).filter(Boolean) as PlayerProjection[];
  }, [userSquadPlayerIds, players]);

  const enriched = useMemo(() => players.map(p => ({
    ...p,
    value_1gw: p.price > 0 ? Math.round((p.projected_pts / p.price) * 100) / 100 : 0,
    value_3gw: p.price > 0 ? Math.round((p.projected_3gw / p.price) * 100) / 100 : 0,
    differential: Math.round(p.projected_3gw * (1 - p.ownership_pct / 100) * 10) / 10,
  })), [players]);

  const filtered = useMemo(() => {
    let list = enriched;
    if (posFilter !== "ALL") list = list.filter(p => p.position === posFilter);
    list = list.filter(p => p.price <= maxPrice);
    return list;
  }, [enriched, posFilter, maxPrice]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      const av = (a as any)[sortBy] as number;
      const bv = (b as any)[sortBy] as number;
      return sortDir === "desc" ? bv - av : av - bv;
    });
  }, [filtered, sortBy, sortDir]);

  const toggleSort = (field: TargetSortField) => {
    if (sortBy === field) setSortDir(d => d === "desc" ? "asc" : "desc");
    else { setSortBy(field); setSortDir("desc"); }
  };

  const SortIcon = ({ field }: { field: TargetSortField }) => {
    if (sortBy !== field) return null;
    return sortDir === "desc" ? <ChevronDown className="w-2.5 h-2.5 inline ml-0.5" /> : <ChevronUp className="w-2.5 h-2.5 inline ml-0.5" />;
  };

  const addTransfer = () => setTransfers(t => [...t, { out: null, in_: null }]);
  const removeTransfer = (idx: number) => setTransfers(t => t.filter((_, i) => i !== idx));
  const setOut = (idx: number, player: PlayerProjection) => {
    setTransfers(t => t.map((tr, i) => i === idx ? { ...tr, out: player } : tr));
    setActiveDropdown(null);
    setSearchOut({});
  };
  const setIn = (idx: number, player: PlayerProjection) => {
    setTransfers(t => t.map((tr, i) => i === idx ? { ...tr, in_: player } : tr));
    setActiveDropdown(null);
    setSearchIn({});
  };

  const selectedOutIds = new Set(transfers.map(t => t.out?.id).filter(Boolean));
  const selectedInIds = new Set(transfers.map(t => t.in_?.id).filter(Boolean));

  const hitCost = Math.max(0, transfers.length - freeTransfers) * 4;
  const validPairs = transfers.filter(t => t.out && t.in_);
  const netGw = validPairs.reduce((sum, t) => sum + (t.in_!.projected_pts - t.out!.projected_pts), 0);
  const net3gw = validPairs.reduce((sum, t) => sum + (t.in_!.projected_3gw - t.out!.projected_3gw), 0);
  const netAfterHitGw = netGw - hitCost;
  const netAfterHit3gw = net3gw - hitCost;
  const breakEvenGw = hitCost > 0 && net3gw > 0 ? Math.ceil(hitCost / (net3gw / 3)) : 0;

  const renderPlayerSearch = (
    direction: "out" | "in",
    idx: number,
    current: PlayerProjection | null,
    onSelect: (p: PlayerProjection) => void,
    excludeIds: Set<number | undefined>
  ) => {
    const key = `${direction}-${idx}`;
    const searchMap = direction === "out" ? searchOut : searchIn;
    const setSearchMap = direction === "out" ? setSearchOut : setSearchIn;
    const query = searchMap[idx] || "";
    const isOpen = activeDropdown === key;

    const userSquadIds = new Set(userSquadPlayers.map(p => p.id));
    const results = query.length >= 2 ? enriched
      .filter(p => p.name.toLowerCase().includes(query.toLowerCase()) && !excludeIds.has(p.id))
      .sort((a, b) => {
        if (direction === "out") {
          const aInSquad = userSquadIds.has(a.id);
          const bInSquad = userSquadIds.has(b.id);
          if (aInSquad && !bInSquad) return -1;
          if (!aInSquad && bInSquad) return 1;
        }
        return 0;
      })
      .slice(0, 8) : [];

    const showSquadQuickPick = direction === "out" && isOpen && query.length < 2 && userSquadPlayers.length > 0;
    const squadQuickPickList = showSquadQuickPick
      ? userSquadPlayers.filter(p => !excludeIds.has(p.id)).sort((a, b) => b.projected_pts - a.projected_pts)
      : [];

    return (
      <div className="relative flex-1">
        {current ? (
          <div className="flex items-center gap-1.5 bg-secondary/30 border border-border px-2 py-1.5">
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-mono font-bold text-foreground truncate">{current.name}</div>
              <div className="text-[8px] font-mono text-muted-foreground/50">{current.team_short} · {current.position} · £{current.price.toFixed(1)}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[9px] font-mono text-foreground/80">{current.projected_pts.toFixed(1)}</div>
              <div className="text-[8px] font-mono text-muted-foreground/40">3gw: {current.projected_3gw.toFixed(1)}</div>
            </div>
            <button
              data-testid={`clear-${direction}-${idx}`}
              className="p-0.5 hover:bg-secondary/50 text-muted-foreground/40 hover:text-foreground"
              onClick={() => {
                const setter = direction === "out"
                  ? (t: TransferPair[]) => t.map((tr, i) => i === idx ? { ...tr, out: null } : tr)
                  : (t: TransferPair[]) => t.map((tr, i) => i === idx ? { ...tr, in_: null } : tr);
                setTransfers(setter);
              }}
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <div>
            <input
              data-testid={`search-${direction}-${idx}`}
              className="w-full bg-background border border-border px-2 py-1.5 text-[10px] font-mono text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:border-foreground/30"
              placeholder={direction === "out" ? (userSquadPlayers.length > 0 ? "Pick from your squad or search..." : "Search player to sell...") : "Search player to buy..."}
              value={query}
              onChange={e => {
                setSearchMap(prev => ({ ...prev, [idx]: e.target.value }));
                setActiveDropdown(key);
              }}
              onFocus={() => setActiveDropdown(key)}
            />
            {isOpen && (results.length > 0 || squadQuickPickList.length > 0) && (
              <div className="absolute z-50 top-full left-0 right-0 bg-background border border-border border-t-0 max-h-48 overflow-y-auto">
                {squadQuickPickList.length > 0 && (
                  <>
                    <div className="px-2 py-1 text-[8px] font-mono text-emerald-400/70 uppercase tracking-wider border-b border-border bg-emerald-500/5">Your Squad</div>
                    {squadQuickPickList.map(p => (
                      <button
                        key={p.id}
                        data-testid={`select-${direction}-${idx}-${p.id}`}
                        className="w-full text-left px-2 py-1.5 hover:bg-secondary/30 flex items-center justify-between"
                        onClick={() => onSelect(p)}
                      >
                        <div>
                          <span className="text-[10px] font-mono font-bold text-foreground">{p.name}</span>
                          <span className="text-[8px] font-mono text-muted-foreground/40 ml-1">{p.team_short} · {p.position} · £{p.price.toFixed(1)}</span>
                        </div>
                        <span className="text-[9px] font-mono text-foreground/60">{p.projected_3gw.toFixed(1)}</span>
                      </button>
                    ))}
                  </>
                )}
                {results.map(p => (
                  <button
                    key={p.id}
                    data-testid={`select-${direction}-${idx}-${p.id}`}
                    className="w-full text-left px-2 py-1.5 hover:bg-secondary/30 flex items-center justify-between"
                    onClick={() => onSelect(p)}
                  >
                    <div>
                      <span className="text-[10px] font-mono font-bold text-foreground">{p.name}</span>
                      <span className="text-[8px] font-mono text-muted-foreground/40 ml-1">{p.team_short} · {p.position} · £{p.price.toFixed(1)}</span>
                    </div>
                    <span className="text-[9px] font-mono text-foreground/60">{p.projected_3gw.toFixed(1)}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="h-9 border-b border-border flex items-center justify-between px-3 shrink-0">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-3 h-3 text-muted-foreground/50" />
            <span className="text-[10px] font-bold text-muted-foreground font-mono uppercase tracking-wider">Top Transfer Targets</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              data-testid="toggle-differential"
              className={cn(
                "text-[8px] font-mono px-2 py-0.5 border transition-colors",
                diffMode ? "border-purple-500/30 text-purple-400 bg-purple-500/10" : "border-transparent text-muted-foreground/40 hover:text-muted-foreground"
              )}
              onClick={() => {
                setDiffMode(!diffMode);
                if (!diffMode) { setSortBy("differential"); setSortDir("desc"); }
              }}
            >
              DIFFERENTIALS
            </button>
            <div className="flex items-center gap-1">
              <span className="text-[8px] font-mono text-muted-foreground/40">Max £</span>
              <input
                data-testid="input-max-price"
                type="number"
                step="0.5"
                min="3.5"
                max="15"
                value={maxPrice}
                onChange={e => setMaxPrice(parseFloat(e.target.value) || 15)}
                className="w-12 bg-background border border-border px-1 py-0 text-[9px] font-mono text-foreground text-center focus:outline-none focus:border-foreground/30"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-1 px-3 py-2 border-b border-border shrink-0">
          {["ALL", "FWD", "MID", "DEF", "GKP"].map(pos => (
            <button
              key={pos}
              data-testid={`target-filter-${pos}`}
              className={cn(
                "text-[9px] font-mono px-2 py-0.5 border transition-colors uppercase",
                posFilter === pos ? "border-foreground/30 text-foreground bg-secondary/50" : "border-transparent text-muted-foreground/50 hover:text-muted-foreground"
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
                <th className="text-center py-1.5 px-1 font-normal w-10 cursor-pointer hover:text-foreground" onClick={() => toggleSort("form")}>
                  Frm<SortIcon field="form" />
                </th>
                <th className="text-center py-1.5 px-1 font-normal w-10 cursor-pointer hover:text-foreground" onClick={() => toggleSort("projected_pts")}>
                  Proj<SortIcon field="projected_pts" />
                </th>
                <th className="text-center py-1.5 px-1 font-normal w-10 cursor-pointer hover:text-foreground" onClick={() => toggleSort("projected_3gw")}>
                  3GW<SortIcon field="projected_3gw" />
                </th>
                <th className="text-center py-1.5 px-1 font-normal w-12 cursor-pointer hover:text-foreground" onClick={() => toggleSort("value_1gw")}>
                  V/GW<SortIcon field="value_1gw" />
                </th>
                <th className="text-center py-1.5 px-1 font-normal w-12 cursor-pointer hover:text-foreground" onClick={() => toggleSort("value_3gw")}>
                  V/3G<SortIcon field="value_3gw" />
                </th>
                {diffMode && (
                  <th className="text-center py-1.5 px-1 font-normal w-12 cursor-pointer hover:text-foreground" onClick={() => toggleSort("differential")}>
                    Diff<SortIcon field="differential" />
                  </th>
                )}
                <th className="text-right py-1.5 px-2 font-normal w-10 cursor-pointer hover:text-foreground" onClick={() => toggleSort("price")}>
                  £<SortIcon field="price" />
                </th>
              </tr>
            </thead>
            <tbody>
              {(diffMode ? sorted.filter(p => p.ownership_pct < 15) : sorted).slice(0, 50).map(p => (
                <tr key={p.id} className="border-b border-border/20 hover:bg-secondary/20 transition-colors" data-testid={`target-row-${p.id}`}>
                  <td className="py-1.5 px-2">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1">
                        <span className="text-foreground font-bold text-[10px] truncate">{p.name}</span>
                        {(p.position === "GKP" || p.position === "DEF" || p.position === "MID") && <DefconBadge level={p.defcon} />}
                      </div>
                      <span className="text-muted-foreground/40 text-[8px]">{p.team_short} · {p.position} · {p.ownership_pct.toFixed(0)}% owned</span>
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
                            isEasy ? "text-emerald-400/80 border-emerald-500/20" : isHard ? "text-rose-400/80 border-rose-500/20" : "text-foreground/50 border-border/50"
                          )}>{label}</span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="text-center py-1.5 px-1">
                    <span className={cn(p.form >= 6 ? "text-emerald-400/80" : p.form >= 4 ? "text-foreground/70" : "text-muted-foreground/50")}>{p.form.toFixed(1)}</span>
                  </td>
                  <td className="text-center py-1.5 px-1 text-foreground/70">{p.projected_pts.toFixed(1)}</td>
                  <td className="text-center py-1.5 px-1">
                    <span className={cn("font-bold", p.projected_3gw >= 15 ? "text-emerald-400" : p.projected_3gw >= 10 ? "text-foreground" : "text-muted-foreground/60")}>{p.projected_3gw.toFixed(1)}</span>
                  </td>
                  <td className="text-center py-1.5 px-1">
                    <span className={cn(p.value_1gw >= 1.0 ? "text-emerald-400/80" : "text-foreground/50")}>{p.value_1gw.toFixed(2)}</span>
                  </td>
                  <td className="text-center py-1.5 px-1">
                    <span className={cn("font-bold", p.value_3gw >= 2.5 ? "text-emerald-400" : p.value_3gw >= 1.5 ? "text-foreground" : "text-muted-foreground/60")}>{p.value_3gw.toFixed(2)}</span>
                  </td>
                  {diffMode && (
                    <td className="text-center py-1.5 px-1">
                      <span className="text-purple-400/80">{p.differential.toFixed(1)}</span>
                    </td>
                  )}
                  <td className="text-right py-1.5 px-2 text-foreground/60">£{p.price.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="w-80 border-l border-border bg-background flex flex-col shrink-0">
        <div className="h-9 border-b border-border flex items-center justify-between px-3 shrink-0">
          <div className="flex items-center gap-2">
            <Zap className="w-3 h-3 text-amber-400/60" />
            <span className="text-[10px] font-bold text-muted-foreground font-mono uppercase tracking-wider">Hit Simulator</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[8px] font-mono text-muted-foreground/40">FT:</span>
            <button data-testid="ft-minus" className="p-0.5 hover:bg-secondary/50 text-muted-foreground/50" onClick={() => setFreeTransfers(Math.max(0, freeTransfers - 1))}>
              <Minus className="w-3 h-3" />
            </button>
            <span className="text-[10px] font-mono text-foreground w-4 text-center" data-testid="text-free-transfers">{freeTransfers}</span>
            <button data-testid="ft-plus" className="p-0.5 hover:bg-secondary/50 text-muted-foreground/50" onClick={() => setFreeTransfers(Math.min(5, freeTransfers + 1))}>
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
          {transfers.map((t, idx) => (
            <div key={idx} className="border border-border bg-secondary/10 p-2 space-y-1.5" data-testid={`transfer-pair-${idx}`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[8px] font-mono text-muted-foreground/50 uppercase">Transfer {idx + 1}</span>
                {transfers.length > 1 && (
                  <button data-testid={`remove-transfer-${idx}`} className="p-0.5 hover:bg-secondary/50 text-muted-foreground/30 hover:text-rose-400" onClick={() => removeTransfer(idx)}>
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="space-y-1">
                <div className="text-[7px] font-mono text-rose-400/60 uppercase tracking-wider">Sell</div>
                {renderPlayerSearch("out", idx, t.out, (p) => setOut(idx, p), selectedInIds)}
              </div>
              <div className="flex justify-center">
                <ArrowRightLeft className="w-3 h-3 text-muted-foreground/20" />
              </div>
              <div className="space-y-1">
                <div className="text-[7px] font-mono text-emerald-400/60 uppercase tracking-wider">Buy</div>
                {renderPlayerSearch("in", idx, t.in_, (p) => setIn(idx, p), selectedOutIds)}
              </div>
              {t.out && t.in_ && (
                <div className="border-t border-border/30 pt-1.5 mt-1.5 flex justify-between text-[9px] font-mono">
                  <span className="text-muted-foreground/50">Net GW:</span>
                  <span className={cn(t.in_.projected_pts - t.out.projected_pts >= 0 ? "text-emerald-400" : "text-rose-400")}>
                    {(t.in_.projected_pts - t.out.projected_pts) >= 0 ? "+" : ""}{(t.in_.projected_pts - t.out.projected_pts).toFixed(1)}
                  </span>
                  <span className="text-muted-foreground/50">Net 3GW:</span>
                  <span className={cn(t.in_.projected_3gw - t.out.projected_3gw >= 0 ? "text-emerald-400" : "text-rose-400")}>
                    {(t.in_.projected_3gw - t.out.projected_3gw) >= 0 ? "+" : ""}{(t.in_.projected_3gw - t.out.projected_3gw).toFixed(1)}
                  </span>
                </div>
              )}
            </div>
          ))}

          <button
            data-testid="add-transfer"
            className="w-full border border-dashed border-border/50 py-2 text-[9px] font-mono text-muted-foreground/40 hover:text-muted-foreground hover:border-foreground/20 transition-colors flex items-center justify-center gap-1.5"
            onClick={addTransfer}
          >
            <Plus className="w-3 h-3" /> Add Transfer
          </button>
        </div>

        <div className="border-t border-border p-3 space-y-2 shrink-0 bg-background">
          <div className="text-[8px] font-mono text-muted-foreground/50 uppercase tracking-wider mb-2">Impact Summary</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-secondary/20 border border-border p-2" data-testid="summary-net-gw">
              <div className="text-[7px] font-mono text-muted-foreground/40 uppercase">Net GW Gain</div>
              <div className={cn("text-sm font-mono font-bold", netAfterHitGw >= 0 ? "text-emerald-400" : "text-rose-400")}>
                {netAfterHitGw >= 0 ? "+" : ""}{netAfterHitGw.toFixed(1)}
              </div>
            </div>
            <div className="bg-secondary/20 border border-border p-2" data-testid="summary-net-3gw">
              <div className="text-[7px] font-mono text-muted-foreground/40 uppercase">Net 3GW Gain</div>
              <div className={cn("text-sm font-mono font-bold", netAfterHit3gw >= 0 ? "text-emerald-400" : "text-rose-400")}>
                {netAfterHit3gw >= 0 ? "+" : ""}{netAfterHit3gw.toFixed(1)}
              </div>
            </div>
            <div className="bg-secondary/20 border border-border p-2" data-testid="summary-hit-cost">
              <div className="text-[7px] font-mono text-muted-foreground/40 uppercase">Hit Cost</div>
              <div className={cn("text-sm font-mono font-bold", hitCost > 0 ? "text-rose-400" : "text-foreground/40")}>
                {hitCost > 0 ? `-${hitCost}` : "0"}
              </div>
            </div>
            <div className="bg-secondary/20 border border-border p-2" data-testid="summary-breakeven">
              <div className="text-[7px] font-mono text-muted-foreground/40 uppercase">Break-even</div>
              <div className="text-sm font-mono font-bold text-foreground/60">
                {hitCost === 0 ? "—" : breakEvenGw > 0 ? `${breakEvenGw} GW` : "N/A"}
              </div>
            </div>
          </div>
          {hitCost > 0 && (
            <div className="text-[8px] font-mono text-muted-foreground/40 text-center pt-1">
              {transfers.length} transfers · {freeTransfers} free · {Math.max(0, transfers.length - freeTransfers)} hits
            </div>
          )}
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

interface LeakagePlayer {
  player: PlayerProjection;
  ppg_per_m: number;
  proj_per_m: number;
  proj3_per_m: number;
  waste_score: number;
  replacements: Array<PlayerProjection & { upgrade_gw: number; upgrade_3gw: number; saving: number }>;
}

function LeakageDetector({ players }: { players: PlayerProjection[] }) {
  const [posFilter, setPosFilter] = useState<string>("ALL");
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [priceBuffer, setPriceBuffer] = useState<number>(0.5);

  const leakages = useMemo(() => {
    const avgProjByPos: Record<string, number> = {};
    const countByPos: Record<string, number> = {};
    for (const p of players) {
      if (!avgProjByPos[p.position]) { avgProjByPos[p.position] = 0; countByPos[p.position] = 0; }
      avgProjByPos[p.position] += p.projected_3gw;
      countByPos[p.position]++;
    }
    for (const pos of Object.keys(avgProjByPos)) {
      avgProjByPos[pos] = countByPos[pos] > 0 ? avgProjByPos[pos] / countByPos[pos] : 0;
    }

    const results: LeakagePlayer[] = players
      .filter(p => p.minutes >= 200 && p.starts >= 5 && p.price >= 4.5)
      .map(p => {
        const ppg_per_m = p.price > 0 ? p.ppg / p.price : 0;
        const proj_per_m = p.price > 0 ? p.projected_pts / p.price : 0;
        const proj3_per_m = p.price > 0 ? p.projected_3gw / p.price : 0;

        const posAvg = avgProjByPos[p.position] || 1;
        const underperformance = Math.max(0, 1 - (p.projected_3gw / posAvg));
        const priceWeight = Math.max(0.5, p.price / 10);
        const waste_score = Math.round(underperformance * priceWeight * 100) / 10;

        const replacements = players
          .filter(r =>
            r.id !== p.id &&
            r.position === p.position &&
            r.price <= p.price + priceBuffer &&
            r.projected_3gw > p.projected_3gw &&
            r.minutes >= 200 &&
            r.starts >= 3
          )
          .map(r => ({
            ...r,
            upgrade_gw: Math.round((r.projected_pts - p.projected_pts) * 10) / 10,
            upgrade_3gw: Math.round((r.projected_3gw - p.projected_3gw) * 10) / 10,
            saving: Math.round((p.price - r.price) * 10) / 10,
          }))
          .sort((a, b) => b.upgrade_3gw - a.upgrade_3gw)
          .slice(0, 5);

        return { player: p, ppg_per_m, proj_per_m, proj3_per_m, waste_score, replacements };
      })
      .filter(l => l.waste_score > 2)
      .sort((a, b) => b.waste_score - a.waste_score);

    return results;
  }, [players, priceBuffer]);

  const filtered = posFilter === "ALL" ? leakages : leakages.filter(l => l.player.position === posFilter);

  const severityColor = (score: number) =>
    score >= 6 ? "text-rose-400" : score >= 4 ? "text-amber-400" : "text-amber-400/60";

  const severityLabel = (score: number) =>
    score >= 6 ? "SEVERE" : score >= 4 ? "HIGH" : "MODERATE";

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <div className="h-9 border-b border-border flex items-center justify-between px-3 shrink-0">
        <div className="flex items-center gap-2">
          <Droplets className="w-3 h-3 text-rose-400/60" />
          <span className="text-[10px] font-bold text-muted-foreground font-mono uppercase tracking-wider">Value Leakage</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[8px] font-mono text-muted-foreground/40">Budget +£</span>
          <input
            data-testid="input-price-buffer"
            type="number"
            step="0.5"
            min="0"
            max="3"
            value={priceBuffer}
            onChange={e => setPriceBuffer(parseFloat(e.target.value) || 0)}
            className="w-10 bg-background border border-border px-1 py-0 text-[9px] font-mono text-foreground text-center focus:outline-none focus:border-foreground/30"
          />
          <span className="text-[8px] font-mono text-muted-foreground/30">|</span>
          <span className="text-[8px] font-mono text-muted-foreground/40">{filtered.length} leaks found</span>
        </div>
      </div>

      <div className="flex gap-1 px-3 py-2 border-b border-border shrink-0">
        {["ALL", "FWD", "MID", "DEF", "GKP"].map(pos => (
          <button
            key={pos}
            data-testid={`leakage-filter-${pos}`}
            className={cn(
              "text-[9px] font-mono px-2 py-0.5 border transition-colors uppercase",
              posFilter === pos ? "border-foreground/30 text-foreground bg-secondary/50" : "border-transparent text-muted-foreground/50 hover:text-muted-foreground"
            )}
            onClick={() => setPosFilter(pos)}
          >
            {pos}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Shield className="w-6 h-6 text-emerald-400/30 mb-3" />
            <span className="text-[10px] font-mono text-muted-foreground/50">No significant leakage detected</span>
            <span className="text-[8px] font-mono text-muted-foreground/30 mt-1">All players are delivering reasonable value</span>
          </div>
        ) : (
          <div className="divide-y divide-border/30">
            {filtered.map(leak => {
              const p = leak.player;
              const isExpanded = expandedId === p.id;
              return (
                <div key={p.id} data-testid={`leakage-row-${p.id}`}>
                  <button
                    data-testid={`leakage-toggle-${p.id}`}
                    className="w-full text-left px-3 py-2.5 hover:bg-secondary/20 transition-colors flex items-start gap-3"
                    onClick={() => setExpandedId(isExpanded ? null : p.id)}
                  >
                    <div className="pt-0.5 shrink-0">
                      <ChevronRight className={cn("w-3 h-3 text-muted-foreground/30 transition-transform", isExpanded && "rotate-90")} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[11px] font-mono font-bold text-foreground">{p.name}</span>
                        {(p.position === "GKP" || p.position === "DEF" || p.position === "MID") && <DefconBadge level={p.defcon} />}
                        <span className={cn("text-[7px] font-mono border px-1 py-0 uppercase", severityColor(leak.waste_score),
                          leak.waste_score >= 6 ? "border-rose-500/20" : leak.waste_score >= 4 ? "border-amber-500/20" : "border-amber-500/10"
                        )}>
                          {severityLabel(leak.waste_score)}
                        </span>
                      </div>
                      <div className="text-[8px] font-mono text-muted-foreground/40">
                        {p.team_short} · {p.position} · £{p.price.toFixed(1)} · {p.ownership_pct.toFixed(0)}% owned
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="flex items-center gap-3 text-[9px] font-mono">
                        <div>
                          <div className="text-muted-foreground/40 text-[7px] uppercase">Proj</div>
                          <div className={cn(p.projected_pts < 3 ? "text-rose-400/70" : "text-foreground/60")}>{p.projected_pts.toFixed(1)}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground/40 text-[7px] uppercase">3GW</div>
                          <div className={cn(p.projected_3gw < 10 ? "text-rose-400/70" : "text-foreground/60")}>{p.projected_3gw.toFixed(1)}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground/40 text-[7px] uppercase">V/3G</div>
                          <div className={cn(leak.proj3_per_m < 1.5 ? "text-rose-400/70" : "text-foreground/60")}>{leak.proj3_per_m.toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground/40 text-[7px] uppercase">Leak</div>
                          <div className={severityColor(leak.waste_score)}>{leak.waste_score.toFixed(1)}</div>
                        </div>
                      </div>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-3 pb-3 pl-9">
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className="flex items-center gap-1 flex-wrap text-[8px] font-mono">
                          <span className="text-muted-foreground/40">Fixtures:</span>
                          {p.fixtures_3gw.map((fx, i) => {
                            const isEasy = fx.endsWith("+");
                            const isHard = fx.endsWith("-");
                            const label = fx.replace(/[+-]$/, "");
                            return (
                              <span key={i} className={cn(
                                "px-1 py-0 border",
                                isEasy ? "text-emerald-400/80 border-emerald-500/20" : isHard ? "text-rose-400/80 border-rose-500/20" : "text-foreground/50 border-border/50"
                              )}>{label}</span>
                            );
                          })}
                        </div>
                        <span className="text-[8px] font-mono text-muted-foreground/30">|</span>
                        <span className="text-[8px] font-mono text-muted-foreground/40">
                          Form {p.form.toFixed(1)} · PPG {p.ppg.toFixed(1)} · xGI {p.xGI.toFixed(1)}
                        </span>
                      </div>

                      {leak.replacements.length > 0 ? (
                        <div className="border border-border bg-secondary/10">
                          <div className="px-2 py-1.5 border-b border-border/30 flex items-center gap-1.5">
                            <TrendingUp className="w-3 h-3 text-emerald-400/50" />
                            <span className="text-[8px] font-mono text-muted-foreground/60 uppercase tracking-wider">Suggested Replacements</span>
                          </div>
                          <table className="w-full text-[9px] font-mono">
                            <thead>
                              <tr className="border-b border-border/20 text-muted-foreground/40 uppercase text-[7px]">
                                <th className="text-left py-1 px-2 font-normal">Player</th>
                                <th className="text-center py-1 px-1 font-normal">Price</th>
                                <th className="text-center py-1 px-1 font-normal">3GW</th>
                                <th className="text-center py-1 px-1 font-normal">+GW</th>
                                <th className="text-center py-1 px-1 font-normal">+3GW</th>
                                <th className="text-right py-1 px-2 font-normal">Save</th>
                              </tr>
                            </thead>
                            <tbody>
                              {leak.replacements.map(r => (
                                <tr key={r.id} className="border-b border-border/10 hover:bg-secondary/20" data-testid={`replacement-${p.id}-${r.id}`}>
                                  <td className="py-1.5 px-2">
                                    <div className="flex items-center gap-1">
                                      <span className="text-foreground font-bold truncate">{r.name}</span>
                                      <span className="text-muted-foreground/30 text-[7px]">{r.team_short}</span>
                                    </div>
                                  </td>
                                  <td className="text-center py-1.5 px-1 text-foreground/60">£{r.price.toFixed(1)}</td>
                                  <td className="text-center py-1.5 px-1">
                                    <span className={cn("font-bold", r.projected_3gw >= 15 ? "text-emerald-400" : "text-foreground")}>{r.projected_3gw.toFixed(1)}</span>
                                  </td>
                                  <td className="text-center py-1.5 px-1">
                                    <span className="text-emerald-400">+{r.upgrade_gw.toFixed(1)}</span>
                                  </td>
                                  <td className="text-center py-1.5 px-1">
                                    <span className="text-emerald-400 font-bold">+{r.upgrade_3gw.toFixed(1)}</span>
                                  </td>
                                  <td className="text-right py-1.5 px-2">
                                    <span className={cn(r.saving > 0 ? "text-emerald-400/70" : r.saving < 0 ? "text-amber-400/70" : "text-muted-foreground/40")}>
                                      {r.saving > 0 ? `+£${r.saving.toFixed(1)}` : r.saving < 0 ? `-£${Math.abs(r.saving).toFixed(1)}` : "£0.0"}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="border border-border/30 px-3 py-2 text-[9px] font-mono text-muted-foreground/40 text-center">
                          No better options available at this price point
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

interface SquadPlayer {
  id: number;
  name: string;
  team_short: string;
  position: string;
  price: number;
  form: number;
  projected_pts: number;
  projected_3gw: number;
  ownership_pct: number;
  prob_return: number;
  xGI: number;
  fixtures_3gw: string[];
  slot: number;
  is_starter: boolean;
  is_captain: boolean;
  is_vice_captain: boolean;
}

type Formation = "4-4-2" | "4-3-3" | "3-5-2" | "3-4-3" | "5-3-2" | "5-4-1" | "4-5-1";

const FORMATIONS: Record<Formation, { DEF: number; MID: number; FWD: number }> = {
  "4-4-2": { DEF: 4, MID: 4, FWD: 2 },
  "4-3-3": { DEF: 4, MID: 3, FWD: 3 },
  "3-5-2": { DEF: 3, MID: 5, FWD: 2 },
  "3-4-3": { DEF: 3, MID: 4, FWD: 3 },
  "5-3-2": { DEF: 5, MID: 3, FWD: 2 },
  "5-4-1": { DEF: 5, MID: 4, FWD: 1 },
  "4-5-1": { DEF: 4, MID: 5, FWD: 1 },
};

function detectFormation(starters: { position: string }[]): Formation {
  const def = starters.filter(p => p.position === "DEF").length;
  const mid = starters.filter(p => p.position === "MID").length;
  const fwd = starters.filter(p => p.position === "FWD").length;
  for (const [f, req] of Object.entries(FORMATIONS)) {
    if (req.DEF === def && req.MID === mid && req.FWD === fwd) return f as Formation;
  }
  return "4-4-2";
}

const VALID_POSITIONS = new Set(["GKP", "DEF", "MID", "FWD"]);
function normalizePosition(pos: string): string {
  if (VALID_POSITIONS.has(pos)) return pos;
  const map: Record<string, string> = { GK: "GKP", Goalkeeper: "GKP", Defender: "DEF", Midfielder: "MID", Forward: "FWD" };
  return map[pos] || "MID";
}

function buildSquadFromLivePicks(
  picks: Array<{ element: number; position: number; is_captain: boolean; is_vice_captain: boolean; element_type: string; name: string; team_short: string; price: number; form: number; total_points: number; ownership_pct: number }>,
  players: PlayerProjection[]
): { squad: SquadPlayer[]; formation: Formation } | null {
  if (!picks || picks.length < 15) return null;

  const playerMap = new Map(players.map(p => [p.id, p]));
  const squad: SquadPlayer[] = [];
  let captainCount = 0;
  let vcCount = 0;

  for (const pick of picks) {
    const proj = playerMap.get(pick.element);
    const is_starter = pick.position <= 11;
    const rawPos = proj?.position || pick.element_type;
    const position = normalizePosition(rawPos);

    const isCaptain = pick.is_captain && captainCount === 0;
    const isVC = pick.is_vice_captain && vcCount === 0 && !isCaptain;
    if (isCaptain) captainCount++;
    if (isVC) vcCount++;

    squad.push({
      id: pick.element,
      name: proj?.name || pick.name,
      team_short: proj?.team_short || pick.team_short,
      position,
      price: proj?.price || pick.price,
      form: proj?.form || pick.form,
      projected_pts: proj?.projected_pts || 0,
      projected_3gw: proj?.projected_3gw || 0,
      ownership_pct: proj?.ownership_pct || pick.ownership_pct,
      prob_return: proj?.prob_return || 0,
      xGI: proj?.xGI || 0,
      fixtures_3gw: proj?.fixtures_3gw || [],
      slot: pick.position,
      is_starter,
      is_captain: isCaptain,
      is_vice_captain: isVC,
    });
  }

  const starters = squad.filter(p => p.is_starter);
  const formation = detectFormation(starters);
  return { squad, formation };
}

function buildSquadFromProjections(players: PlayerProjection[], formation: Formation): SquadPlayer[] {
  const fReq = FORMATIONS[formation];
  const byPos: Record<string, PlayerProjection[]> = { GKP: [], DEF: [], MID: [], FWD: [] };
  for (const p of players) {
    if (byPos[p.position]) byPos[p.position].push(p);
  }
  for (const pos of Object.keys(byPos)) {
    byPos[pos].sort((a, b) => b.projected_pts - a.projected_pts);
  }

  const squad: SquadPlayer[] = [];
  let slot = 1;

  const gkStarters = byPos.GKP.slice(0, 1);
  for (const p of gkStarters) {
    squad.push({ ...p, slot: slot++, is_starter: true, is_captain: false, is_vice_captain: false });
  }

  const defStarters = byPos.DEF.slice(0, fReq.DEF);
  for (const p of defStarters) {
    squad.push({ ...p, slot: slot++, is_starter: true, is_captain: false, is_vice_captain: false });
  }

  const midStarters = byPos.MID.slice(0, fReq.MID);
  for (const p of midStarters) {
    squad.push({ ...p, slot: slot++, is_starter: true, is_captain: false, is_vice_captain: false });
  }

  const fwdStarters = byPos.FWD.slice(0, fReq.FWD);
  for (const p of fwdStarters) {
    squad.push({ ...p, slot: slot++, is_starter: true, is_captain: false, is_vice_captain: false });
  }

  if (squad.length > 0) {
    const bestStarter = [...squad].sort((a, b) => b.projected_pts - a.projected_pts);
    if (bestStarter.length > 0) bestStarter[0].is_captain = true;
    if (bestStarter.length > 1) bestStarter[1].is_vice_captain = true;
  }

  const starterIds = new Set(squad.map(s => s.id));

  const benchGk = byPos.GKP.filter(p => !starterIds.has(p.id)).slice(0, 1);
  for (const p of benchGk) {
    squad.push({ ...p, slot: slot++, is_starter: false, is_captain: false, is_vice_captain: false });
  }

  const benchOutfield = [...byPos.DEF, ...byPos.MID, ...byPos.FWD]
    .filter(p => !starterIds.has(p.id))
    .sort((a, b) => b.projected_pts - a.projected_pts)
    .slice(0, 3);
  for (const p of benchOutfield) {
    squad.push({ ...p, slot: slot++, is_starter: false, is_captain: false, is_vice_captain: false });
  }

  return squad;
}

function isValidFormation(starters: SquadPlayer[]): boolean {
  const counts: Record<string, number> = { GKP: 0, DEF: 0, MID: 0, FWD: 0 };
  for (const p of starters) counts[p.position] = (counts[p.position] || 0) + 1;
  return counts.GKP === 1 && counts.DEF >= 3 && counts.MID >= 2 && counts.FWD >= 1 && starters.length === 11;
}

function PitchPlayerCard({ 
  player, 
  isSelected, 
  onSelect, 
  onCaptain, 
  onViceCaptain,
  compact 
}: { 
  player: SquadPlayer; 
  isSelected: boolean;
  onSelect: () => void; 
  onCaptain: () => void;
  onViceCaptain: () => void;
  compact?: boolean;
}) {
  const ptColor = player.projected_pts >= 6 ? "text-emerald-400" : player.projected_pts >= 4 ? "text-foreground" : "text-muted-foreground/60";

  return (
    <div
      data-testid={`squad-player-${player.id}`}
      onClick={onSelect}
      className={cn(
        "relative cursor-pointer transition-all duration-150 group",
        compact ? "w-[72px]" : "w-[82px]",
        isSelected 
          ? "ring-1 ring-amber-400/60 bg-amber-500/10" 
          : "hover:bg-secondary/30"
      )}
    >
      <div className={cn(
        "border border-border bg-background/90 backdrop-blur-sm",
        compact ? "px-1.5 py-1" : "px-2 py-1.5"
      )}>
        <div className="flex items-center gap-0.5 mb-0.5">
          {player.is_captain && (
            <span className="text-[7px] font-mono font-bold text-amber-400 bg-amber-400/10 border border-amber-400/30 px-0.5 leading-tight" data-testid={`captain-badge-${player.id}`}>C</span>
          )}
          {player.is_vice_captain && (
            <span className="text-[7px] font-mono font-bold text-blue-400 bg-blue-400/10 border border-blue-400/30 px-0.5 leading-tight" data-testid={`vc-badge-${player.id}`}>V</span>
          )}
          <span className={cn("font-mono font-bold truncate", compact ? "text-[8px]" : "text-[9px]")}>
            {player.name}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[7px] font-mono text-muted-foreground/50">{player.team_short}</span>
          <span className={cn("font-mono font-bold tabular-nums", compact ? "text-[9px]" : "text-[10px]", ptColor)}>
            {player.projected_pts.toFixed(1)}
          </span>
        </div>
        <div className="flex items-center justify-between mt-0.5">
          <span className="text-[6px] font-mono text-muted-foreground/30">£{player.price.toFixed(1)}</span>
          <span className="text-[6px] font-mono text-muted-foreground/30">{player.form.toFixed(1)}f</span>
        </div>
      </div>

      <div className="absolute -top-1 -right-1 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
        <button
          data-testid={`set-captain-${player.id}`}
          className="w-4 h-4 bg-amber-500/80 text-black flex items-center justify-center text-[7px] font-bold hover:bg-amber-400"
          onClick={(e) => { e.stopPropagation(); onCaptain(); }}
          title="Set Captain"
        >
          C
        </button>
        <button
          data-testid={`set-vc-${player.id}`}
          className="w-4 h-4 bg-blue-500/80 text-white flex items-center justify-center text-[7px] font-bold hover:bg-blue-400"
          onClick={(e) => { e.stopPropagation(); onViceCaptain(); }}
          title="Set Vice Captain"
        >
          V
        </button>
      </div>
    </div>
  );
}

function SquadTestMode({ players }: { players: PlayerProjection[] }) {
  const teamId = useMemo(() => {
    const stored = localStorage.getItem("bespoke-fpl-team-id");
    if (stored) {
      const id = parseInt(stored);
      if (!isNaN(id) && id > 0) return id;
    }
    return null;
  }, []);

  const { data: teamData } = useQuery<any>({
    queryKey: [`/api/fpl/team/${teamId}`],
    enabled: !!teamId,
  });

  const liveSquadResult = useMemo(() => {
    if (!teamData?.picks || !players.length) return null;
    return buildSquadFromLivePicks(teamData.picks, players);
  }, [teamData, players]);

  type ChipType = "none" | "tc" | "bb" | "fh" | "wc";
  const [formation, setFormation] = useState<Formation>("4-4-2");
  const [squad, setSquad] = useState<SquadPlayer[]>(() => buildSquadFromProjections(players, "4-4-2"));
  const [liveLoaded, setLiveLoaded] = useState(false);
  const [userEdited, setUserEdited] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showReplacePicker, setShowReplacePicker] = useState(false);
  const [activeChip, setActiveChip] = useState<ChipType>("none");
  const [scoutOpen, setScoutOpen] = useState(false);
  const [scoutContent, setScoutContent] = useState("");
  const [scoutStreaming, setScoutStreaming] = useState(false);
  const scoutScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!liveLoaded && !userEdited && liveSquadResult) {
      setSquad(liveSquadResult.squad);
      setFormation(liveSquadResult.formation);
      setLiveLoaded(true);
    }
  }, [liveLoaded, userEdited, liveSquadResult]);

  const changeFormation = useCallback((f: Formation) => {
    setFormation(f);
    const [d, m, fw] = f.split("-").map(Number);
    const needed: Record<string, number> = { GKP: 1, DEF: d, MID: m, FWD: fw };

    setSquad(prev => {
      const allByPos: Record<string, SquadPlayer[]> = { GKP: [], DEF: [], MID: [], FWD: [] };
      for (const p of prev) {
        allByPos[p.position]?.push(p);
      }
      for (const pos of Object.keys(allByPos)) {
        allByPos[pos].sort((a, b) => b.projected_pts - a.projected_pts);
      }

      const newSquad: SquadPlayer[] = [];
      let slot = 0;
      for (const pos of ["GKP", "DEF", "MID", "FWD"] as const) {
        const count = needed[pos];
        const posPlayers = allByPos[pos];
        for (let i = 0; i < posPlayers.length; i++) {
          newSquad.push({
            ...posPlayers[i],
            slot: slot++,
            is_starter: i < count,
          });
        }
      }

      const hasCaptain = newSquad.some(p => p.is_captain && p.is_starter);
      const hasVc = newSquad.some(p => p.is_vice_captain && p.is_starter);
      if (!hasCaptain) {
        for (const p of newSquad) p.is_captain = false;
        const bestStarter = newSquad.filter(p => p.is_starter).sort((a, b) => b.projected_pts - a.projected_pts)[0];
        if (bestStarter) bestStarter.is_captain = true;
      }
      if (!hasVc) {
        for (const p of newSquad) p.is_vice_captain = false;
        const bestNonCap = newSquad.filter(p => p.is_starter && !p.is_captain).sort((a, b) => b.projected_pts - a.projected_pts)[0];
        if (bestNonCap) bestNonCap.is_vice_captain = true;
      }

      return newSquad;
    });
    setSelectedPlayer(null);
  }, []);

  const resetSquad = useCallback(() => {
    if (liveSquadResult) {
      setSquad(liveSquadResult.squad);
      setFormation(liveSquadResult.formation);
    } else {
      setSquad(buildSquadFromProjections(players, formation));
    }
    setSelectedPlayer(null);
    setSearchQuery("");
    setShowReplacePicker(false);
    setUserEdited(false);
  }, [players, formation, liveSquadResult]);

  const starters = squad.filter(p => p.is_starter);
  const bench = squad.filter(p => !p.is_starter);

  const startersByPosition = useMemo(() => {
    const gk = starters.filter(p => p.position === "GKP");
    const def = starters.filter(p => p.position === "DEF");
    const mid = starters.filter(p => p.position === "MID");
    const fwd = starters.filter(p => p.position === "FWD");
    return { gk, def, mid, fwd };
  }, [starters]);

  const totalProjected = useMemo(() => {
    let pts = 0;
    const scorers = activeChip === "bb" ? squad : starters;
    for (const p of scorers) {
      const captainMult = p.is_captain ? (activeChip === "tc" ? 3 : 2) : 1;
      pts += p.projected_pts * captainMult;
    }
    return pts;
  }, [starters, squad, activeChip]);

  const total3GW = useMemo(() => {
    let pts = 0;
    const scorers = activeChip === "bb" ? squad : starters;
    for (const p of scorers) {
      const captainMult = p.is_captain ? (activeChip === "tc" ? 3 : 2) : 1;
      pts += p.projected_3gw * captainMult;
    }
    return pts;
  }, [starters, squad, activeChip]);

  const chipDelta = useMemo(() => {
    if (activeChip === "none") return 0;
    let base = 0;
    for (const p of starters) {
      const mult = p.is_captain ? 2 : 1;
      base += p.projected_pts * mult;
    }
    return totalProjected - base;
  }, [totalProjected, starters, activeChip]);

  const totalValue = useMemo(() => squad.reduce((s, p) => s + p.price, 0), [squad]);
  const liveBudget = useMemo(() => {
    if (teamData?.entry) {
      return (teamData.entry.team_value + teamData.entry.bank);
    }
    return 100.0;
  }, [teamData]);
  const remaining = liveBudget - totalValue;

  const violations = useMemo(() => {
    const issues: Array<{ type: "team_limit" | "budget" | "squad_size"; message: string; severity: "error" | "warning" }> = [];

    if (activeChip !== "fh") {
      const teamCounts: Record<string, string[]> = {};
      for (const p of squad) {
        if (!teamCounts[p.team_short]) teamCounts[p.team_short] = [];
        teamCounts[p.team_short].push(p.name);
      }
      for (const [team, names] of Object.entries(teamCounts)) {
        if (names.length > 3) {
          issues.push({
            type: "team_limit",
            message: `${team}: ${names.length} players (max 3) — ${names.join(", ")}`,
            severity: "error",
          });
        }
      }
    }

    if (remaining < 0 && activeChip !== "fh" && activeChip !== "wc") {
      issues.push({
        type: "budget",
        message: `Over budget by £${Math.abs(remaining).toFixed(1)}m`,
        severity: "error",
      });
    }

    if (squad.length !== 15) {
      issues.push({
        type: "squad_size",
        message: `Squad has ${squad.length} players (need 15)`,
        severity: "error",
      });
    }

    const gkCount = squad.filter(p => p.position === "GKP").length;
    const defCount = squad.filter(p => p.position === "DEF").length;
    const midCount = squad.filter(p => p.position === "MID").length;
    const fwdCount = squad.filter(p => p.position === "FWD").length;
    if (gkCount !== 2) issues.push({ type: "squad_size", message: `${gkCount} GKs (need 2)`, severity: "error" });
    if (defCount !== 5) issues.push({ type: "squad_size", message: `${defCount} DEFs (need 5)`, severity: "error" });
    if (midCount !== 5) issues.push({ type: "squad_size", message: `${midCount} MIDs (need 5)`, severity: "error" });
    if (fwdCount !== 3) issues.push({ type: "squad_size", message: `${fwdCount} FWDs (need 3)`, severity: "error" });

    return issues;
  }, [squad, remaining, activeChip]);

  const handleSelectPlayer = useCallback((id: number) => {
    if (selectedPlayer === id) {
      setSelectedPlayer(null);
      return;
    }
    if (selectedPlayer !== null) {
      setSquad(prev => {
        const p1 = prev.find(p => p.id === selectedPlayer);
        const p2 = prev.find(p => p.id === id);
        if (!p1 || !p2) return prev;

        setUserEdited(true);
        const bothStarters = p1.is_starter && p2.is_starter;
        const bothBench = !p1.is_starter && !p2.is_starter;

        if (bothStarters || bothBench) {
          return prev.map(p => {
            if (p.id === p1.id) return { ...p, slot: p2.slot };
            if (p.id === p2.id) return { ...p, slot: p1.slot };
            return p;
          });
        }

        const starter = p1.is_starter ? p1 : p2;
        const benchP = p1.is_starter ? p2 : p1;

        let newSquad = prev.map(p => {
          if (p.id === starter.id) return { ...p, is_starter: false, slot: benchP.slot, is_captain: false, is_vice_captain: false };
          if (p.id === benchP.id) return { ...p, is_starter: true, slot: starter.slot, is_captain: false, is_vice_captain: false };
          return p;
        });

        if (!isValidFormation(newSquad.filter(p => p.is_starter))) {
          return prev;
        }

        const newStarters = newSquad.filter(p => p.is_starter);
        const hasCaptain = newStarters.some(p => p.is_captain);
        if (!hasCaptain) {
          const best = [...newStarters].sort((a, b) => b.projected_pts - a.projected_pts);
          if (best.length > 0) {
            newSquad = newSquad.map(p => p.id === best[0].id ? { ...p, is_captain: true } : p);
          }
        }
        const hasVC = newSquad.filter(p => p.is_starter).some(p => p.is_vice_captain);
        if (!hasVC) {
          const best = newSquad.filter(p => p.is_starter && !p.is_captain).sort((a, b) => b.projected_pts - a.projected_pts);
          if (best.length > 0) {
            newSquad = newSquad.map(p => p.id === best[0].id ? { ...p, is_vice_captain: true } : p);
          }
        }

        return newSquad;
      });
      setSelectedPlayer(null);
    } else {
      setSelectedPlayer(id);
    }
  }, [selectedPlayer]);

  const setCaptain = useCallback((id: number) => {
    setSquad(prev => {
      const target = prev.find(p => p.id === id);
      if (!target || !target.is_starter) return prev;
      const currentCaptain = prev.find(p => p.is_captain);
      return prev.map(p => ({
        ...p,
        is_captain: p.id === id,
        is_vice_captain: p.id === id ? false : (p.id === currentCaptain?.id ? true : (p.is_vice_captain && p.id !== id)),
      }));
    });
  }, []);

  const setViceCaptain = useCallback((id: number) => {
    setSquad(prev => {
      const target = prev.find(p => p.id === id);
      if (!target || !target.is_starter) return prev;
      if (target.is_captain) return prev;
      return prev.map(p => ({
        ...p,
        is_vice_captain: p.id === id ? true : false,
      }));
    });
  }, []);

  const replacePlayer = useCallback((oldId: number, newPlayer: PlayerProjection) => {
    setUserEdited(true);
    setSquad(prev => {
      const old = prev.find(p => p.id === oldId);
      if (!old) return prev;
      const alreadyInSquad = prev.find(p => p.id === newPlayer.id);
      if (alreadyInSquad) return prev;

      return prev.map(p => {
        if (p.id === oldId) {
          return {
            ...newPlayer,
            slot: old.slot,
            is_starter: old.is_starter,
            is_captain: old.is_captain,
            is_vice_captain: old.is_vice_captain,
          };
        }
        return p;
      });
    });
    setSelectedPlayer(null);
    setShowReplacePicker(false);
    setSearchQuery("");
  }, []);

  const selectedPlayerData = selectedPlayer !== null ? squad.find(p => p.id === selectedPlayer) : null;

  const squadIds = new Set(squad.map(p => p.id));
  const teamCountsForReplace = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of squad) {
      counts[p.team_short] = (counts[p.team_short] || 0) + 1;
    }
    return counts;
  }, [squad]);

  const replaceOptions = useMemo(() => {
    if (!selectedPlayerData) return [];
    const q = searchQuery.toLowerCase();
    const removedTeam = selectedPlayerData.team_short;
    const maxAffordable = remaining + selectedPlayerData.price;

    return players
      .filter(p => !squadIds.has(p.id) && p.position === selectedPlayerData.position)
      .filter(p => q.length < 2 || p.name.toLowerCase().includes(q) || p.team_short.toLowerCase().includes(q))
      .map(p => {
        const teamCount = (teamCountsForReplace[p.team_short] || 0) - (p.team_short === removedTeam ? 1 : 0);
        const overTeamLimit = (activeChip === "fh" || activeChip === "wc") ? false : teamCount >= 3;
        const overBudget = (activeChip === "fh" || activeChip === "wc") ? false : p.price > maxAffordable;
        return { ...p, overTeamLimit, overBudget };
      })
      .sort((a, b) => {
        const aBlocked = a.overTeamLimit || a.overBudget ? 1 : 0;
        const bBlocked = b.overTeamLimit || b.overBudget ? 1 : 0;
        if (aBlocked !== bBlocked) return aBlocked - bBlocked;
        return b.projected_pts - a.projected_pts;
      })
      .slice(0, 30);
  }, [selectedPlayerData, players, squadIds, searchQuery, remaining, teamCountsForReplace, activeChip]);

  const askScout = useCallback(async () => {
    if (scoutStreaming) return;
    setScoutOpen(true);
    setScoutStreaming(true);
    setScoutContent("");

    const squadSummary = squad.map(p => {
      const role = p.is_captain ? "(C)" : p.is_vice_captain ? "(VC)" : "";
      const spot = p.is_starter ? "XI" : "Bench";
      return `${p.name} ${role} [${p.position}, ${p.team_short}, £${p.price.toFixed(1)}m, proj ${p.projected_pts.toFixed(1)}pts, 3gw ${p.projected_3gw.toFixed(1)}] ${spot}`;
    }).join("\n");

    const chipLabel = activeChip !== "none" ? `Active chip: ${activeChip.toUpperCase()}` : "No chip active";
    const prompt = `Analyze my FPL squad for this gameweek and give me concise, actionable suggestions. Focus on:\n1. Captain choice — is my current captain optimal?\n2. Transfer targets — which 1-2 transfers would most improve my projected points?\n3. Chip advice — should I play any chip this week (TC/BB/FH/WC) and why?\n4. Bench order — are my bench players optimally ordered?\n5. Any risks or issues you see.\n\nBe specific with player names and numbers. Keep it under 200 words.\n\n${chipLabel}\nFormation: ${formation}\nBudget remaining: £${remaining.toFixed(1)}m\nProjected GW: ${totalProjected.toFixed(1)} pts\n\nSquad:\n${squadSummary}`;

    try {
      const convRes = await apiRequest("POST", "/api/scout/conversations", { title: "Squad Analysis" });
      const conv = await convRes.json();
      const storedTeamId = localStorage.getItem("bespoke-fpl-team-id");

      const response = await fetch(`/api/scout/chat/${conv.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: prompt, teamId: storedTeamId || undefined }),
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder();
      let fullText = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const json = JSON.parse(line.slice(6));
            if (json.type === "chunk") {
              fullText += json.text;
              setScoutContent(fullText);
            } else if (json.type === "done") {
              setScoutContent(json.text);
            } else if (json.type === "error") {
              setScoutContent(`Error: ${json.text}`);
            }
          } catch {}
        }
      }
    } catch (error: any) {
      setScoutContent(`Connection error: ${error.message}`);
    } finally {
      setScoutStreaming(false);
    }
  }, [squad, activeChip, formation, remaining, totalProjected, scoutStreaming]);

  useEffect(() => {
    if (scoutScrollRef.current) {
      scoutScrollRef.current.scrollTop = scoutScrollRef.current.scrollHeight;
    }
  }, [scoutContent]);

  const renderPitchRow = (rowPlayers: SquadPlayer[], label: string) => (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[7px] font-mono text-muted-foreground/30 uppercase tracking-widest">{label}</span>
      <div className="flex items-center justify-center gap-2 flex-wrap">
        {rowPlayers.map(p => (
          <PitchPlayerCard
            key={p.id}
            player={p}
            isSelected={selectedPlayer === p.id}
            onSelect={() => handleSelectPlayer(p.id)}
            onCaptain={() => setCaptain(p.id)}
            onViceCaptain={() => setViceCaptain(p.id)}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="h-9 border-b border-border flex items-center justify-between px-3 shrink-0">
          <div className="flex items-center gap-3">
            <Users className="w-3 h-3 text-muted-foreground/50" />
            <span className="text-[10px] font-bold text-muted-foreground font-mono uppercase tracking-wider">Squad Test Mode</span>
            {liveLoaded && !userEdited && (
              <span className="text-[8px] font-mono text-green-500/80 border border-green-500/30 px-1.5 py-0.5 bg-green-500/5">LIVE SQUAD</span>
            )}
            {!teamId && (
              <span className="text-[8px] font-mono text-amber-500/80 border border-amber-500/30 px-1.5 py-0.5 bg-amber-500/5">NO TEAM ID</span>
            )}
            {violations.length > 0 && (
              <span className="text-[8px] font-mono text-rose-400 border border-rose-500/30 px-1.5 py-0.5 bg-rose-500/5" data-testid="badge-violations">{violations.length} VIOLATION{violations.length > 1 ? "S" : ""}</span>
            )}
            {violations.length === 0 && squad.length === 15 && (
              <span className="text-[8px] font-mono text-emerald-400 border border-emerald-500/30 px-1.5 py-0.5 bg-emerald-500/5" data-testid="badge-valid">VALID</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="flex border border-border">
              {(Object.keys(FORMATIONS) as Formation[]).map(f => (
                <button
                  key={f}
                  data-testid={`formation-${f}`}
                  className={cn(
                    "text-[8px] font-mono px-2 py-0.5 transition-colors border-r border-border last:border-r-0",
                    formation === f ? "bg-foreground text-background font-bold" : "text-muted-foreground/50 hover:text-foreground hover:bg-secondary/20"
                  )}
                  onClick={() => changeFormation(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="flex border border-border">
              {([
                { key: "none" as ChipType, label: "No Chip" },
                { key: "tc" as ChipType, label: "TC" },
                { key: "bb" as ChipType, label: "BB" },
                { key: "fh" as ChipType, label: "FH" },
                { key: "wc" as ChipType, label: "WC" },
              ]).map(c => (
                <button
                  key={c.key}
                  data-testid={`chip-${c.key}`}
                  className={cn(
                    "text-[8px] font-mono px-2 py-0.5 transition-colors border-r border-border last:border-r-0",
                    activeChip === c.key
                      ? c.key === "none" ? "bg-foreground/10 text-foreground font-bold" : "bg-amber-500/20 text-amber-400 font-bold border-amber-500/30"
                      : "text-muted-foreground/50 hover:text-foreground hover:bg-secondary/20"
                  )}
                  onClick={() => setActiveChip(c.key)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <button
              data-testid="reset-squad"
              className="text-[8px] font-mono px-2 py-0.5 border border-border text-muted-foreground/50 hover:text-foreground hover:bg-secondary/20 flex items-center gap-1"
              onClick={resetSquad}
            >
              <RefreshCw className="w-2.5 h-2.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto relative">
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/20 via-emerald-900/10 to-emerald-950/20" />
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 40px, rgba(255,255,255,0.1) 40px, rgba(255,255,255,0.1) 41px)',
          }} />

          <div className="relative z-10 flex flex-col items-center justify-center gap-6 py-6 min-h-full">
            {renderPitchRow(startersByPosition.fwd, "forwards")}
            {renderPitchRow(startersByPosition.mid, "midfield")}
            {renderPitchRow(startersByPosition.def, "defence")}
            {renderPitchRow(startersByPosition.gk, "goalkeeper")}

            <div className="w-full border-t border-dashed border-muted-foreground/20 mt-2" />

            <div className={cn("flex flex-col items-center gap-1", activeChip === "bb" && "bg-amber-500/5 border border-amber-500/20 px-4 py-2")}>
              <span className={cn("text-[7px] font-mono uppercase tracking-widest", activeChip === "bb" ? "text-amber-400/70" : "text-muted-foreground/30")}>
                {activeChip === "bb" ? "bench boost active" : "bench"}
              </span>
              <div className="flex items-center justify-center gap-2">
                {bench.map(p => (
                  <PitchPlayerCard
                    key={p.id}
                    player={p}
                    isSelected={selectedPlayer === p.id}
                    onSelect={() => handleSelectPlayer(p.id)}
                    onCaptain={() => setCaptain(p.id)}
                    onViceCaptain={() => setViceCaptain(p.id)}
                    compact
                  />
                ))}
              </div>
            </div>

            {selectedPlayer !== null && (
              <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-background/95 border border-border backdrop-blur-sm px-4 py-2 flex items-center gap-3 shadow-xl">
                <span className="text-[9px] font-mono text-muted-foreground/50">
                  {selectedPlayerData?.name} selected
                </span>
                <span className="text-[8px] font-mono text-muted-foreground/30">
                  Tap another player to swap
                </span>
                <button
                  data-testid="button-replace-player"
                  className="text-[8px] font-mono px-2 py-0.5 border border-amber-500/30 text-amber-400 hover:bg-amber-500/10"
                  onClick={() => setShowReplacePicker(true)}
                >
                  Replace
                </button>
                <button
                  data-testid="button-deselect"
                  className="text-[8px] font-mono px-2 py-0.5 border border-border text-muted-foreground/50 hover:text-foreground"
                  onClick={() => { setSelectedPlayer(null); setShowReplacePicker(false); }}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        <div className={cn("border-t border-border bg-background shrink-0 transition-all duration-300", scoutOpen ? "max-h-64" : "max-h-9")}>
          <button
            data-testid="toggle-scout-panel"
            className="w-full h-9 flex items-center justify-between px-3 hover:bg-secondary/20 transition-colors"
            onClick={() => { if (!scoutOpen && !scoutContent) { askScout(); } else { setScoutOpen(!scoutOpen); } }}
          >
            <div className="flex items-center gap-2">
              <Radar className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-[9px] font-mono font-bold text-cyan-400 uppercase tracking-wider">Scout AI</span>
              {scoutStreaming && <Loader2 className="w-3 h-3 text-cyan-400 animate-spin" />}
              {!scoutStreaming && scoutContent && (
                <span className="text-[7px] font-mono text-cyan-400/50 border border-cyan-500/20 px-1 bg-cyan-500/5">READY</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!scoutContent && !scoutStreaming && (
                <span className="text-[8px] font-mono text-muted-foreground/40">Click to analyze squad</span>
              )}
              <ChevronUp className={cn("w-3 h-3 text-muted-foreground/40 transition-transform", scoutOpen && "rotate-180")} />
            </div>
          </button>

          {scoutOpen && (
            <div className="flex flex-col" style={{ height: "calc(100% - 36px)" }}>
              <div ref={scoutScrollRef} className="flex-1 overflow-y-auto px-3 py-2 custom-scrollbar">
                {scoutContent ? (
                  <div className="flex gap-2">
                    <Bot className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div className="text-[10px] font-mono text-foreground/80 leading-relaxed whitespace-pre-wrap">
                      {scoutContent}
                      {scoutStreaming && <span className="inline-block w-1.5 h-3 bg-cyan-400 animate-pulse ml-0.5" />}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
                    <span className="text-[9px] font-mono text-muted-foreground/40 ml-2">Analyzing your squad...</span>
                  </div>
                )}
              </div>
              <div className="px-3 py-1.5 border-t border-border/50 flex items-center justify-between">
                <span className="text-[7px] font-mono text-muted-foreground/30 uppercase">Powered by Scout AI · Claude</span>
                <button
                  data-testid="button-refresh-scout"
                  className="text-[7px] font-mono text-cyan-400/60 hover:text-cyan-400 flex items-center gap-1 px-1.5 py-0.5 border border-cyan-500/20 hover:bg-cyan-500/5"
                  onClick={(e) => { e.stopPropagation(); askScout(); }}
                  disabled={scoutStreaming}
                >
                  <RefreshCw className={cn("w-2.5 h-2.5", scoutStreaming && "animate-spin")} />
                  Re-analyze
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="w-72 border-l border-border bg-background flex flex-col shrink-0">
        <div className="p-3 border-b border-border space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono text-muted-foreground/50 uppercase tracking-wider">Projected GW</span>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-mono font-bold text-foreground tabular-nums" data-testid="text-projected-gw">{totalProjected.toFixed(1)}</span>
              {chipDelta !== 0 && (
                <span className={cn("text-[9px] font-mono font-bold tabular-nums", chipDelta > 0 ? "text-emerald-400" : "text-rose-400")}>
                  {chipDelta > 0 ? "+" : ""}{chipDelta.toFixed(1)}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono text-muted-foreground/50 uppercase tracking-wider">Projected 3GW</span>
            <span className="text-sm font-mono font-bold text-foreground/80 tabular-nums" data-testid="text-projected-3gw">{total3GW.toFixed(1)}</span>
          </div>
          {activeChip !== "none" && (
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-mono text-muted-foreground/50 uppercase">Active Chip</span>
              <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5">
                {activeChip === "tc" ? "TRIPLE CAPTAIN" : activeChip === "bb" ? "BENCH BOOST" : activeChip === "fh" ? "FREE HIT" : "WILDCARD"}
              </span>
            </div>
          )}
          <div className="h-px bg-border" />
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono text-muted-foreground/50 uppercase">Squad Value</span>
            <span className="text-[11px] font-mono text-foreground/70 tabular-nums">£{totalValue.toFixed(1)}m</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono text-muted-foreground/50 uppercase">Budget Left</span>
            <span className={cn("text-[11px] font-mono tabular-nums", remaining >= 0 ? "text-emerald-400/80" : "text-rose-400")}>
              £{remaining.toFixed(1)}m
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono text-muted-foreground/50 uppercase">Formation</span>
            <span className="text-[11px] font-mono text-foreground/70">{formation}</span>
          </div>
          {liveBudget !== 100.0 && (
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-mono text-muted-foreground/50 uppercase">Sell Value</span>
              <span className="text-[11px] font-mono text-foreground/70 tabular-nums">£{liveBudget.toFixed(1)}m</span>
            </div>
          )}
        </div>

        {violations.length > 0 && (
          <div className="p-2 border-b border-rose-500/30 bg-rose-500/5 space-y-1" data-testid="violations-panel">
            <div className="flex items-center gap-1.5">
              <Shield className="w-3 h-3 text-rose-400" />
              <span className="text-[8px] font-mono font-bold text-rose-400 uppercase tracking-wider">FPL Rule Violations</span>
              <span className="text-[7px] font-mono text-rose-400/60 bg-rose-500/15 px-1 border border-rose-500/20">{violations.length}</span>
            </div>
            {violations.map((v, i) => (
              <div key={i} className="flex items-start gap-1.5 ml-4">
                <X className="w-2.5 h-2.5 text-rose-400 shrink-0 mt-0.5" />
                <span className="text-[8px] font-mono text-rose-300/80 leading-tight">{v.message}</span>
              </div>
            ))}
          </div>
        )}

        {showReplacePicker && selectedPlayerData ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="p-2 border-b border-border space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-mono text-muted-foreground/50 uppercase">Replace {selectedPlayerData.name}</span>
                <button
                  data-testid="close-replace-picker"
                  className="p-0.5 hover:bg-secondary/50 text-muted-foreground/40"
                  onClick={() => { setShowReplacePicker(false); setSearchQuery(""); }}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <input
                data-testid="input-replace-search"
                className="w-full bg-secondary/20 border border-border px-2 py-1 text-[10px] font-mono text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:border-foreground/30"
                placeholder={`Search ${selectedPlayerData.position}s...`}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                autoFocus
              />
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {replaceOptions.map(p => {
                const blocked = p.overTeamLimit || p.overBudget;
                return (
                  <button
                    key={p.id}
                    data-testid={`replace-option-${p.id}`}
                    className={cn(
                      "w-full text-left px-2 py-1.5 border-b border-border/20 flex items-center justify-between",
                      blocked ? "opacity-40 cursor-not-allowed" : "hover:bg-secondary/30 cursor-pointer"
                    )}
                    onClick={() => !blocked && replacePlayer(selectedPlayerData.id, p)}
                    disabled={blocked}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-[9px] font-mono font-bold text-foreground truncate">{p.name}</span>
                        {p.overTeamLimit && <span className="text-[6px] font-mono text-rose-400 border border-rose-500/30 px-0.5 bg-rose-500/10 shrink-0">3+ {p.team_short}</span>}
                        {p.overBudget && <span className="text-[6px] font-mono text-rose-400 border border-rose-500/30 px-0.5 bg-rose-500/10 shrink-0">£</span>}
                      </div>
                      <div className="text-[7px] font-mono text-muted-foreground/40">{p.team_short} · £{p.price.toFixed(1)} · {p.ownership_pct.toFixed(0)}%</div>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <div className={cn("text-[9px] font-mono font-bold tabular-nums", blocked ? "text-muted-foreground/30" : p.projected_pts >= 6 ? "text-emerald-400" : "text-foreground/70")}>{p.projected_pts.toFixed(1)}</div>
                      <div className="text-[7px] font-mono text-muted-foreground/40">3gw: {p.projected_3gw.toFixed(1)}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="p-2 border-b border-border">
              <span className="text-[8px] font-mono text-muted-foreground/40 uppercase tracking-wider">Starting XI</span>
            </div>
            {starters.sort((a, b) => {
              const posOrder: Record<string, number> = { GKP: 0, DEF: 1, MID: 2, FWD: 3 };
              return (posOrder[a.position] ?? 4) - (posOrder[b.position] ?? 4) || b.projected_pts - a.projected_pts;
            }).map(p => {
              const teamOver = (teamCountsForReplace[p.team_short] || 0) > 3;
              return (
              <div
                key={p.id}
                data-testid={`sidebar-player-${p.id}`}
                className={cn(
                  "px-2 py-1.5 border-b border-border/20 flex items-center justify-between hover:bg-secondary/20 cursor-pointer transition-colors",
                  selectedPlayer === p.id && "bg-amber-500/10",
                  teamOver && "bg-rose-500/5"
                )}
                onClick={() => handleSelectPlayer(p.id)}
              >
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  {p.is_captain && <span className="text-[7px] font-mono font-bold text-amber-400 bg-amber-400/10 border border-amber-400/30 px-0.5">C</span>}
                  {p.is_vice_captain && <span className="text-[7px] font-mono font-bold text-blue-400 bg-blue-400/10 border border-blue-400/30 px-0.5">V</span>}
                  <span className="text-[9px] font-mono font-bold text-foreground truncate">{p.name}</span>
                  <span className="text-[7px] font-mono text-muted-foreground/30">{p.team_short}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={cn(
                    "text-[7px] font-mono px-1 py-0 border",
                    p.position === "GKP" ? "text-amber-400/60 border-amber-500/20" :
                    p.position === "DEF" ? "text-blue-400/60 border-blue-500/20" :
                    p.position === "MID" ? "text-emerald-400/60 border-emerald-500/20" :
                    "text-rose-400/60 border-rose-500/20"
                  )}>
                    {p.position}
                  </span>
                  <span className={cn("text-[9px] font-mono font-bold tabular-nums", p.projected_pts >= 6 ? "text-emerald-400" : "text-foreground/70")}>
                    {p.projected_pts.toFixed(1)}
                  </span>
                </div>
              </div>
              );
            })}
            <div className="p-2 border-b border-border mt-1">
              <span className="text-[8px] font-mono text-muted-foreground/40 uppercase tracking-wider">Bench</span>
            </div>
            {bench.map(p => (
              <div
                key={p.id}
                data-testid={`sidebar-bench-${p.id}`}
                className={cn(
                  "px-2 py-1.5 border-b border-border/20 flex items-center justify-between hover:bg-secondary/20 cursor-pointer transition-colors opacity-60",
                  selectedPlayer === p.id && "bg-amber-500/10 opacity-100"
                )}
                onClick={() => handleSelectPlayer(p.id)}
              >
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <span className="text-[9px] font-mono text-foreground/60 truncate">{p.name}</span>
                  <span className="text-[7px] font-mono text-muted-foreground/20">{p.team_short}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[7px] font-mono text-muted-foreground/30 border border-border/30 px-1">{p.position}</span>
                  <span className="text-[9px] font-mono text-muted-foreground/50 tabular-nums">{p.projected_pts.toFixed(1)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

type SimTab = "projections" | "transfers" | "leakage" | "squad";

const TEAM_ID_KEY = "bespoke-fpl-team-id";

function SimulationsLoginGate({ onLogin }: { onLogin: (id: number) => void }) {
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
            <h1 className="text-2xl font-bold font-serif text-foreground mb-2">TRANSFERS & SQUAD</h1>
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">Connect your FPL team to plan transfers</p>
          </div>
          <div className="border border-border p-6 mb-6">
            <div className="text-[10px] font-mono uppercase text-muted-foreground mb-4 tracking-wider">Enter your FPL Team ID to continue</div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-mono uppercase text-muted-foreground mb-1.5 block">Team ID</label>
                <input
                  data-testid="input-sim-team-id"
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
                  <X className="w-3 h-3 shrink-0" />
                  {error}
                </div>
              )}
              <button
                data-testid="button-sim-login"
                type="submit"
                disabled={loading}
                className="w-full bg-foreground text-background hover:bg-foreground/90 font-bold h-10 text-sm font-mono uppercase flex items-center justify-center gap-2"
              >
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Connecting...</> : "Connect"}
              </button>
            </form>
          </div>
          <div className="text-[10px] font-mono text-muted-foreground text-center space-y-1">
            <p>Find your Team ID in the FPL app URL:</p>
            <p className="text-foreground">fantasy.premierleague.com/entry/<span className="text-emerald-400">YOUR_ID</span>/event/25</p>
          </div>
        </div>
      </div>
    </TerminalLayout>
  );
}

function useTeamId() {
  const [teamId, setTeamId] = useState<number | null>(() => {
    const stored = localStorage.getItem(TEAM_ID_KEY);
    if (stored) {
      const id = parseInt(stored);
      if (!isNaN(id) && id > 0) return id;
    }
    return null;
  });

  useEffect(() => {
    const checkStorage = () => {
      const stored = localStorage.getItem(TEAM_ID_KEY);
      if (stored) {
        const id = parseInt(stored);
        if (!isNaN(id) && id > 0) setTeamId(prev => prev === id ? prev : id);
      }
    };
    window.addEventListener("storage", checkStorage);
    window.addEventListener("focus", checkStorage);
    const interval = setInterval(checkStorage, 2000);
    return () => {
      window.removeEventListener("storage", checkStorage);
      window.removeEventListener("focus", checkStorage);
      clearInterval(interval);
    };
  }, []);

  return [teamId, setTeamId] as const;
}

export default function Simulations() {
  const [teamId, setTeamId] = useTeamId();

  if (!teamId) {
    return <SimulationsLoginGate onLogin={(id) => {
      localStorage.setItem(TEAM_ID_KEY, id.toString());
      setTeamId(id);
    }} />;
  }

  return <SimulationsInner teamId={teamId} />;
}

function SimulationsInner({ teamId }: { teamId: number }) {
  const { data, isLoading, error } = useQuery<SimulationData>({
    queryKey: ["/api/simulations"],
  });
  const [selectedGw, setSelectedGw] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<SimTab>("squad");
  const activeGw = selectedGw ?? data?.gameweek ?? 0;

  const displayFixtures = data?.fixtures_by_gw?.[activeGw] || data?.fixtures || [];

  const { data: teamData } = useQuery<any>({
    queryKey: [`/api/fpl/team/${teamId}`],
  });

  const userSquadPlayerIds = useMemo(() => {
    if (!teamData?.picks) return undefined;
    return (teamData.picks as any[]).map((p: any) => p.element);
  }, [teamData]);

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
            <div className="flex border border-border">
              <button
                data-testid="tab-projections"
                className={cn(
                  "text-[9px] font-mono px-3 py-1.5 transition-colors uppercase tracking-wider flex items-center gap-1.5",
                  activeTab === "projections"
                    ? "bg-secondary/50 text-foreground"
                    : "text-muted-foreground/50 hover:text-muted-foreground hover:bg-secondary/20"
                )}
                onClick={() => setActiveTab("projections")}
              >
                <Filter className="w-3 h-3" />
                Projections
              </button>
              <button
                data-testid="tab-transfers"
                className={cn(
                  "text-[9px] font-mono px-3 py-1.5 transition-colors uppercase tracking-wider border-l border-border flex items-center gap-1.5",
                  activeTab === "transfers"
                    ? "bg-secondary/50 text-foreground"
                    : "text-muted-foreground/50 hover:text-muted-foreground hover:bg-secondary/20"
                )}
                onClick={() => setActiveTab("transfers")}
              >
                <ArrowRightLeft className="w-3 h-3" />
                Transfer Planner
              </button>
              <button
                data-testid="tab-leakage"
                className={cn(
                  "text-[9px] font-mono px-3 py-1.5 transition-colors uppercase tracking-wider border-l border-border flex items-center gap-1.5",
                  activeTab === "leakage"
                    ? "bg-secondary/50 text-foreground"
                    : "text-muted-foreground/50 hover:text-muted-foreground hover:bg-secondary/20"
                )}
                onClick={() => setActiveTab("leakage")}
              >
                <Droplets className="w-3 h-3" />
                Leakage
              </button>
              <button
                data-testid="tab-squad"
                className={cn(
                  "text-[9px] font-mono px-3 py-1.5 transition-colors uppercase tracking-wider border-l border-border flex items-center gap-1.5",
                  activeTab === "squad"
                    ? "bg-secondary/50 text-foreground"
                    : "text-muted-foreground/50 hover:text-muted-foreground hover:bg-secondary/20"
                )}
                onClick={() => setActiveTab("squad")}
              >
                <Users className="w-3 h-3" />
                Squad Test
              </button>
            </div>
            {data && activeTab === "projections" && (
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
            
            {activeTab === "projections" && (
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
            )}

            {activeTab === "projections" ? (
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
            ) : activeTab === "transfers" ? (
              <TransferPlanner players={data.player_projections} userSquadPlayerIds={userSquadPlayerIds} />
            ) : activeTab === "squad" ? (
              <SquadTestMode players={data.player_projections} />
            ) : (
              <LeakageDetector players={data.player_projections} />
            )}

          </div>
        ) : null}
      </div>
    </TerminalLayout>
  );
}
