import React from "react";
import { Globe, Target, ArrowUp, ArrowDown } from "lucide-react";

interface RankPanelProps {
  overallRank?: number;
  gwRank?: number;
  gwPoints?: number;
  overallPoints?: number;
  percentileRank?: number;
}

function formatRank(rank: number): string {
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

export function RankPanel({ overallRank, gwRank, gwPoints, overallPoints, percentileRank }: RankPanelProps) {
  return (
    <div className="grid grid-cols-2 bg-background/80 backdrop-blur-md border border-white/[0.04] rounded-xl mb-4 overflow-hidden">
       
       <div className="p-3 border-r border-white/[0.04] hover:bg-white/[0.06] transition-colors cursor-pointer group">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
             <Globe className="w-3 h-3 group-hover:text-primary transition-colors" /> Overall Rank
          </div>
          <div className="flex items-baseline gap-2">
             <span className="text-xl font-bold text-foreground tracking-tight font-mono tabular-nums" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
               {overallRank ? formatRank(overallRank) : "—"}
             </span>
          </div>
          {overallPoints != null && (
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-mono tabular-nums text-foreground font-bold">{overallPoints} pts</span>
            </div>
          )}
          {overallRank && (
            <span className="text-[9px] text-muted-foreground font-mono tabular-nums">{getPercentile(overallRank)}</span>
          )}
       </div>

       <div className="p-3 hover:bg-white/[0.06] transition-colors cursor-pointer group">
          <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground mb-1">
             <Target className="w-3 h-3 group-hover:text-primary transition-colors" /> GW Rank
          </div>
          <div className="flex items-baseline gap-2">
             <span className="text-xl font-bold text-foreground tracking-tight font-mono tabular-nums" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
               {gwRank ? formatRank(gwRank) : "—"}
             </span>
          </div>
          {gwPoints != null && (
            <div className="flex items-center gap-2 mt-1">
              <span className="text-[10px] font-mono tabular-nums text-foreground font-bold">{gwPoints} pts</span>
            </div>
          )}
          {gwRank && (
            <span className="text-[9px] text-emerald-600 font-mono tabular-nums mt-0.5 block">{getPercentile(gwRank)}</span>
          )}
       </div>

    </div>
  );
}
