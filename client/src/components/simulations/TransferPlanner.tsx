import React, { useState, useMemo } from "react";
import {
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  TrendingUp,
  X,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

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

type TargetSortField = "value_1gw" | "value_3gw" | "projected_pts" | "projected_3gw" | "form" | "differential" | "price";

interface TransferPair {
  out: PlayerProjection | null;
  in_: PlayerProjection | null;
}

export default function TransferPlanner({ players, userSquadPlayerIds }: { players: PlayerProjection[]; userSquadPlayerIds?: number[] }) {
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
          <div className="flex items-center gap-1.5 bg-white/[0.03] border border-white/[0.04] px-2 py-1.5 rounded-lg">
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-bold text-foreground truncate">{current.name}</div>
              <div className="text-[8px] text-muted-foreground/50">{current.team_short} · {current.position} · <span className="font-mono tabular-nums">£{current.price.toFixed(1)}</span></div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[9px] font-mono tabular-nums text-foreground/80">{current.projected_pts.toFixed(1)}</div>
              <div className="text-[8px] font-mono tabular-nums text-muted-foreground/40">3gw: {current.projected_3gw.toFixed(1)}</div>
            </div>
            <button
              data-testid={`clear-${direction}-${idx}`}
              className="p-0.5 hover:bg-white/[0.06] text-muted-foreground/40 hover:text-foreground rounded-lg"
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
              className="w-full bg-white/[0.04] border border-white/[0.04] px-2 py-1.5 text-[10px] text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:border-foreground/30 rounded-lg"
              placeholder={direction === "out" ? (userSquadPlayers.length > 0 ? "Pick from your squad or search..." : "Search player to sell...") : "Search player to buy..."}
              value={query}
              onChange={e => {
                setSearchMap(prev => ({ ...prev, [idx]: e.target.value }));
                setActiveDropdown(key);
              }}
              onFocus={() => setActiveDropdown(key)}
            />
            {isOpen && (results.length > 0 || squadQuickPickList.length > 0) && (
              <div className="absolute z-50 top-full left-0 right-0 border border-white/[0.04] border-t-0 max-h-48 overflow-y-auto rounded-b-lg" style={{ background: "rgba(10,10,15,0.9)" }}>
                {squadQuickPickList.length > 0 && (
                  <>
                    <div className="px-2 py-1 text-[8px] text-emerald-400/70 border-b border-white/[0.04] bg-emerald-500/5">Your Squad</div>
                    {squadQuickPickList.map(p => (
                      <button
                        key={p.id}
                        data-testid={`select-${direction}-${idx}-${p.id}`}
                        className="w-full text-left px-2 py-1.5 hover:bg-white/[0.04] flex items-center justify-between"
                        onClick={() => onSelect(p)}
                      >
                        <div>
                          <span className="text-[10px] font-bold text-foreground">{p.name}</span>
                          <span className="text-[8px] text-muted-foreground/40 ml-1">{p.team_short} · {p.position} · <span className="font-mono tabular-nums">£{p.price.toFixed(1)}</span></span>
                        </div>
                        <span className="text-[9px] font-mono tabular-nums text-foreground/60">{p.projected_3gw.toFixed(1)}</span>
                      </button>
                    ))}
                  </>
                )}
                {results.map(p => (
                  <button
                    key={p.id}
                    data-testid={`select-${direction}-${idx}-${p.id}`}
                    className="w-full text-left px-2 py-1.5 hover:bg-white/[0.04] flex items-center justify-between"
                    onClick={() => onSelect(p)}
                  >
                    <div>
                      <span className="text-[10px] font-bold text-foreground">{p.name}</span>
                      <span className="text-[8px] text-muted-foreground/40 ml-1">{p.team_short} · {p.position} · <span className="font-mono tabular-nums">£{p.price.toFixed(1)}</span></span>
                    </div>
                    <span className="text-[9px] font-mono tabular-nums text-foreground/60">{p.projected_3gw.toFixed(1)}</span>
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
        <div className="h-9 border-b border-white/[0.04] flex items-center justify-between px-3 shrink-0">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-3 h-3 text-muted-foreground/50" />
            <span className="text-[10px] font-bold text-muted-foreground">Top Transfer Targets</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              data-testid="toggle-differential"
              className={cn(
                "text-[8px] px-2 py-0.5 border transition-colors rounded-lg",
                diffMode ? "border-purple-500/30 text-purple-400 bg-purple-500/10" : "border-transparent text-muted-foreground/40 hover:text-muted-foreground"
              )}
              onClick={() => {
                setDiffMode(!diffMode);
                if (!diffMode) { setSortBy("differential"); setSortDir("desc"); }
              }}
            >
              Differentials
            </button>
            <div className="flex items-center gap-1">
              <span className="text-[8px] text-muted-foreground/40">Max £</span>
              <input
                data-testid="input-max-price"
                type="number"
                step="0.5"
                min="3.5"
                max="15"
                value={maxPrice}
                onChange={e => setMaxPrice(parseFloat(e.target.value) || 15)}
                className="w-12 bg-white/[0.04] border border-white/[0.04] px-1 py-0 text-[9px] font-mono tabular-nums text-foreground text-center focus:outline-none focus:border-foreground/30 rounded-lg"
              />
            </div>
          </div>
        </div>

        <div className="flex gap-1 px-3 py-2 border-b border-white/[0.04] shrink-0">
          {["ALL", "FWD", "MID", "DEF", "GKP"].map(pos => (
            <button
              key={pos}
              data-testid={`target-filter-${pos}`}
              className={cn(
                "text-[9px] px-2 py-0.5 transition-colors rounded-lg",
                posFilter === pos ? "text-foreground bg-white/[0.06]" : "text-muted-foreground/50 hover:text-muted-foreground"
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
              <tr className="border-b border-white/[0.04] text-white/40">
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
                <tr key={p.id} className="border-b border-white/[0.02] hover:bg-white/[0.04] transition-colors" data-testid={`target-row-${p.id}`}>
                  <td className="py-1.5 px-2">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1">
                        <span className="text-foreground font-bold text-[10px] truncate">{p.name}</span>
                        {(p.position === "GKP" || p.position === "DEF" || p.position === "MID") && <DefconBadge level={p.defcon} />}
                      </div>
                      <span className="text-muted-foreground/40 text-[8px]">{p.team_short} · {p.position} · <span className="font-mono tabular-nums">{p.ownership_pct.toFixed(0)}%</span> owned</span>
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
                            isEasy ? "text-emerald-400/80 border-emerald-500/20" : isHard ? "text-rose-400/80 border-rose-500/20" : "text-foreground/50 border-white/[0.04]"
                          )}>{label}</span>
                        );
                      })}
                    </div>
                  </td>
                  <td className="text-center py-1.5 px-1">
                    <span className={cn("font-mono tabular-nums", p.form >= 6 ? "text-emerald-400/80" : p.form >= 4 ? "text-foreground/70" : "text-muted-foreground/50")}>{p.form.toFixed(1)}</span>
                  </td>
                  <td className="text-center py-1.5 px-1 text-foreground/70 font-mono tabular-nums">{p.projected_pts.toFixed(1)}</td>
                  <td className="text-center py-1.5 px-1">
                    <span className={cn("font-bold font-mono tabular-nums", p.projected_3gw >= 15 ? "text-emerald-400" : p.projected_3gw >= 10 ? "text-foreground" : "text-muted-foreground/60")}>{p.projected_3gw.toFixed(1)}</span>
                  </td>
                  <td className="text-center py-1.5 px-1">
                    <span className={cn("font-mono tabular-nums", p.value_1gw >= 1.0 ? "text-emerald-400/80" : "text-foreground/50")}>{p.value_1gw.toFixed(2)}</span>
                  </td>
                  <td className="text-center py-1.5 px-1">
                    <span className={cn("font-bold font-mono tabular-nums", p.value_3gw >= 2.5 ? "text-emerald-400" : p.value_3gw >= 1.5 ? "text-foreground" : "text-muted-foreground/60")}>{p.value_3gw.toFixed(2)}</span>
                  </td>
                  {diffMode && (
                    <td className="text-center py-1.5 px-1">
                      <span className="text-purple-400/80 font-mono tabular-nums">{p.differential.toFixed(1)}</span>
                    </td>
                  )}
                  <td className="text-right py-1.5 px-2 text-foreground/60 font-mono tabular-nums">£{p.price.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="w-80 border-l border-white/[0.04] bg-background flex flex-col shrink-0">
        <div className="h-9 border-b border-white/[0.04] flex items-center justify-between px-3 shrink-0">
          <div className="flex items-center gap-2">
            <Zap className="w-3 h-3 text-amber-400/60" />
            <span className="text-[10px] font-bold text-muted-foreground">Hit Simulator</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[8px] text-muted-foreground/40">FT:</span>
            <button data-testid="ft-minus" className="p-0.5 hover:bg-white/[0.06] text-muted-foreground/50 rounded-lg" onClick={() => setFreeTransfers(Math.max(0, freeTransfers - 1))}>
              <Minus className="w-3 h-3" />
            </button>
            <span className="text-[10px] font-mono tabular-nums text-foreground w-4 text-center" data-testid="text-free-transfers">{freeTransfers}</span>
            <button data-testid="ft-plus" className="p-0.5 hover:bg-white/[0.06] text-muted-foreground/50 rounded-lg" onClick={() => setFreeTransfers(Math.min(5, freeTransfers + 1))}>
              <Plus className="w-3 h-3" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar">
          {transfers.map((t, idx) => (
            <div key={idx} className="border border-white/[0.04] bg-white/[0.02] p-2 space-y-1.5 rounded-xl" data-testid={`transfer-pair-${idx}`}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[8px] text-muted-foreground/50">Transfer {idx + 1}</span>
                {transfers.length > 1 && (
                  <button data-testid={`remove-transfer-${idx}`} className="p-0.5 hover:bg-white/[0.06] text-muted-foreground/30 hover:text-rose-400 rounded-lg" onClick={() => removeTransfer(idx)}>
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="space-y-1">
                <div className="text-[7px] text-rose-400/60">Sell</div>
                {renderPlayerSearch("out", idx, t.out, (p) => setOut(idx, p), selectedInIds)}
              </div>
              <div className="flex justify-center">
                <ArrowRightLeft className="w-3 h-3 text-muted-foreground/20" />
              </div>
              <div className="space-y-1">
                <div className="text-[7px] text-emerald-400/60">Buy</div>
                {renderPlayerSearch("in", idx, t.in_, (p) => setIn(idx, p), selectedOutIds)}
              </div>
              {t.out && t.in_ && (
                <div className="border-t border-white/[0.02] pt-1.5 mt-1.5 flex justify-between text-[9px] font-mono tabular-nums">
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
            className="w-full border border-dashed border-white/[0.04] py-2 text-[9px] text-muted-foreground/40 hover:text-muted-foreground hover:border-foreground/20 transition-colors flex items-center justify-center gap-1.5 rounded-lg"
            onClick={addTransfer}
          >
            <Plus className="w-3 h-3" /> Add Transfer
          </button>
        </div>

        <div className="border-t border-white/[0.04] p-3 space-y-2 shrink-0 bg-background">
          <div className="text-[8px] text-muted-foreground/50 mb-2">Impact Summary</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-white/[0.03] border border-white/[0.04] p-2 rounded-xl" data-testid="summary-net-gw">
              <div className="text-[7px] text-muted-foreground/40">Net GW Gain</div>
              <div className={cn("text-sm font-mono font-bold tabular-nums", netAfterHitGw >= 0 ? "text-emerald-400" : "text-rose-400")}>
                {netAfterHitGw >= 0 ? "+" : ""}{netAfterHitGw.toFixed(1)}
              </div>
            </div>
            <div className="bg-white/[0.03] border border-white/[0.04] p-2 rounded-xl" data-testid="summary-net-3gw">
              <div className="text-[7px] text-muted-foreground/40">Net 3GW Gain</div>
              <div className={cn("text-sm font-mono font-bold tabular-nums", netAfterHit3gw >= 0 ? "text-emerald-400" : "text-rose-400")}>
                {netAfterHit3gw >= 0 ? "+" : ""}{netAfterHit3gw.toFixed(1)}
              </div>
            </div>
            <div className="bg-white/[0.03] border border-white/[0.04] p-2 rounded-xl" data-testid="summary-hit-cost">
              <div className="text-[7px] text-muted-foreground/40">Hit Cost</div>
              <div className={cn("text-sm font-mono font-bold tabular-nums", hitCost > 0 ? "text-rose-400" : "text-foreground/40")}>
                {hitCost > 0 ? `-${hitCost}` : "0"}
              </div>
            </div>
            <div className="bg-white/[0.03] border border-white/[0.04] p-2 rounded-xl" data-testid="summary-breakeven">
              <div className="text-[7px] text-muted-foreground/40">Break-even</div>
              <div className="text-sm font-mono font-bold tabular-nums text-foreground/60">
                {hitCost === 0 ? "—" : breakEvenGw > 0 ? `${breakEvenGw} GW` : "N/A"}
              </div>
            </div>
          </div>
          {hitCost > 0 && (
            <div className="text-[8px] text-muted-foreground/40 text-center pt-1">
              <span className="font-mono tabular-nums">{transfers.length}</span> transfers · <span className="font-mono tabular-nums">{freeTransfers}</span> free · <span className="font-mono tabular-nums">{Math.max(0, transfers.length - freeTransfers)}</span> hits
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
