import React from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

export function ProjectionsWidget() {
  const { data: sims, isLoading } = useQuery<any>({
    queryKey: ["/api/simulations"],
    staleTime: 5 * 60 * 1000,
    refetchInterval: 5 * 60 * 1000,
  });

  if (isLoading || !sims) {
    return (
      <div className="flex items-center justify-center h-32 gap-2 text-muted-foreground">
        <Loader2 className="w-3 h-3 animate-spin" />
        <span className="text-[10px]">Loading projections...</span>
      </div>
    );
  }

  const projections = (sims.player_projections || []).slice(0, 15);

  return (
    <div className="overflow-x-auto -webkit-overflow-scrolling-touch">
      <table className="w-full text-left border-collapse min-w-[280px]">
        <thead className="bg-white/[0.03] sticky top-0 z-10">
          <tr>
            <th className="p-1.5 sm:p-2 text-[9px] text-white/40 font-normal">Player</th>
            <th className="p-1.5 sm:p-2 text-[9px] text-white/40 font-normal text-right">GW</th>
            <th className="p-1.5 sm:p-2 text-[9px] text-white/40 font-normal text-right">3GW</th>
            <th className="p-1.5 sm:p-2 text-[9px] text-white/40 font-normal text-right">Fix</th>
          </tr>
        </thead>
        <tbody>
          {projections.map((p: any, i: number) => (
            <tr key={i} className="hover:bg-white/[0.04] transition-colors" data-testid={`projection-row-${i}`}>
              <td className="p-1.5 sm:p-2">
                <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{p.name}</span>
                  <span className="text-[9px] text-muted-foreground font-mono uppercase">{p.team_short} {p.position}</span>
                </div>
              </td>
              <td className="p-1.5 sm:p-2 text-[11px] font-mono text-right font-bold tabular-nums text-foreground">{p.projected_pts.toFixed(1)}</td>
              <td className="p-1.5 sm:p-2 text-[11px] font-mono text-right tabular-nums text-muted-foreground">{p.projected_3gw.toFixed(1)}</td>
              <td className="p-1.5 sm:p-2 text-[9px] font-mono text-right text-muted-foreground">
                {(p.fixtures_3gw || []).slice(0, 3).map((f: string, j: number) => (
                  <span key={j} className={cn(
                    "inline-block px-1 py-0.5 ml-0.5 bg-white/[0.04] rounded",
                    f.includes("(H)") ? "text-foreground" : "text-muted-foreground"
                  )}>{f}</span>
                ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
