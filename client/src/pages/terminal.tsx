import React from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Pitch } from "@/components/fpl/Pitch";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  ArrowRightLeft, 
  Users, 
  Trophy, 
  TrendingUp, 
  AlertCircle,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function Terminal() {
  return (
    <TerminalLayout>
      <div className="flex flex-col lg:flex-row h-full gap-4 p-4 overflow-hidden">
        
        {/* Left: Squad Management (Game Terminal) */}
        <div className="flex-[2] flex flex-col min-h-0 space-y-4 overflow-y-auto custom-scrollbar pr-2">
          
          {/* Gameweek Header */}
          <div className="bg-card border border-border p-4 rounded-sm flex justify-between items-center shrink-0">
             <div>
                <h1 className="text-xl font-bold font-display tracking-tight text-foreground">Gameweek 23</h1>
                <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground mt-1">
                   <span>Deadline: Fri 18:30</span>
                   <span className="text-primary">•</span>
                   <span>Your Rank: 145k</span>
                </div>
             </div>
             <div className="flex gap-2">
                <Button variant="outline" size="sm" className="h-8 border-dashed border-border text-xs">
                   <Users className="w-3 h-3 mr-2" /> Auto Pick
                </Button>
                <Button size="sm" className="h-8 bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90">
                   Save Team
                </Button>
             </div>
          </div>

          {/* The Pitch View */}
          <div className="flex-1 min-h-[500px]">
             <Pitch />
          </div>

          {/* Bench (Compact) */}
          <div className="bg-card/50 border border-border p-3 rounded-sm">
             <div className="text-[10px] font-mono uppercase text-muted-foreground mb-2">Substitutes</div>
             <div className="flex justify-start gap-4">
                {[1,2,3,4].map((i) => (
                   <div key={i} className="flex items-center gap-2 bg-background border border-border px-2 py-1.5 rounded-sm opacity-60 hover:opacity-100 transition-opacity cursor-pointer">
                      <div className="w-6 h-6 bg-secondary rounded-full flex items-center justify-center text-[10px]">
                         GK
                      </div>
                      <div className="flex flex-col">
                         <span className="text-xs font-bold leading-none">Turner</span>
                         <span className="text-[10px] font-mono text-muted-foreground">NFO</span>
                      </div>
                   </div>
                ))}
             </div>
          </div>

        </div>

        {/* Right: Analytical Sidepanel (The "Edge" Layer) */}
        <div className="flex-1 flex flex-col min-h-0 bg-card border-l border-border -m-4 ml-0 p-4 lg:w-[400px]">
           
           <div className="flex items-center gap-2 mb-6">
              <Zap className="w-4 h-4 text-primary" />
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground">Market Edges</h2>
           </div>

           {/* Edge Cards */}
           <div className="space-y-3 overflow-y-auto flex-1 pr-2">
              {[
                 { p: "Cole Palmer", m: "Anytime G/A", prob: "55%", imp: "42%", val: "+13%", type: "high" },
                 { p: "Gabriel", m: "Clean Sheet", prob: "48%", imp: "38%", val: "+10%", type: "high" },
                 { p: "Haaland", m: "Hat-trick", prob: "12%", imp: "8%", val: "+4%", type: "med" },
                 { p: "Saka", m: "Assist", prob: "35%", imp: "32%", val: "+3%", type: "low" },
              ].map((item, i) => (
                 <div key={i} className="bg-background border border-border hover:border-primary/40 transition-colors p-3 rounded-sm group cursor-pointer relative overflow-hidden">
                    {item.type === 'high' && <div className="absolute top-0 right-0 w-8 h-8 bg-primary/10 -mr-4 -mt-4 rotate-45" />}
                    
                    <div className="flex justify-between items-start mb-2">
                       <div className="flex flex-col">
                          <span className="font-bold text-sm">{item.p}</span>
                          <span className="text-[10px] font-mono text-muted-foreground">{item.m}</span>
                       </div>
                       <div className={cn(
                          "font-mono font-bold text-sm px-1.5 py-0.5 rounded-sm bg-secondary",
                          item.type === 'high' ? "text-primary bg-primary/10" : "text-foreground"
                       )}>
                          {item.val}
                       </div>
                    </div>

                    {/* Progress Bar Comparison */}
                    <div className="space-y-1.5">
                       <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                          <span>Mkt: {item.imp}</span>
                          <span>Model: <span className="text-primary">{item.prob}</span></span>
                       </div>
                       <div className="h-1.5 bg-secondary rounded-full overflow-hidden w-full relative">
                          <div className="absolute top-0 left-0 h-full bg-muted-foreground/30" style={{ width: item.imp }} />
                          <div className="absolute top-0 left-0 h-full bg-primary" style={{ width: item.prob, opacity: 0.5 }} />
                       </div>
                    </div>
                    
                    <div className="mt-3 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                       <Button size="sm" className="w-full h-7 text-[10px] font-bold bg-primary text-primary-foreground hover:bg-primary/90">
                          TRADE POSITION
                       </Button>
                    </div>
                 </div>
              ))}
           </div>
           
           {/* Market Context Widget */}
           <div className="mt-4 pt-4 border-t border-border">
              <div className="text-[10px] font-mono uppercase text-muted-foreground mb-3">Transfer Market Movers</div>
              <div className="space-y-2">
                 {[
                    { n: "Joao Pedro", t: "BHA", chg: "+£0.2m", pct: "High Vol" },
                    { n: "Wissa", t: "BRE", chg: "+£0.1m", pct: "Med Vol" },
                    { n: "Foden", t: "MCI", chg: "-£0.1m", pct: "Low Vol" },
                 ].map((m, i) => (
                    <div key={i} className="flex justify-between items-center text-xs">
                       <span className="font-medium text-foreground">{m.n} <span className="text-muted-foreground text-[10px]">({m.t})</span></span>
                       <div className="flex items-center gap-2 font-mono">
                          <span className={cn(m.chg.startsWith('+') ? "text-primary" : "text-destructive")}>{m.chg}</span>
                       </div>
                    </div>
                 ))}
              </div>
           </div>

        </div>
      </div>
    </TerminalLayout>
  );
}
