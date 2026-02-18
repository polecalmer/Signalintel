import React from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Loader2, TrendingUp, TrendingDown } from "lucide-react";

interface EdgeSignal {
  id: string;
  player_name: string;
  player_team: string;
  position: string;
  market_name: string;
  market_context: string;
  model_prob: number;
  market_prob: number;
  edge_pct: number;
  confidence: "high" | "medium" | "low";
  reasoning: string;
  signal_type: "over" | "under";
  projected_pts: number;
  projected_3gw: number;
  price: number;
  ownership_pct: number;
  form: number;
  volume: number;
}

export function EdgeSignalsWidget() {
  const { data: signals = [], isLoading } = useQuery<EdgeSignal[]>({
    queryKey: ["/api/edge-signals"],
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32 gap-2 text-muted-foreground">
        <Loader2 className="w-3 h-3 animate-spin" />
        <span className="text-[10px]">Computing edges...</span>
      </div>
    );
  }

  if (signals.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-muted-foreground">
        <span className="text-[10px]">No edge signals detected</span>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border/50">
      {signals.map((s) => (
        <div
          key={s.id}
          data-testid={`edge-signal-${s.id}`}
          className="px-3 py-2.5 hover:bg-white/[0.04] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-1 gap-1.5">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <span className="text-[11px] sm:text-xs font-bold text-foreground truncate" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{s.player_name}</span>
              <span className="text-[9px] text-muted-foreground shrink-0">{s.player_team}</span>
              <span className={cn(
                "text-[8px] font-mono px-1.5 py-0.5 border rounded-lg",
                s.position === "FWD" ? "text-red-400 border-red-500/30 bg-red-500/5" :
                s.position === "MID" ? "text-blue-400 border-blue-500/30 bg-blue-500/5" :
                s.position === "DEF" ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/5" :
                "text-amber-400 border-amber-500/30 bg-amber-500/5"
              )}>{s.position}</span>
            </div>

            <div className={cn(
              "flex items-center gap-1 px-1.5 py-0.5 border rounded-lg text-[10px] font-mono font-bold",
              s.edge_pct > 0
                ? "text-emerald-400 border-emerald-500/30 bg-emerald-500/5"
                : "text-red-400 border-red-500/30 bg-red-500/5"
            )}>
              {s.edge_pct > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              {s.edge_pct > 0 ? "+" : ""}{s.edge_pct.toFixed(1)}%
            </div>
          </div>

          <div className="flex items-center gap-3 mb-1.5">
            <div className="flex-1">
              <div className="h-1.5 w-full bg-white/[0.04] rounded-full relative overflow-hidden">
                <div
                  className="absolute top-0 bottom-0 bg-muted-foreground/40"
                  style={{ left: 0, width: `${s.market_prob}%` }}
                />
                <div
                  className={cn(
                    "absolute top-0 bottom-0",
                    s.edge_pct > 0 ? "bg-emerald-500/50" : "bg-red-500/50"
                  )}
                  style={{
                    left: `${Math.min(s.market_prob, s.model_prob)}%`,
                    width: `${Math.abs(s.model_prob - s.market_prob)}%`
                  }}
                />
                <div className="absolute top-0 bottom-0 w-0.5 bg-foreground" style={{ left: `${s.model_prob}%` }} />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[9px] text-muted-foreground">
            <div className="flex items-center gap-2 sm:gap-3">
              <span>Proj: <span className="text-foreground font-bold">{s.projected_pts.toFixed(1)}pts</span></span>
              <span>£{s.price.toFixed(1)}m</span>
              <span>{s.ownership_pct.toFixed(1)}%</span>
            </div>
            <div className="flex items-center gap-2 sm:gap-3">
              <span>Form: <span className="text-foreground">{s.form.toFixed(1)}</span></span>
              <span className={cn(
                "font-bold",
                s.confidence === "high" ? "text-emerald-400" :
                s.confidence === "medium" ? "text-yellow-400" : "text-red-400"
              )}>{s.confidence}</span>
            </div>
          </div>

          <div className="mt-0.5 text-[8px] text-muted-foreground/50">
            {s.market_context}
          </div>

          <div className="mt-1 text-[9px] text-muted-foreground/60 italic opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
            {s.reasoning}
          </div>
        </div>
      ))}
    </div>
  );
}
