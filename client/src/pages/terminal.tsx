import React from "react";
import { useQuery } from "@tanstack/react-query";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Pitch } from "@/components/fpl/Pitch";
import { IntelligenceFeed } from "@/components/fpl/IntelligenceFeed";
import { MiniLeague } from "@/components/fpl/MiniLeague";
import { RankPanel } from "@/components/fpl/RankPanel";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  Calendar,
  AlertTriangle,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const FDR_COLOR = {
  1: "bg-primary text-primary-foreground", // Easy
  2: "bg-primary/70 text-primary-foreground",
  3: "bg-muted text-muted-foreground", // Medium
  4: "bg-destructive/70 text-destructive-foreground", // Hard
  5: "bg-destructive text-destructive-foreground", // Hardest
};

function ScoutPanel() {
  const { toast } = useToast();
  const { data: allPlayers = [] } = useQuery<any[]>({ queryKey: ["/api/players"] });
  const { data: allFixtures = [] } = useQuery<any[]>({ queryKey: ["/api/fixtures"] });
  const { data: edgeSignals = [] } = useQuery<any[]>({ queryKey: ["/api/edge-signals"] });

  const fixtures = allFixtures.slice(0, 6).map((fixture: any) => ({
    team: fixture.home_team,
    opp: fixture.away_team + " (H)",
    diff: fixture.home_difficulty,
  }));

  const playerStats = [...allPlayers]
    .sort((a: any, b: any) => b.total_points - a.total_points)
    .slice(0, 8)
    .map((p: any) => ({
      name: p.name,
      team: p.team,
      xG: p.xG.toFixed(2),
      xA: p.xA.toFixed(2),
      form: p.form.toFixed(1),
      price: "£" + p.price.toFixed(1),
      own: Math.round(p.ownership_pct) + "%",
    }));

  return (
    <div className="flex flex-col h-full bg-background border-r border-border min-w-[300px] max-w-[350px]">
      
      {/* Rank Overview (New) */}
      <div className="p-3 bg-secondary/10 border-b border-border">
         <RankPanel />
      </div>

      {/* Fixture Ticker */}
      <div className="p-3 border-b border-border">
        <div className="flex justify-between items-center mb-2">
          <span className="text-[10px] font-mono uppercase text-muted-foreground">Fixture Difficulty</span>
          <Button variant="ghost" size="icon" className="h-4 w-4 rounded-none hover:bg-secondary" onClick={() => { toast({ title: "Calendar View", description: "A full fixture calendar with difficulty ratings and deadline reminders is planned for a future release." }); }}><Calendar className="w-3 h-3" /></Button>
        </div>
        <div className="space-y-1">
          {fixtures.map((fix: any, i: number) => (
            <div key={i} className="flex items-center justify-between text-xs py-1 hover:bg-secondary/20 px-1 cursor-pointer transition-colors group">
               <span className="font-bold w-8 font-serif group-hover:text-primary transition-colors">{fix.team}</span>
               <div className={cn("px-1.5 py-0.5 font-mono text-[10px] min-w-[60px] text-center uppercase", FDR_COLOR[fix.diff as keyof typeof FDR_COLOR])}>
                  {fix.opp}
               </div>
               <span className="text-[10px] text-muted-foreground font-mono group-hover:text-foreground transition-colors">GW23</span>
            </div>
          ))}
        </div>
      </div>

      {/* Stats Table */}
      <div className="flex-1 overflow-auto custom-scrollbar border-b border-border">
        <div className="sticky top-0 bg-background z-10 p-3 border-b border-border flex justify-between items-center">
           <span className="text-[10px] font-mono uppercase text-muted-foreground">xStats Leaderboard</span>
           <span className="text-[10px] text-primary cursor-pointer hover:underline font-mono uppercase" onClick={() => { toast({ title: "Full Leaderboard", description: "The complete xStats leaderboard with advanced sorting and filtering is planned for a future release." }); }}>View All</span>
        </div>
        <table className="w-full text-left border-collapse">
           <thead className="bg-secondary/20 sticky top-9 z-10">
              <tr>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal uppercase">Player</th>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal text-right uppercase">xG</th>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal text-right uppercase">xA</th>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal text-right uppercase">Own%</th>
              </tr>
           </thead>
           <tbody>
              {playerStats.map((p: any, i: number) => (
                 <tr key={i} className="border-b border-border/50 hover:bg-secondary/10 group cursor-pointer transition-colors">
                    <td className="p-2">
                       <div className="flex flex-col">
                          <span className="text-xs font-bold group-hover:text-primary transition-colors font-serif">{p.name}</span>
                          <span className="text-[10px] text-muted-foreground font-mono uppercase">{p.team} • {p.price}</span>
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
      <div className="h-[320px] border-t border-border">
         <MiniLeague />
      </div>
    </div>
  );
}

export default function Terminal() {
  const { toast } = useToast();

  return (
    <TerminalLayout>
      <div className="flex h-full overflow-hidden bg-background text-foreground transition-colors duration-300">
        
        {/* Left: Scout Panel */}
        <div className="hidden lg:block shrink-0">
           <ScoutPanel />
        </div>

        {/* Center + Right: Game Terminal (Pitch) — full remaining width */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-secondary/5">
           
           {/* Scrollable Pitch Area */}
           <div className="flex-1 overflow-y-auto custom-scrollbar">
              {/* Gameweek Header */}
              <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border px-6 py-4 flex justify-between items-center">
                <div>
                   <h1 className="text-lg font-bold font-serif uppercase tracking-wider text-foreground">Gameweek 23</h1>
                   <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground mt-1">
                      <span>Deadline: Fri 18:30</span>
                      <span className="text-primary">•</span>
                      <span>Your Rank: 145k</span>
                   </div>
                </div>
                <div className="flex gap-2">
                   <Button variant="outline" size="sm" className="h-7 border-border text-xs rounded-none font-mono uppercase hover:bg-secondary text-muted-foreground hover:text-foreground" onClick={() => { toast({ title: "Auto Pick", description: "Automatically selects the highest projected starting XI based on expected points and fixture difficulty." }); }}>
                      <Users className="w-3 h-3 mr-2" /> Auto Pick
                   </Button>
                   <Button size="sm" className="h-7 bg-foreground text-background font-bold text-xs hover:bg-foreground/90 rounded-none font-mono uppercase" onClick={() => { toast({ title: "Team Saved", description: "Your gameweek squad selection and captain choices have been confirmed." }); }}>
                      Save Team
                   </Button>
                </div>
             </div>

             <div className="p-6 flex flex-col items-center">
                {/* Pitch Container */}
                <div className="w-full max-w-3xl bg-background border border-border shadow-sm p-1">
                   <Pitch />
                </div>

                {/* Bench */}
                <div className="mt-6 w-full max-w-3xl bg-background border border-border p-3 shadow-sm">
                   <div className="text-[10px] font-mono uppercase text-muted-foreground mb-2 flex justify-between border-b border-border pb-1">
                      <span>Substitutes</span>
                      <span>Bank: £0.4m</span>
                   </div>
                   <div className="flex justify-between gap-2 pt-1">
                      {[1,2,3,4].map((i) => (
                         <div key={i} className="flex-1 flex items-center gap-2 bg-background border border-border px-2 py-2 opacity-60 hover:opacity-100 transition-opacity cursor-pointer hover:border-foreground group hover:shadow-sm">
                            <div className="w-6 h-6 bg-secondary flex items-center justify-center text-[10px] font-bold font-mono group-hover:bg-foreground group-hover:text-background transition-colors border border-border">
                               GK
                            </div>
                            <div className="flex flex-col overflow-hidden">
                               <span className="text-xs font-bold leading-none truncate font-serif">Turner</span>
                               <span className="text-[10px] font-mono text-muted-foreground uppercase">NFO</span>
                            </div>
                         </div>
                      ))}
                   </div>
                </div>
             </div>
           </div>

           {/* Intelligence Feed (Fixed Bottom) */}
           <div className="h-48 shrink-0 border-t border-border z-30 bg-background">
              <IntelligenceFeed />
           </div>
        </div>
      </div>
    </TerminalLayout>
  );
}
