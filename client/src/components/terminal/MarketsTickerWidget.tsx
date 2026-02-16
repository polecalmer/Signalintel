import React from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Loader2, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { useLocation } from "wouter";

export function MarketsTickerWidget() {
  const [, navigate] = useLocation();
  const { data: markets = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/markets"],
    staleTime: 2 * 60 * 1000,
    refetchInterval: 2 * 60 * 1000,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-32 gap-2 text-muted-foreground">
        <Loader2 className="w-3 h-3 animate-spin" />
        <span className="text-[10px] font-mono">Loading markets...</span>
      </div>
    );
  }

  const topMovers = [...markets]
    .filter(m => m.yes_price > 5 && m.volume > 1000)
    .sort((a, b) => Math.abs(parseFloat(String(b.change_pct || "0"))) - Math.abs(parseFloat(String(a.change_pct || "0"))))
    .slice(0, 12);

  if (topMovers.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-muted-foreground">
        <span className="text-[10px] font-mono">No markets data</span>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border/30">
      {topMovers.map((m: any) => {
        const chg = parseFloat(String(m.change_pct || "0"));
        const isUp = chg > 0;
        const isDown = chg < 0;

        return (
          <div
            key={m.id}
            data-testid={`market-ticker-${m.id}`}
            className="px-3 py-2 hover:bg-secondary/10 transition-colors cursor-pointer flex items-center justify-between gap-2"
            onClick={() => navigate("/markets")}
          >
            <div className="flex-1 min-w-0">
              <div className="text-[11px] font-bold text-foreground truncate" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{m.name}</div>
              <div className="text-[9px] font-mono text-muted-foreground">
                Vol: {m.volume >= 1_000_000 ? `$${(m.volume / 1_000_000).toFixed(1)}M` : m.volume >= 1_000 ? `$${(m.volume / 1_000).toFixed(0)}K` : `$${m.volume}`}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <div className="text-[11px] font-mono font-bold text-emerald-500 tabular-nums">{Math.round(m.yes_price)}¢</div>
                <div className="text-[9px] font-mono text-red-400 tabular-nums">{Math.round(m.no_price)}¢</div>
              </div>

              <div className={cn(
                "flex items-center gap-0.5 text-[10px] font-mono font-bold tabular-nums min-w-[45px] justify-end",
                isUp ? "text-emerald-500" : isDown ? "text-red-400" : "text-muted-foreground"
              )}>
                {isUp ? <TrendingUp className="w-3 h-3" /> : isDown ? <TrendingDown className="w-3 h-3" /> : <Minus className="w-3 h-3" />}
                {chg > 0 ? "+" : ""}{chg.toFixed(1)}%
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
