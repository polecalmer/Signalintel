import React from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Pitch } from "@/components/fpl/Pitch";
import { IntelligenceFeed } from "@/components/fpl/IntelligenceFeed";
import { MiniLeague } from "@/components/fpl/MiniLeague";
import { RankPanel } from "@/components/fpl/RankPanel";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Users, 
  Zap,
  TrendingUp,
  BarChart2,
  Calendar,
  AlertTriangle,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";

// Mock Data for "FPL Scout" Features
const FIXTURES = [
  { team: "ARS", opp: "IPS (H)", diff: 1 },
  { team: "MCI", opp: "BRE (H)", diff: 2 },
  { team: "LIV", opp: "MUN (A)", diff: 4 },
  { team: "NEW", opp: "CRY (H)", diff: 2 },
  { team: "CHE", opp: "TOT (A)", diff: 3 },
  { team: "AVL", opp: "EVE (H)", diff: 2 },
];

const EDGE_OPPORTUNITIES = [
  { player: "Cole Palmer", market: "Anytime G/A", edge: "+13%", mkt_prob: 42, model_prob: 55 },
  { player: "Gabriel", market: "Clean Sheet", edge: "+10%", mkt_prob: 38, model_prob: 48 },
  { player: "Haaland", market: "Hat-trick", edge: "+4%", mkt_prob: 8, model_prob: 12 },
  { player: "Saka", market: "Assist", edge: "+3%", mkt_prob: 32, model_prob: 35 },
];

const PLAYER_STATS = [
  { name: "Haaland", team: "MCI", xG: "1.24", xA: "0.05", form: "8.2", price: "£15.2", own: "72%" },
  { name: "Salah", team: "LIV", xG: "0.85", xA: "0.42", form: "7.5", price: "£13.1", own: "45%" },
  { name: "Saka", team: "ARS", xG: "0.45", xA: "0.55", form: "6.8", price: "£10.1", own: "58%" },
  { name: "Palmer", team: "CHE", xG: "0.62", xA: "0.35", form: "7.9", price: "£10.8", own: "62%" },
  { name: "Isak", team: "NEW", xG: "0.78", xA: "0.12", form: "5.4", price: "£8.4", own: "25%" },
  { name: "Mbeumo", team: "BRE", xG: "0.42", xA: "0.18", form: "6.1", price: "£7.2", own: "18%" },
  { name: "Gabriel", team: "ARS", xG: "0.15", xA: "0.02", form: "4.5", price: "£6.1", own: "28%" },
  { name: "Porro", team: "TOT", xG: "0.08", xA: "0.22", form: "3.8", price: "£5.8", own: "15%" },
];

const FDR_COLOR = {
  1: "bg-primary text-primary-foreground", // Easy
  2: "bg-primary/70 text-primary-foreground",
  3: "bg-muted text-muted-foreground", // Medium
  4: "bg-destructive/70 text-destructive-foreground", // Hard
  5: "bg-destructive text-destructive-foreground", // Hardest
};

function ScoutPanel() {
  return (
    <div className="flex flex-col h-full bg-card border-r border-border min-w-[300px] max-w-[350px]">
      
      {/* Rank Overview (New) */}
      <div className="p-3 bg-muted/20 border-b border-border">
         <RankPanel />
      </div>

      {/* Fixture Ticker */}
      <div className="p-3 border-b border-border">
        <div className="flex justify-between items-center mb-2">
          <span className="text-[10px] font-mono uppercase text-muted-foreground">Fixture Difficulty</span>
          <Button variant="ghost" size="icon" className="h-4 w-4"><Calendar className="w-3 h-3" /></Button>
        </div>
        <div className="space-y-1">
          {FIXTURES.map((fix, i) => (
            <div key={i} className="flex items-center justify-between text-xs py-1 hover:bg-white/5 px-1 rounded-sm cursor-pointer">
               <span className="font-bold w-8">{fix.team}</span>
               <div className={cn("px-1.5 py-0.5 rounded-sm font-mono text-[10px] min-w-[60px] text-center", FDR_COLOR[fix.diff as keyof typeof FDR_COLOR])}>
                  {fix.opp}
               </div>
               <span className="text-[10px] text-muted-foreground font-mono">GW23</span>
            </div>
          ))}
        </div>
      </div>

      {/* Stats Table */}
      <div className="flex-1 overflow-auto custom-scrollbar border-b border-border">
        <div className="sticky top-0 bg-card z-10 p-3 border-b border-border flex justify-between items-center">
           <span className="text-[10px] font-mono uppercase text-muted-foreground">xStats Leaderboard</span>
           <span className="text-[10px] text-primary cursor-pointer hover:underline">View All</span>
        </div>
        <table className="w-full text-left border-collapse">
           <thead className="bg-muted/30 sticky top-9 z-10">
              <tr>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal">Player</th>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal text-right">xG</th>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal text-right">xA</th>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal text-right">Own%</th>
              </tr>
           </thead>
           <tbody>
              {PLAYER_STATS.map((p, i) => (
                 <tr key={i} className="border-b border-border/50 hover:bg-white/5 group cursor-pointer">
                    <td className="p-2">
                       <div className="flex flex-col">
                          <span className="text-xs font-bold group-hover:text-primary transition-colors">{p.name}</span>
                          <span className="text-[10px] text-muted-foreground">{p.team} • {p.price}</span>
                       </div>
                    </td>
                    <td className="p-2 text-xs font-mono text-right">{p.xG}</td>
                    <td className="p-2 text-xs font-mono text-right">{p.xA}</td>
                    <td className="p-2 text-xs font-mono text-right text-muted-foreground">{p.own}</td>
                 </tr>
              ))}
           </tbody>
        </table>
      </div>

      {/* Mini League (New) - Takes up remaining vertical space */}
      <div className="h-[250px] border-t border-border">
         <MiniLeague />
      </div>
    </div>
  );
}

export default function Terminal() {
  return (
    <TerminalLayout>
      <div className="flex h-full overflow-hidden">
        
        {/* Left: Scout Panel */}
        <div className="hidden lg:block shrink-0">
           <ScoutPanel />
        </div>

        {/* Center: Game Terminal (Pitch) */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-background/50">
           
           {/* Scrollable Pitch Area */}
           <div className="flex-1 overflow-y-auto custom-scrollbar">
              {/* Gameweek Header */}
              <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border px-6 py-4 flex justify-between items-center">
                <div>
                   <h1 className="text-lg font-bold font-display tracking-tight text-foreground">Gameweek 23</h1>
                   <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground mt-1">
                      <span>Deadline: Fri 18:30</span>
                      <span className="text-primary">•</span>
                      <span>Your Rank: 145k</span>
                   </div>
                </div>
                <div className="flex gap-2">
                   <Button variant="outline" size="sm" className="h-7 border-dashed border-border text-xs">
                      <Users className="w-3 h-3 mr-2" /> Auto Pick
                   </Button>
                   <Button size="sm" className="h-7 bg-primary text-primary-foreground font-bold text-xs hover:bg-primary/90">
                      Save Team
                   </Button>
                </div>
             </div>

             <div className="p-6 flex flex-col items-center">
                {/* Pitch Container */}
                <div className="w-full max-w-2xl shadow-2xl shadow-black/50">
                   <Pitch />
                </div>

                {/* Bench */}
                <div className="mt-6 w-full max-w-2xl bg-card border border-border p-3 rounded-sm">
                   <div className="text-[10px] font-mono uppercase text-muted-foreground mb-2 flex justify-between">
                      <span>Substitutes</span>
                      <span>Bank: £0.4m</span>
                   </div>
                   <div className="flex justify-between gap-2">
                      {[1,2,3,4].map((i) => (
                         <div key={i} className="flex-1 flex items-center gap-2 bg-background border border-border px-2 py-2 rounded-sm opacity-60 hover:opacity-100 transition-opacity cursor-pointer hover:border-primary/50">
                            <div className="w-6 h-6 bg-secondary rounded-full flex items-center justify-center text-[10px] font-bold">
                               GK
                            </div>
                            <div className="flex flex-col overflow-hidden">
                               <span className="text-xs font-bold leading-none truncate">Turner</span>
                               <span className="text-[10px] font-mono text-muted-foreground">NFO</span>
                            </div>
                         </div>
                      ))}
                   </div>
                </div>
             </div>
           </div>

           {/* Intelligence Feed (Fixed Bottom) */}
           <div className="h-48 shrink-0 border-t border-border z-30">
              <IntelligenceFeed />
           </div>
        </div>

        {/* Right: Market Edges */}
        <div className="w-[320px] shrink-0 bg-card border-l border-border flex flex-col">
           <div className="p-4 border-b border-border bg-card/10 flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-500" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Market Edges</h2>
           </div>

           <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
              <div className="text-[10px] text-muted-foreground mb-3 leading-relaxed">
                 Live arbitrage opportunities between prediction markets and your league rivals' ownership.
              </div>
              
              {EDGE_OPPORTUNITIES.map((data, i) => (
                 <div key={i} className="bg-background border border-border p-3 rounded-sm mb-2 last:mb-0 hover:border-emerald-500/30 transition-colors group cursor-pointer">
                    <div className="flex justify-between items-start mb-2">
                       <div>
                          <div className="text-xs font-bold text-foreground group-hover:text-emerald-500 transition-colors">{data.player}</div>
                          <div className="text-[10px] text-muted-foreground">{data.market}</div>
                       </div>
                       <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[10px] font-mono h-5 px-1.5">
                          {data.edge}
                       </Badge>
                    </div>
                    
                    <div className="space-y-1.5 mt-3">
                       {/* Comparison Bars */}
                       <div className="flex items-center gap-2 text-[9px] font-mono">
                          <div className="w-8 text-muted-foreground">Mkt</div>
                          <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                             <div className="h-full bg-muted-foreground/30 rounded-full" style={{ width: `${data.mkt_prob}%` }} />
                          </div>
                          <div className="w-6 text-right text-muted-foreground">{data.mkt_prob}%</div>
                       </div>
                       
                       <div className="flex items-center gap-2 text-[9px] font-mono">
                          <div className="w-8 text-emerald-500">Model</div>
                          <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
                             <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${data.model_prob}%` }} />
                          </div>
                          <div className="w-6 text-right text-emerald-500">{data.model_prob}%</div>
                       </div>
                    </div>
                 </div>
              ))}
              
              <div className="mt-6 pt-4 border-t border-border">
                <div className="flex items-center gap-2 mb-3">
                   <TrendingUp className="w-4 h-4 text-muted-foreground" />
                   <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Transfer Trends</h3>
                </div>
                <div className="space-y-2">
                   {[
                      { n: "Joao Pedro", t: "BHA", chg: "+£0.2m", pct: "High Vol" },
                      { n: "Wissa", t: "BRE", chg: "+£0.1m", pct: "Med Vol" },
                      { n: "Foden", t: "MCI", chg: "-£0.1m", pct: "Low Vol" },
                   ].map((m, i) => (
                      <div key={i} className="flex justify-between items-center text-xs p-2 bg-secondary/30 rounded-sm">
                         <span className="font-medium text-foreground">{m.n} <span className="text-muted-foreground text-[10px]">({m.t})</span></span>
                         <span className={cn("font-mono font-bold", m.chg.startsWith('+') ? "text-primary" : "text-destructive")}>{m.chg}</span>
                      </div>
                   ))}
                </div>
              </div>
           </div>
        </div>
      </div>
    </TerminalLayout>
  );
}
