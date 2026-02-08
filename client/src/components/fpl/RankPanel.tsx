import React from "react";
import { TrendingUp, Globe, Target, ArrowUp } from "lucide-react";

export function RankPanel() {
  return (
    <div className="grid grid-cols-2 bg-background border border-border mb-4">
       
       {/* Overall Rank */}
       <div className="p-3 border-r border-border hover:bg-secondary/10 transition-colors cursor-pointer group">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-muted-foreground mb-1">
             <Globe className="w-3 h-3 group-hover:text-primary transition-colors" /> Overall Rank
          </div>
          <div className="flex items-baseline gap-2">
             <span className="text-xl font-serif font-bold text-foreground tracking-tight">145,203</span>
             <span className="text-[10px] font-mono text-emerald-600 flex items-center">
                <ArrowUp className="w-2 h-2 mr-0.5" /> 12k
             </span>
          </div>
          <div className="w-full bg-secondary h-px mt-2 mb-1">
             <div className="bg-foreground h-full w-[85%]" />
          </div>
          <span className="text-[9px] text-muted-foreground font-mono uppercase">Top 1.5%</span>
       </div>

       {/* Gameweek Rank */}
       <div className="p-3 hover:bg-secondary/10 transition-colors cursor-pointer group">
          <div className="flex items-center gap-1.5 text-[10px] font-mono uppercase text-muted-foreground mb-1">
             <Target className="w-3 h-3 group-hover:text-primary transition-colors" /> GW Rank
          </div>
          <div className="flex items-baseline gap-2">
             <span className="text-xl font-serif font-bold text-foreground tracking-tight">45,102</span>
          </div>
          <div className="flex items-center gap-2 mt-1">
             <span className="text-[10px] font-mono text-foreground font-bold">82 pts</span>
             <span className="text-[9px] text-muted-foreground font-mono">(Avg: 54)</span>
          </div>
          <span className="text-[9px] text-emerald-600 font-mono mt-0.5 uppercase block">Top 0.5%</span>
       </div>

    </div>
  );
}
