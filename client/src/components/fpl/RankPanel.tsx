import React from "react";
import { TrendingUp, Globe, Target, ArrowUp } from "lucide-react";

export function RankPanel() {
  return (
    <div className="grid grid-cols-2 gap-px bg-border border border-border rounded-sm overflow-hidden mb-4">
       
       {/* Overall Rank */}
       <div className="bg-card p-3 flex flex-col gap-1 hover:bg-muted/10 transition-colors cursor-pointer group">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-muted-foreground">
             <Globe className="w-3 h-3 group-hover:text-primary transition-colors" /> Overall Rank
          </div>
          <div className="flex items-baseline gap-2">
             <span className="text-xl font-mono font-bold text-foreground tracking-tight">145,203</span>
             <span className="text-[10px] font-mono text-primary flex items-center">
                <ArrowUp className="w-2 h-2 mr-0.5" /> 12k
             </span>
          </div>
          <div className="w-full bg-secondary h-1 rounded-full overflow-hidden mt-1">
             <div className="bg-primary h-full w-[85%]" />
          </div>
          <span className="text-[9px] text-muted-foreground text-right mt-0.5">Top 1.5%</span>
       </div>

       {/* Gameweek Rank */}
       <div className="bg-card p-3 flex flex-col gap-1 hover:bg-muted/10 transition-colors cursor-pointer group">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-muted-foreground">
             <Target className="w-3 h-3 group-hover:text-primary transition-colors" /> GW Rank
          </div>
          <div className="flex items-baseline gap-2">
             <span className="text-xl font-mono font-bold text-foreground tracking-tight">45,102</span>
          </div>
          <div className="flex items-center gap-2 mt-1">
             <span className="text-[10px] font-mono text-foreground">82 pts</span>
             <span className="text-[9px] text-muted-foreground">(Avg: 54)</span>
          </div>
          <span className="text-[9px] text-primary font-mono mt-0.5">Top 0.5%</span>
       </div>

    </div>
  );
}
