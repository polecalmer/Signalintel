import React, { useState, useMemo } from "react";
import {
  ChevronRight,
  Droplets,
  Shield,
  TrendingUp,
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

interface LeakagePlayer {
  player: PlayerProjection;
  ppg_per_m: number;
  proj_per_m: number;
  proj3_per_m: number;
  waste_score: number;
  replacements: Array<PlayerProjection & { upgrade_gw: number; upgrade_3gw: number; saving: number }>;
}

export default function LeakageDetector({ players }: { players: PlayerProjection[] }) {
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
      <div className="h-9 border-b border-white/[0.06] flex items-center justify-between px-3 shrink-0">
        <div className="flex items-center gap-2">
          <Droplets className="w-3 h-3 text-rose-400/60" />
          <span className="text-[10px] font-bold text-muted-foreground">Value Leakage</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[8px] text-muted-foreground/40">Budget +£</span>
          <input
            data-testid="input-price-buffer"
            type="number"
            step="0.5"
            min="0"
            max="3"
            value={priceBuffer}
            onChange={e => setPriceBuffer(parseFloat(e.target.value) || 0)}
            className="w-10 bg-white/[0.04] border border-white/[0.08] px-1 py-0 text-[9px] font-mono tabular-nums text-foreground text-center focus:outline-none focus:border-foreground/30 rounded-lg"
          />
          <span className="text-[8px] text-muted-foreground/30">|</span>
          <span className="text-[8px] text-muted-foreground/40"><span className="font-mono tabular-nums">{filtered.length}</span> leaks found</span>
        </div>
      </div>

      <div className="flex gap-1 px-3 py-2 border-b border-white/[0.06] shrink-0">
        {["ALL", "FWD", "MID", "DEF", "GKP"].map(pos => (
          <button
            key={pos}
            data-testid={`leakage-filter-${pos}`}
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

      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Shield className="w-6 h-6 text-emerald-400/30 mb-3" />
            <span className="text-[10px] text-muted-foreground/50">No significant leakage detected</span>
            <span className="text-[8px] text-muted-foreground/30 mt-1">All players are delivering reasonable value</span>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.04]">
            {filtered.map(leak => {
              const p = leak.player;
              const isExpanded = expandedId === p.id;
              return (
                <div key={p.id} data-testid={`leakage-row-${p.id}`}>
                  <button
                    data-testid={`leakage-toggle-${p.id}`}
                    className="w-full text-left px-3 py-2.5 hover:bg-white/[0.04] transition-colors flex items-start gap-3"
                    onClick={() => setExpandedId(isExpanded ? null : p.id)}
                  >
                    <div className="pt-0.5 shrink-0">
                      <ChevronRight className={cn("w-3 h-3 text-muted-foreground/30 transition-transform", isExpanded && "rotate-90")} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-[11px] font-bold text-foreground">{p.name}</span>
                        {(p.position === "GKP" || p.position === "DEF" || p.position === "MID") && <DefconBadge level={p.defcon} />}
                        <span className={cn("text-[7px] border px-1 py-0 rounded-lg", severityColor(leak.waste_score),
                          leak.waste_score >= 6 ? "border-rose-500/20" : leak.waste_score >= 4 ? "border-amber-500/20" : "border-amber-500/10"
                        )}>
                          {severityLabel(leak.waste_score)}
                        </span>
                      </div>
                      <div className="text-[8px] text-muted-foreground/40">
                        {p.team_short} · {p.position} · <span className="font-mono tabular-nums">£{p.price.toFixed(1)}</span> · <span className="font-mono tabular-nums">{p.ownership_pct.toFixed(0)}%</span> owned
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="flex items-center gap-3 text-[9px]">
                        <div>
                          <div className="text-muted-foreground/40 text-[7px]">Proj</div>
                          <div className={cn("font-mono tabular-nums", p.projected_pts < 3 ? "text-rose-400/70" : "text-foreground/60")}>{p.projected_pts.toFixed(1)}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground/40 text-[7px]">3GW</div>
                          <div className={cn("font-mono tabular-nums", p.projected_3gw < 10 ? "text-rose-400/70" : "text-foreground/60")}>{p.projected_3gw.toFixed(1)}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground/40 text-[7px]">V/3G</div>
                          <div className={cn("font-mono tabular-nums", leak.proj3_per_m < 1.5 ? "text-rose-400/70" : "text-foreground/60")}>{leak.proj3_per_m.toFixed(2)}</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground/40 text-[7px]">Leak</div>
                          <div className={cn("font-mono tabular-nums", severityColor(leak.waste_score))}>{leak.waste_score.toFixed(1)}</div>
                        </div>
                      </div>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-3 pb-3 pl-9">
                      <div className="flex items-center gap-2 mb-1.5">
                        <div className="flex items-center gap-1 flex-wrap text-[8px]">
                          <span className="text-muted-foreground/40">Fixtures:</span>
                          {p.fixtures_3gw.map((fx, i) => {
                            const isEasy = fx.endsWith("+");
                            const isHard = fx.endsWith("-");
                            const label = fx.replace(/[+-]$/, "");
                            return (
                              <span key={i} className={cn(
                                "px-1 py-0 border rounded-lg",
                                isEasy ? "text-emerald-400/80 border-emerald-500/20" : isHard ? "text-rose-400/80 border-rose-500/20" : "text-foreground/50 border-white/[0.06]"
                              )}>{label}</span>
                            );
                          })}
                        </div>
                        <span className="text-[8px] text-muted-foreground/30">|</span>
                        <span className="text-[8px] text-muted-foreground/40">
                          Form <span className="font-mono tabular-nums">{p.form.toFixed(1)}</span> · PPG <span className="font-mono tabular-nums">{p.ppg.toFixed(1)}</span> · xGI <span className="font-mono tabular-nums">{p.xGI.toFixed(1)}</span>
                        </span>
                      </div>

                      {leak.replacements.length > 0 ? (
                        <div className="border border-white/[0.06] bg-white/[0.02] rounded-xl">
                          <div className="px-2 py-1.5 border-b border-white/[0.04] flex items-center gap-1.5">
                            <TrendingUp className="w-3 h-3 text-emerald-400/50" />
                            <span className="text-[8px] text-muted-foreground/60">Suggested Replacements</span>
                          </div>
                          <table className="w-full text-[9px]">
                            <thead>
                              <tr className="border-b border-white/[0.04] text-white/40 text-[7px]">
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
                                <tr key={r.id} className="border-b border-white/[0.04] hover:bg-white/[0.04]" data-testid={`replacement-${p.id}-${r.id}`}>
                                  <td className="py-1.5 px-2">
                                    <div className="flex items-center gap-1">
                                      <span className="text-foreground font-bold truncate">{r.name}</span>
                                      <span className="text-muted-foreground/30 text-[7px]">{r.team_short}</span>
                                    </div>
                                  </td>
                                  <td className="text-center py-1.5 px-1 text-foreground/60 font-mono tabular-nums">£{r.price.toFixed(1)}</td>
                                  <td className="text-center py-1.5 px-1">
                                    <span className={cn("font-bold font-mono tabular-nums", r.projected_3gw >= 15 ? "text-emerald-400" : "text-foreground")}>{r.projected_3gw.toFixed(1)}</span>
                                  </td>
                                  <td className="text-center py-1.5 px-1">
                                    <span className="text-emerald-400 font-mono tabular-nums">+{r.upgrade_gw.toFixed(1)}</span>
                                  </td>
                                  <td className="text-center py-1.5 px-1">
                                    <span className="text-emerald-400 font-bold font-mono tabular-nums">+{r.upgrade_3gw.toFixed(1)}</span>
                                  </td>
                                  <td className="text-right py-1.5 px-2">
                                    <span className={cn("font-mono tabular-nums", r.saving > 0 ? "text-emerald-400/70" : r.saving < 0 ? "text-amber-400/70" : "text-muted-foreground/40")}>
                                      {r.saving > 0 ? `+£${r.saving.toFixed(1)}` : r.saving < 0 ? `-£${Math.abs(r.saving).toFixed(1)}` : "£0.0"}
                                    </span>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      ) : (
                        <div className="border border-white/[0.06] px-3 py-2 text-[9px] text-muted-foreground/40 text-center rounded-xl">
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
