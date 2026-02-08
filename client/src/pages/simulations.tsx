import React, { useState, useMemo } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Badge } from "@/components/ui/badge";
import { 
  Activity,
  ArrowRightLeft,
  Calculator,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Droplets,
  Filter,
  Minus,
  Plus,
  Shield,
  TrendingUp,
  X,
  Zap,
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

type TargetSortField = "value_1gw" | "value_3gw" | "projected_pts" | "projected_3gw" | "form" | "differential" | "price";

interface TransferPair {
  out: PlayerProjection | null;
  in_: PlayerProjection | null;
}

function TransferPlanner({ players }: { players: PlayerProjection[] }) {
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

    const results = query.length >= 2 ? enriched
      .filter(p => p.name.toLowerCase().includes(query.toLowerCase()) && !excludeIds.has(p.id))
      .slice(0, 8) : [];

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
              placeholder={direction === "out" ? "Search player to sell..." : "Search player to buy..."}
              value={query}
              onChange={e => {
                setSearchMap(prev => ({ ...prev, [idx]: e.target.value }));
                setActiveDropdown(key);
              }}
              onFocus={() => setActiveDropdown(key)}
            />
            {isOpen && results.length > 0 && (
              <div className="absolute z-50 top-full left-0 right-0 bg-background border border-border border-t-0 max-h-48 overflow-y-auto">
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

type SimTab = "projections" | "transfers" | "leakage";

export default function Simulations() {
  const { data, isLoading, error } = useQuery<SimulationData>({
    queryKey: ["/api/simulations"],
  });
  const [selectedGw, setSelectedGw] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<SimTab>("projections");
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
              <TransferPlanner players={data.player_projections} />
            ) : (
              <LeakageDetector players={data.player_projections} />
            )}

          </div>
        ) : null}
      </div>
    </TerminalLayout>
  );
}
