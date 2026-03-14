import React, { useState, useEffect } from "react";
import { useRoute } from "wouter";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import {
  User,
  Trophy,
  TrendingUp,
  ArrowLeft,
  Loader2,
  BarChart3,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRightLeft,
  Zap,
  Target,
  Award,
  ChevronRight,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Link } from "wouter";

interface ManagerProfile {
  entry: {
    id: number;
    name: string;
    player_name: string;
    overall_points: number;
    overall_rank: number;
    gw_points: number;
    gw_rank: number;
    current_event: number;
    bank: number;
    team_value: number;
    total_transfers: number;
  };
  picks: Array<{
    element: number;
    position: number;
    multiplier: number;
    is_captain: boolean;
    is_vice_captain: boolean;
    name: string;
    full_name: string;
    team_short: string;
    element_type: string;
    price: number;
    total_points: number;
    event_points: number;
    form: number;
    ownership_pct: number;
    minutes: number;
    has_played: boolean;
    fixture_finished: boolean;
    bonus: number;
  }>;
  leagues: Array<{ id: number; name: string; rank: number }>;
  season_history: Array<{
    event: number;
    points: number;
    total_points: number;
    rank: number;
    overall_rank: number;
    bank: number;
    value: number;
    event_transfers: number;
    event_transfers_cost: number;
    points_on_bench: number;
  }>;
  past_seasons: Array<{ season_name: string; total_points: number; rank: number }>;
  recent_transfers: Array<{
    event: number;
    time: string;
    element_in_name: string;
    element_in_cost: number;
    element_out_name: string;
    element_out_cost: number;
  }>;
  chips_used: Array<{ event: number; name: string }>;
  analytics: {
    avg_gw_points: number;
    best_gw: number;
    worst_gw: number;
    consistency: number;
    total_transfer_cost: number;
    total_bench_points: number;
    total_transfers: number;
  };
}

function formatRank(rank: number | null | undefined): string {
  if (rank == null) return "—";
  if (rank >= 1000000) return `${(rank / 1000000).toFixed(1)}M`;
  if (rank >= 1000) return `${(rank / 1000).toFixed(0)}k`;
  return rank.toString();
}

function Sparkline({ data, color, height = 80, invert = false }: { data: number[]; color: string; height?: number; invert?: boolean }) {
  if (data.length < 2) return null;
  const filtered = data.filter(d => d > 0);
  if (filtered.length < 2) return null;
  const min = Math.min(...filtered);
  const max = Math.max(...filtered);
  const range = max - min || 1;
  const points = filtered
    .map((v, i) => {
      const x = (i / (filtered.length - 1)) * 100;
      const normalized = (v - min) / range;
      const y = invert ? normalized * height : (1 - normalized) * height;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 100 ${height}`} className="w-full" style={{ height: `${height}px` }} preserveAspectRatio="none">
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StatCardWithChart({ label, value, sub, data, color, invert }: { label: string; value: string | number; sub?: string; data: number[]; color: string; invert?: boolean }) {
  return (
    <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg p-3 overflow-hidden">
      <div className="text-[9px] font-bold uppercase tracking-wider text-white/25 mb-1">{label}</div>
      <div className="text-base font-bold text-white font-mono tabular-nums">{value}</div>
      {sub && <div className="text-[9px] text-white/20 font-mono">{sub}</div>}
      <div className="mt-2 -mx-1">
        <Sparkline data={data} color={color} height={24} invert={invert} />
      </div>
    </div>
  );
}

function PlayerCard({ p, isBench }: { p: ManagerProfile["picks"][0]; isBench?: boolean }) {
  const pts = p.event_points * (p.multiplier || 1);
  const ptsColor = pts >= 8 ? "#10b981" : pts >= 5 ? "#22c55e" : pts >= 2 ? "#f59e0b" : pts <= 0 ? "#ef4444" : "rgba(255,255,255,0.5)";

  return (
    <div
      data-testid={`player-card-${p.element}`}
      className={cn(
        "relative bg-white/[0.05] border border-white/[0.08] rounded-lg px-3 py-2 min-w-[90px] sm:min-w-[110px] text-center transition-all hover:bg-white/[0.08] hover:border-white/[0.12]",
        isBench && "opacity-50"
      )}
    >
      {p.is_captain && (
        <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-amber-500 flex items-center justify-center text-[8px] font-black text-black z-10">C</div>
      )}
      {p.is_vice_captain && (
        <div className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-cyan-500/80 flex items-center justify-center text-[8px] font-black text-black z-10">V</div>
      )}
      <div className="text-[11px] sm:text-xs font-bold text-white/90 truncate">{p.name}</div>
      <div className="text-[9px] text-white/30 font-mono mt-0.5">{p.team_short}</div>
      <div className="flex items-center justify-between mt-1.5">
        <span className="text-sm font-bold font-mono tabular-nums" style={{ color: ptsColor }}>{pts}</span>
        <span className="text-[9px] text-white/20 font-mono">{p.minutes > 0 ? `${p.minutes}'` : ""}</span>
      </div>
    </div>
  );
}

function PitchSquadView({ picks, entry }: { picks: ManagerProfile["picks"]; entry: ManagerProfile["entry"] }) {
  const starters = picks.filter(p => p.position <= 11);
  const bench = picks.filter(p => p.position > 11).sort((a, b) => a.position - b.position);

  const gkps = starters.filter(p => p.element_type === "GKP");
  const defs = starters.filter(p => p.element_type === "DEF");
  const mids = starters.filter(p => p.element_type === "MID");
  const fwds = starters.filter(p => p.element_type === "FWD");

  const playedCount = starters.filter(p => p.minutes > 0).length;
  const livePoints = starters.reduce((sum, p) => sum + p.event_points * (p.multiplier || 1), 0);
  const bonusPoints = starters.reduce((sum, p) => sum + (p.bonus || 0), 0);

  const renderRow = (players: typeof picks, key: string) => (
    <div key={key} className="flex items-center justify-center gap-2 sm:gap-3">
      {players.map(p => <PlayerCard key={p.element} p={p} />)}
    </div>
  );

  return (
    <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-white/[0.04] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="w-3.5 h-3.5 text-white/30" />
          <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Squad View</span>
        </div>
        <div className="flex items-center gap-3 text-[10px] font-mono">
          <span className="text-white/30">Played <span className="text-white/70 font-bold">{playedCount}/11</span></span>
          <span className="text-white/30">Live <span className="text-white/70 font-bold">{livePoints}</span></span>
          {bonusPoints > 0 && <span className="text-white/30">Bonus <span className="text-emerald-400 font-bold">+{bonusPoints}</span></span>}
          <span className="text-white/30">Est <span className="text-white/70 font-bold">~{livePoints + bonusPoints}</span></span>
        </div>
      </div>

      <div className="relative px-4 py-6 sm:py-8" style={{ background: "radial-gradient(ellipse at center, rgba(255,255,255,0.02) 0%, transparent 70%)" }}>
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.03]">
          <div className="w-32 h-32 sm:w-48 sm:h-48 rounded-full border-2 border-white" />
        </div>
        <div className="absolute top-1/2 left-0 right-0 border-t border-white/[0.03]" />

        <div className="relative z-10 flex flex-col gap-4 sm:gap-5">
          {renderRow(gkps, "gkp")}
          {renderRow(defs, "def")}
          {renderRow(mids, "mid")}
          {renderRow(fwds, "fwd")}
        </div>
      </div>

      <div className="px-4 py-3 border-t border-white/[0.04] flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-white/25">Substitutes</span>
        <span className="text-[10px] font-mono text-white/25">Bank: £{entry.bank.toFixed(1)}m</span>
      </div>
      <div className="px-4 pb-4">
        <div className="flex items-center justify-center gap-2 sm:gap-3">
          {bench.map(p => <PlayerCard key={p.element} p={p} isBench />)}
        </div>
      </div>
    </div>
  );
}

function GWPointsChart({ history }: { history: ManagerProfile["season_history"] }) {
  if (history.length === 0) return null;
  const maxPts = Math.max(...history.map(h => h.points));
  const minPts = Math.min(...history.map(h => h.points));
  const range = maxPts - minPts || 1;

  return (
    <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-white/[0.04] flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">GW Points</span>
        <div className="flex items-center gap-2 text-[9px] font-mono">
          <span className="text-white/20">{history.length} GWs</span>
          <span className="text-emerald-400/60">Best: {maxPts}</span>
          <span className="text-red-400/60">Worst: {minPts}</span>
        </div>
      </div>
      <div className="px-4 py-4">
        <div className="flex items-end gap-[2px] h-36">
          {history.map((gw) => {
            const height = ((gw.points - minPts) / range) * 100;
            const isGood = gw.points >= 50;
            const isBad = gw.points <= 30;
            return (
              <div key={gw.event} className="flex-1 min-w-0 group relative cursor-pointer" style={{ height: "100%" }}>
                <div className="absolute bottom-0 w-full rounded-t-sm transition-colors" style={{ height: `${Math.max(height, 4)}%`, background: isGood ? "rgba(16,185,129,0.5)" : isBad ? "rgba(239,68,68,0.4)" : "rgba(255,255,255,0.15)" }} />
                <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:block bg-black/90 border border-white/10 rounded px-1.5 py-1 whitespace-nowrap z-10">
                  <div className="text-[9px] font-mono text-white/80">GW{gw.event}: {gw.points}pts</div>
                  <div className="text-[8px] font-mono text-white/30">Rank: {formatRank(gw.rank)} | Bench: {gw.points_on_bench}</div>
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[8px] font-mono text-white/15">GW1</span>
          <span className="text-[8px] font-mono text-white/15">GW{history[history.length - 1]?.event}</span>
        </div>
      </div>
    </div>
  );
}

function OverallRankChart({ history }: { history: ManagerProfile["season_history"] }) {
  if (history.length === 0) return null;
  const ranks = history.map(h => h.overall_rank).filter(r => r > 0);
  if (ranks.length < 2) return null;
  const maxRank = Math.max(...ranks);
  const minRank = Math.min(...ranks);
  const range = maxRank - minRank || 1;
  const points = history.filter(h => h.overall_rank > 0).map((h, i, arr) => {
    const x = (i / (arr.length - 1 || 1)) * 100;
    const y = ((h.overall_rank - minRank) / range) * 50;
    return `${x},${y}`;
  }).join(" ");

  return (
    <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-white/[0.04] flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Overall Rank</span>
        <div className="flex items-center gap-2 text-[9px] font-mono">
          <span className="text-emerald-400/60">Best: {formatRank(minRank)}</span>
          <span className="text-red-400/60">Worst: {formatRank(maxRank)}</span>
          <span className="text-white/40">Now: {formatRank(ranks[ranks.length - 1])}</span>
        </div>
      </div>
      <div className="px-4 py-4">
        <svg viewBox="0 0 100 50" className="w-full h-36" preserveAspectRatio="none">
          <polyline points={points} fill="none" stroke="rgba(99,102,241,0.6)" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="flex justify-between mt-1">
          <span className="text-[8px] font-mono text-white/15">GW1</span>
          <span className="text-[8px] font-mono text-white/15">GW{history[history.length - 1]?.event}</span>
        </div>
      </div>
    </div>
  );
}

function TeamValueChart({ history }: { history: ManagerProfile["season_history"] }) {
  if (history.length < 2) return null;
  const values = history.map(h => h.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const current = values[values.length - 1];

  return (
    <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-white/[0.04] flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Team Value</span>
        <span className="text-[9px] font-mono text-amber-400/60">£{current.toFixed(1)}m</span>
      </div>
      <div className="px-4 py-4">
        <Sparkline data={values} color="rgba(245,158,11,0.6)" height={100} />
        <div className="flex justify-between mt-1">
          <span className="text-[8px] font-mono text-white/15">£{min.toFixed(1)}m</span>
          <span className="text-[8px] font-mono text-white/15">£{max.toFixed(1)}m</span>
        </div>
      </div>
    </div>
  );
}

function BenchPointsChart({ history }: { history: ManagerProfile["season_history"] }) {
  if (history.length < 2) return null;
  const data = history.map(h => h.points_on_bench);
  const total = data.reduce((a, b) => a + b, 0);
  const max = Math.max(...data);

  return (
    <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-white/[0.04] flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Bench Points</span>
        <span className="text-[9px] font-mono text-amber-400/60">{total} total</span>
      </div>
      <div className="px-4 py-4">
        <div className="flex items-end gap-[2px] h-28">
          {data.map((v, i) => (
            <div key={i} className="flex-1 min-w-0 group relative" style={{ height: "100%" }}>
              <div className="absolute bottom-0 w-full rounded-t-sm" style={{ height: `${max > 0 ? (v / max) * 100 : 0}%`, background: v > 5 ? "rgba(245,158,11,0.5)" : "rgba(255,255,255,0.1)" }} />
              <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:block bg-black/90 border border-white/10 rounded px-1.5 py-0.5 whitespace-nowrap z-10">
                <div className="text-[8px] font-mono text-white/70">GW{history[i]?.event}: {v}pts on bench</div>
              </div>
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-[8px] font-mono text-white/15">GW1</span>
          <span className="text-[8px] font-mono text-white/15">GW{history[history.length - 1]?.event}</span>
        </div>
      </div>
    </div>
  );
}

function TransferCostChart({ history }: { history: ManagerProfile["season_history"] }) {
  if (history.length < 2) return null;
  const data = history.map(h => h.event_transfers_cost);
  const total = data.reduce((a, b) => a + b, 0);
  if (total === 0) return null;

  const cumulative = data.reduce<number[]>((acc, v) => {
    acc.push((acc.length > 0 ? acc[acc.length - 1] : 0) + v);
    return acc;
  }, []);

  return (
    <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-white/[0.04] flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Hit Cost (Cumulative)</span>
        <span className="text-[9px] font-mono text-red-400/60">-{total}pts</span>
      </div>
      <div className="px-4 py-4">
        <Sparkline data={cumulative.map(v => v || 0.001)} color="rgba(239,68,68,0.6)" height={100} />
        <div className="flex justify-between mt-1">
          <span className="text-[8px] font-mono text-white/15">GW1</span>
          <span className="text-[8px] font-mono text-white/15">GW{history[history.length - 1]?.event}</span>
        </div>
      </div>
    </div>
  );
}

function TransfersPerGWChart({ history }: { history: ManagerProfile["season_history"] }) {
  if (history.length < 2) return null;
  const data = history.map(h => h.event_transfers);
  const max = Math.max(...data);

  return (
    <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-white/[0.04] flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Transfers / GW</span>
        <span className="text-[9px] font-mono text-white/30">{data.reduce((a, b) => a + b, 0)} total</span>
      </div>
      <div className="px-4 py-4">
        <div className="flex items-end gap-[2px] h-24">
          {data.map((v, i) => (
            <div key={i} className="flex-1 min-w-0 group relative" style={{ height: "100%" }}>
              <div className="absolute bottom-0 w-full rounded-t-sm" style={{ height: `${max > 0 ? (v / max) * 100 : 0}%`, background: v > 1 ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.1)" }} />
              <div className="absolute bottom-full mb-1 left-1/2 -translate-x-1/2 hidden group-hover:block bg-black/90 border border-white/10 rounded px-1.5 py-0.5 whitespace-nowrap z-10">
                <div className="text-[8px] font-mono text-white/70">GW{history[i]?.event}: {v} transfer{v !== 1 ? "s" : ""}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CumulativePointsChart({ history }: { history: ManagerProfile["season_history"] }) {
  if (history.length < 2) return null;
  const data = history.map(h => h.total_points);

  return (
    <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-white/[0.04] flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Cumulative Points</span>
        <span className="text-[9px] font-mono text-indigo-400/60">{data[data.length - 1]?.toLocaleString()}</span>
      </div>
      <div className="px-4 py-4">
        <Sparkline data={data} color="rgba(99,102,241,0.6)" height={100} />
        <div className="flex justify-between mt-1">
          <span className="text-[8px] font-mono text-white/15">GW1</span>
          <span className="text-[8px] font-mono text-white/15">GW{history[history.length - 1]?.event}</span>
        </div>
      </div>
    </div>
  );
}

export default function ManagerProfilePage() {
  const [, params] = useRoute("/manager/:id");
  const parsedId = params?.id ? parseInt(params.id) : NaN;
  const managerId = Number.isFinite(parsedId) && parsedId > 0 ? parsedId : null;
  const [profile, setProfile] = useState<ManagerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"squad" | "history" | "transfers" | "charts">("squad");

  useEffect(() => {
    if (!managerId) {
      setError("Invalid manager ID");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    fetch(`/api/fpl/manager/${managerId}`)
      .then(r => {
        if (!r.ok) throw new Error(r.status === 404 ? "Manager not found" : "Failed to load profile");
        return r.json();
      })
      .then(data => setProfile(data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [managerId]);

  if (loading) {
    return (
      <TerminalLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <Loader2 className="w-6 h-6 animate-spin text-white/20 mx-auto mb-3" />
            <p className="text-xs text-white/30 font-mono">Loading manager profile...</p>
          </div>
        </div>
      </TerminalLayout>
    );
  }

  if (error || !profile) {
    return (
      <TerminalLayout>
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <User className="w-8 h-8 text-white/10 mx-auto mb-3" />
            <p className="text-sm text-white/40 mb-4">{error || "Profile not found"}</p>
            <Link href="/" data-testid="link-back-home">
              <span className="text-xs text-indigo-400 hover:text-indigo-300 cursor-pointer">Back to Terminal</span>
            </Link>
          </div>
        </div>
      </TerminalLayout>
    );
  }

  const { entry, picks, leagues, analytics, season_history, past_seasons, recent_transfers, chips_used } = profile;

  return (
    <TerminalLayout>
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 py-6 sm:px-6 sm:py-8">
          <Link href="/" data-testid="link-back">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-white/25 hover:text-white/50 transition-colors cursor-pointer mb-6 block">
              <ArrowLeft className="w-3 h-3" /> Back
            </span>
          </Link>

          <div className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6 mb-8">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-white/[0.06] flex items-center justify-center shrink-0">
              <User className="w-7 h-7 sm:w-8 sm:h-8 text-indigo-400/60" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 data-testid="text-manager-name" className="text-xl sm:text-2xl font-bold text-white mb-1" style={{ fontFamily: "system-ui, -apple-system, sans-serif", letterSpacing: "-0.02em" }}>
                {entry.player_name}
              </h1>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <span data-testid="text-team-name" className="text-xs text-white/40">{entry.name}</span>
                <span className="text-[9px] font-mono text-white/15">ID: {entry.id}</span>
                <span className="text-[9px] font-mono text-white/15">GW{entry.current_event}</span>
              </div>
              {past_seasons.length > 0 && (
                <div className="flex items-center gap-2 mt-2">
                  <Award className="w-3 h-3 text-amber-400/40" />
                  <span className="text-[9px] text-white/25 font-mono">
                    {past_seasons.length} past season{past_seasons.length > 1 ? "s" : ""} —
                    best: {formatRank(Math.min(...past_seasons.filter(s => s.rank != null).map(s => s.rank)))} ({past_seasons.filter(s => s.rank != null).sort((a, b) => a.rank - b.rank)[0]?.season_name})
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <StatCardWithChart
              label="Total Points"
              value={entry.overall_points.toLocaleString()}
              sub={`GW${entry.current_event}: ${entry.gw_points}pts`}
              data={season_history.map(h => h.total_points)}
              color="rgba(99,102,241,0.5)"
            />
            <StatCardWithChart
              label="Overall Rank"
              value={formatRank(entry.overall_rank)}
              sub={`GW rank: ${formatRank(entry.gw_rank)}`}
              data={season_history.map(h => h.overall_rank)}
              color="rgba(34,197,94,0.5)"
              invert
            />
            <StatCardWithChart
              label="Team Value"
              value={`£${entry.team_value.toFixed(1)}m`}
              sub={`Bank: £${entry.bank.toFixed(1)}m`}
              data={season_history.map(h => h.value)}
              color="rgba(245,158,11,0.5)"
            />
            <StatCardWithChart
              label="Avg GW"
              value={analytics.avg_gw_points}
              sub={`Best: ${analytics.best_gw} / Worst: ${analytics.worst_gw}`}
              data={season_history.map(h => h.points)}
              color="rgba(139,92,246,0.5)"
            />
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-6">
            <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg p-2.5 text-center">
              <div className="text-[9px] font-bold uppercase tracking-wider text-white/20 mb-1">Consistency</div>
              <div className="text-sm font-mono font-bold text-white/60 tabular-nums">{analytics.consistency}σ</div>
            </div>
            <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg p-2.5 text-center">
              <div className="text-[9px] font-bold uppercase tracking-wider text-white/20 mb-1">Transfers</div>
              <div className="text-sm font-mono font-bold text-white/60 tabular-nums">{analytics.total_transfers}</div>
            </div>
            <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg p-2.5 text-center">
              <div className="text-[9px] font-bold uppercase tracking-wider text-white/20 mb-1">Hits</div>
              <div className="text-sm font-mono font-bold text-red-400/60 tabular-nums">-{analytics.total_transfer_cost}</div>
            </div>
            <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg p-2.5 text-center">
              <div className="text-[9px] font-bold uppercase tracking-wider text-white/20 mb-1">Bench Pts</div>
              <div className="text-sm font-mono font-bold text-amber-400/60 tabular-nums">{analytics.total_bench_points}</div>
            </div>
            <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg p-2.5 text-center">
              <div className="text-[9px] font-bold uppercase tracking-wider text-white/20 mb-1">Chips</div>
              <div className="text-sm font-mono font-bold text-white/60 tabular-nums">{chips_used.length}/4</div>
            </div>
            <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg p-2.5 text-center">
              <div className="text-[9px] font-bold uppercase tracking-wider text-white/20 mb-1">Leagues</div>
              <div className="text-sm font-mono font-bold text-white/60 tabular-nums">{leagues.length}</div>
            </div>
          </div>

          {chips_used.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {chips_used.map((chip, i) => (
                <div key={i} className="flex items-center gap-1.5 px-2.5 py-1.5 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                  <Zap className="w-3 h-3 text-purple-400" />
                  <span className="text-[10px] font-bold text-purple-300">{chip.name.replace("_", " ").toUpperCase()}</span>
                  <span className="text-[9px] font-mono text-purple-400/40">GW{chip.event}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-1 mb-4 border-b border-white/[0.04] pb-2">
            {(["squad", "charts", "history", "transfers"] as const).map(tab => (
              <button
                key={tab}
                data-testid={`tab-${tab}`}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-colors",
                  activeTab === tab ? "bg-white/[0.08] text-white/70" : "text-white/25 hover:text-white/40"
                )}
              >
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "squad" && <PitchSquadView picks={picks} entry={entry} />}

          {activeTab === "charts" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <GWPointsChart history={season_history} />
                <OverallRankChart history={season_history} />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <CumulativePointsChart history={season_history} />
                <TeamValueChart history={season_history} />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <BenchPointsChart history={season_history} />
                <TransferCostChart history={season_history} />
              </div>
              <TransfersPerGWChart history={season_history} />
            </div>
          )}

          {activeTab === "history" && (
            <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/[0.04]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Season History</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[10px] font-mono">
                  <thead>
                    <tr className="border-b border-white/[0.06]">
                      <th className="text-left py-2 px-3 text-white/30 font-bold">GW</th>
                      <th className="text-right py-2 px-3 text-white/30 font-bold">Pts</th>
                      <th className="text-right py-2 px-3 text-white/30 font-bold">Total</th>
                      <th className="text-right py-2 px-3 text-white/30 font-bold hidden sm:table-cell">GW Rank</th>
                      <th className="text-right py-2 px-3 text-white/30 font-bold">OR</th>
                      <th className="text-right py-2 px-3 text-white/30 font-bold hidden sm:table-cell">Value</th>
                      <th className="text-right py-2 px-3 text-white/30 font-bold">Transfers</th>
                      <th className="text-right py-2 px-3 text-white/30 font-bold hidden sm:table-cell">Hits</th>
                      <th className="text-right py-2 px-3 text-white/30 font-bold hidden sm:table-cell">Bench</th>
                    </tr>
                  </thead>
                  <tbody>
                    {season_history.map(gw => (
                      <tr key={gw.event} className="border-b border-white/[0.02] hover:bg-white/[0.02] transition-colors">
                        <td className="py-1.5 px-3 text-white/50">{gw.event}</td>
                        <td className={cn("py-1.5 px-3 text-right font-bold", gw.points >= 60 ? "text-emerald-400/80" : gw.points <= 30 ? "text-red-400/80" : "text-white/60")}>{gw.points}</td>
                        <td className="py-1.5 px-3 text-right text-white/50">{gw.total_points}</td>
                        <td className="py-1.5 px-3 text-right text-white/40 hidden sm:table-cell">{formatRank(gw.rank)}</td>
                        <td className="py-1.5 px-3 text-right text-white/50">{formatRank(gw.overall_rank)}</td>
                        <td className="py-1.5 px-3 text-right text-white/30 hidden sm:table-cell">£{gw.value.toFixed(1)}m</td>
                        <td className="py-1.5 px-3 text-right text-white/40">{gw.event_transfers}</td>
                        <td className={cn("py-1.5 px-3 text-right hidden sm:table-cell", gw.event_transfers_cost > 0 ? "text-red-400/60" : "text-white/20")}>{gw.event_transfers_cost > 0 ? `-${gw.event_transfers_cost}` : "0"}</td>
                        <td className={cn("py-1.5 px-3 text-right hidden sm:table-cell", gw.points_on_bench > 5 ? "text-amber-400/60" : "text-white/20")}>{gw.points_on_bench}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === "transfers" && (
            <div className="bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/[0.04]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Recent Transfers</span>
              </div>
              {recent_transfers.length === 0 ? (
                <div className="p-8 text-center">
                  <ArrowRightLeft className="w-5 h-5 text-white/10 mx-auto mb-2" />
                  <p className="text-[11px] text-white/25">No transfers this season</p>
                </div>
              ) : (
                <div className="divide-y divide-white/[0.02]">
                  {recent_transfers.map((t, i) => (
                    <div key={i} className="px-4 py-2.5 flex items-center gap-3 hover:bg-white/[0.02] transition-colors">
                      <span className="text-[9px] font-mono text-white/20 w-8 shrink-0">GW{t.event}</span>
                      <div className="flex-1 flex items-center gap-2 min-w-0">
                        <div className="flex items-center gap-1">
                          <ArrowUpRight className="w-3 h-3 text-emerald-400/60 shrink-0" />
                          <span className="text-[11px] text-emerald-400/80 truncate">{t.element_in_name}</span>
                          <span className="text-[9px] font-mono text-white/20">£{t.element_in_cost.toFixed(1)}m</span>
                        </div>
                        <ChevronRight className="w-3 h-3 text-white/10 shrink-0" />
                        <div className="flex items-center gap-1">
                          <ArrowDownRight className="w-3 h-3 text-red-400/60 shrink-0" />
                          <span className="text-[11px] text-red-400/60 truncate">{t.element_out_name}</span>
                          <span className="text-[9px] font-mono text-white/20">£{t.element_out_cost.toFixed(1)}m</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {leagues.length > 0 && (
            <div className="mt-6 bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/[0.04]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Mini-Leagues</span>
              </div>
              <div className="divide-y divide-white/[0.02]">
                {leagues.map(league => (
                  <div key={league.id} className="px-4 py-2 flex items-center justify-between hover:bg-white/[0.02] transition-colors">
                    <span className="text-[11px] text-white/60">{league.name}</span>
                    <span className="text-[10px] font-mono font-bold text-white/40">#{league.rank ?? "—"}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {past_seasons.length > 0 && (
            <div className="mt-6 bg-white/[0.03] border border-white/[0.04] rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-white/[0.04]">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">Past Seasons</span>
              </div>
              <div className="divide-y divide-white/[0.02]">
                {past_seasons.map((s, i) => {
                  const totalPlayers: Record<string, number> = {
                    "2024/25": 11_400_000, "2023/24": 11_300_000, "2022/23": 11_000_000,
                    "2021/22": 9_100_000, "2020/21": 8_200_000, "2019/20": 7_600_000,
                    "2018/19": 6_500_000, "2017/18": 5_500_000, "2016/17": 4_500_000,
                    "2015/16": 3_800_000, "2014/15": 3_500_000, "2013/14": 3_000_000,
                    "2012/13": 2_500_000,
                  };
                  const total = totalPlayers[s.season_name] || 10_000_000;
                  const percentile = s.rank != null ? Math.max(0, Math.min(100, ((1 - s.rank / total) * 100))) : 0;
                  const pctStr = percentile >= 99.9 ? "Top 0.1%" :
                    percentile >= 99 ? `Top ${(100 - percentile).toFixed(1)}%` :
                    percentile >= 90 ? `Top ${Math.round(100 - percentile)}%` :
                    `Top ${Math.round(100 - percentile)}%`;
                  const pctColor = percentile >= 99 ? "text-emerald-400" :
                    percentile >= 95 ? "text-emerald-400/70" :
                    percentile >= 90 ? "text-yellow-400/70" :
                    percentile >= 75 ? "text-white/40" : "text-white/25";

                  return (
                    <div key={i} className="px-4 py-2.5 flex items-center justify-between hover:bg-white/[0.02] transition-colors">
                      <span className="text-[11px] text-white/60">{s.season_name}</span>
                      <div className="flex items-center gap-4">
                        <span className="text-[10px] font-mono text-white/40">{s.total_points.toLocaleString()} pts</span>
                        <span className="text-[10px] font-mono font-bold text-white/40 w-14 text-right">#{formatRank(s.rank)}</span>
                        <span className={cn("text-[9px] font-mono font-bold w-16 text-right", pctColor)}>{pctStr}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </TerminalLayout>
  );
}
