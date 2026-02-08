import React, { useState } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Play, 
  Settings, 
  RefreshCw, 
  TrendingUp, 
  Users, 
  ArrowRight, 
  BarChart2, 
  Activity,
  Calculator,
  ChevronRight,
  UserPlus,
  ArrowLeftRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

// --- MOCK DATA ---

const FIXTURE_SIMS = [
  { 
    id: 1, 
    home: "MCI", 
    away: "BRE", 
    homeWin: 82, 
    draw: 12, 
    awayWin: 6, 
    score: "3-0", 
    confidence: "High",
    xG: { home: 2.8, away: 0.4 }
  },
  { 
    id: 2, 
    home: "LIV", 
    away: "MUN", 
    homeWin: 55, 
    draw: 25, 
    awayWin: 20, 
    score: "2-1", 
    confidence: "Med",
    xG: { home: 1.9, away: 1.2 }
  },
  { 
    id: 3, 
    home: "ARS", 
    away: "EVE", 
    homeWin: 78, 
    draw: 15, 
    awayWin: 7, 
    score: "2-0", 
    confidence: "High",
    xG: { home: 2.1, away: 0.3 }
  },
];

const PLAYER_PROJECTIONS = [
  { 
    id: 1, 
    name: "Haaland", 
    team: "MCI", 
    pts: 8.4, 
    floor: 2, 
    ceiling: 16, 
    prob_return: 65, 
    metric: "Rotation Risk Adjusted" 
  },
  { 
    id: 2, 
    name: "Salah", 
    team: "LIV", 
    pts: 7.1, 
    floor: 3, 
    ceiling: 13, 
    prob_return: 58, 
    metric: "Penalty Duty" 
  },
  { 
    id: 3, 
    name: "Saka", 
    team: "ARS", 
    pts: 6.8, 
    floor: 3, 
    ceiling: 11, 
    prob_return: 52, 
    metric: "vs Low Block" 
  },
  { 
    id: 4, 
    name: "Watkins", 
    team: "AVL", 
    pts: 5.2, 
    floor: 2, 
    ceiling: 9, 
    prob_return: 41, 
    metric: "Away Form" 
  },
];

const TRANSFER_SCENARIOS = [
  {
    id: 1,
    out: "Solanke",
    in: "Toney",
    delta: "+4.2",
    confidence: 72,
    reason: "Toney has DGW25, Solanke faces MCI"
  },
  {
    id: 2,
    out: "Foden",
    in: "De Bruyne",
    delta: "-1.1",
    confidence: 65,
    reason: "KDB injury risk outweighs upside"
  }
];

// --- COMPONENTS ---

function FixtureCard({ fixture }: { fixture: typeof FIXTURE_SIMS[0] }) {
  return (
    <div className="bg-background border border-border p-3 hover:border-foreground transition-colors group">
      <div className="flex justify-between items-center mb-2">
        <div className="flex items-center gap-2 font-bold text-sm font-serif">
          <span className="text-foreground group-hover:text-primary transition-colors">{fixture.home}</span>
          <span className="text-muted-foreground text-xs font-mono">vs</span>
          <span className="text-foreground group-hover:text-primary transition-colors">{fixture.away}</span>
        </div>
        <Badge variant="outline" className="text-[10px] h-4 font-mono text-muted-foreground border-border rounded-none">
          GW25
        </Badge>
      </div>
      
      <div className="flex h-2 w-full border border-border overflow-hidden mb-2">
        <div className="bg-emerald-500 h-full" style={{ width: `${fixture.homeWin}%` }} />
        <div className="bg-secondary h-full" style={{ width: `${fixture.draw}%` }} />
        <div className="bg-rose-500 h-full" style={{ width: `${fixture.awayWin}%` }} />
      </div>
      
      <div className="flex justify-between text-[10px] text-muted-foreground font-mono mb-3 uppercase">
        <span>{fixture.homeWin}%</span>
        <span>{fixture.draw}%</span>
        <span>{fixture.awayWin}%</span>
      </div>

      <div className="flex justify-between items-end border-t border-border pt-2">
         <div className="text-[10px] text-muted-foreground font-mono uppercase">
            Est. Score: <span className="text-foreground font-semibold font-sans">{fixture.score}</span>
         </div>
         <div className="text-[10px] font-mono">
            xG: <span className="text-emerald-600">{fixture.xG.home}</span> - <span className="text-rose-600">{fixture.xG.away}</span>
         </div>
      </div>
    </div>
  );
}

function PlayerSimRow({ player }: { player: typeof PLAYER_PROJECTIONS[0] }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0 hover:bg-secondary/10 px-2 group transition-colors">
      <div className="w-32">
        <div className="text-xs font-semibold text-foreground font-serif">{player.name}</div>
        <div className="text-[10px] text-muted-foreground font-mono uppercase">{player.team} • {player.metric}</div>
      </div>
      
      <div className="flex-1 px-4">
        {/* Distribution Bar Visual */}
        <div className="relative h-6 w-full flex items-center">
          <div className="absolute left-0 right-0 h-1 bg-secondary rounded-none overflow-hidden border border-border">
             {/* Simple visual representation of distribution range */}
             <div 
               className="h-full bg-foreground/20 absolute" 
               style={{ 
                 left: `${(player.floor / 20) * 100}%`, 
                 right: `${100 - (player.ceiling / 20) * 100}%` 
               }} 
             />
             <div 
               className="h-2 w-2 bg-foreground rounded-none absolute top-1/2 -translate-y-1/2 border border-background rotate-45"
               style={{ left: `${(player.pts / 20) * 100}%` }}
             />
          </div>
        </div>
        <div className="flex justify-between text-[9px] text-muted-foreground font-mono mt-1 uppercase">
           <span>Floor: {player.floor}</span>
           <span>Ceiling: {player.ceiling}</span>
        </div>
      </div>

      <div className="w-16 text-right">
        <div className="text-sm font-bold text-foreground font-mono">{player.pts}</div>
        <div className="text-[9px] text-muted-foreground font-mono uppercase">{player.prob_return}% Return</div>
      </div>
    </div>
  );
}

export default function Simulations() {
  const { toast } = useToast();
  const [simState, setSimState] = useState<"IDLE" | "RUNNING" | "COMPLETE">("COMPLETE");
  const [iterations, setIterations] = useState(10000);

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden transition-colors duration-300">
        
        {/* Header */}
        <div className="h-12 border-b border-border flex items-center justify-between px-6 bg-background shrink-0">
           <div className="flex items-center gap-3">
              <div className="p-1.5 bg-secondary border border-border">
                 <Calculator className="w-4 h-4 text-foreground" />
              </div>
              <div>
                 <h1 className="text-sm font-semibold text-foreground font-serif uppercase tracking-wider">Monte Carlo Engine</h1>
                 <p className="text-[10px] text-muted-foreground font-mono uppercase">Probabilistic Forecasting & Scenario Planning</p>
              </div>
           </div>
           
           <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 bg-background border border-border px-2 py-1">
                 <span className="text-[10px] text-muted-foreground font-mono uppercase">Iterations:</span>
                 <select 
                    className="bg-transparent text-xs font-mono font-bold outline-none text-foreground uppercase"
                    value={iterations}
                    onChange={(e) => setIterations(Number(e.target.value))}
                 >
                    <option value={1000}>1,000</option>
                    <option value={10000}>10,000</option>
                    <option value={100000}>100,000</option>
                 </select>
              </div>
              <Button 
                size="sm" 
                className={cn(
                  "h-8 gap-2 font-mono text-xs uppercase rounded-none border border-transparent",
                  simState === "RUNNING" ? "bg-secondary text-muted-foreground" : "bg-foreground text-background hover:bg-foreground/90"
                )}
                onClick={() => {
                  setSimState("RUNNING");
                  setTimeout(() => setSimState("COMPLETE"), 2000);
                }}
              >
                {simState === "RUNNING" ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Play className="w-3.5 h-3.5" />
                )}
                {simState === "RUNNING" ? "Simulating..." : "Run Sim"}
              </Button>
           </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
           
           {/* Left: Fixture Probability */}
           <div className="w-72 border-r border-border bg-background flex flex-col shrink-0">
              <div className="p-4 border-b border-border flex justify-between items-center bg-secondary/10">
                 <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2 font-mono">
                    <Activity className="w-3.5 h-3.5" /> Match Outcomes
                 </h3>
                 <Badge variant="secondary" className="text-[9px] font-mono rounded-none border border-border">GW25</Badge>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                 {FIXTURE_SIMS.map(fixture => (
                    <FixtureCard key={fixture.id} fixture={fixture} />
                 ))}
                 <div className="p-3 border border-dashed border-border text-center hover:bg-secondary/10 cursor-pointer transition-colors" onClick={() => { toast({ title: "All Fixtures", description: "Full fixture simulation view with detailed match-by-match breakdowns and player-level projections is planned for a future release." }); }}>
                    <span className="text-[10px] text-muted-foreground font-mono uppercase">View all 10 fixtures</span>
                 </div>
              </div>
           </div>

           {/* Center: Player Projections */}
           <div className="flex-1 flex flex-col min-w-0 bg-background border-r border-border">
              <div className="h-10 border-b border-border flex items-center justify-between px-4 bg-secondary/10">
                 <div className="flex items-center gap-2">
                    <Users className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-xs font-bold text-foreground font-mono uppercase tracking-wider">Player Performance Distribution</span>
                 </div>
                 <div className="flex gap-2">
                     <span className="text-[10px] text-muted-foreground font-mono uppercase">Model: Ensemble v4.2</span>
                     <span className="text-[10px] text-muted-foreground font-mono">|</span>
                     <span className="text-[10px] text-emerald-600 font-mono uppercase">Calibrated</span>
                 </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                 <div className="bg-background border border-border">
                    <div className="grid grid-cols-1 divide-y divide-border">
                       {PLAYER_PROJECTIONS.map(player => (
                          <PlayerSimRow key={player.id} player={player} />
                       ))}
                       {/* Duplicates for demo */}
                       {PLAYER_PROJECTIONS.map(player => (
                          <PlayerSimRow key={`dup-${player.id}`} player={{...player, id: player.id + 10, pts: player.pts - 1}} />
                       ))}
                    </div>
                 </div>
              </div>
           </div>

           {/* Right: Transfer Simulator */}
           <div className="w-80 bg-background flex flex-col shrink-0">
              <div className="p-4 border-b border-border bg-emerald-500/5">
                 <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-600 flex items-center gap-2 font-mono">
                    <ArrowLeftRight className="w-3.5 h-3.5" /> Transfer Planner
                 </h3>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                 <div className="bg-background border border-border p-3 shadow-sm hover:shadow-md transition-shadow">
                    <div className="text-[10px] font-bold text-muted-foreground uppercase mb-2 font-mono">Current Projection</div>
                    <div className="flex justify-between items-baseline mb-1">
                       <span className="text-2xl font-serif font-medium text-foreground">62.4</span>
                       <span className="text-xs text-muted-foreground font-mono uppercase">pts</span>
                    </div>
                    <div className="h-1.5 w-full bg-secondary rounded-none overflow-hidden border border-border">
                       <div className="h-full bg-foreground w-[65%]" />
                    </div>
                 </div>

                 <div>
                    <div className="flex justify-between items-center mb-2">
                       <span className="text-[10px] font-bold text-muted-foreground uppercase font-mono">Scenario A</span>
                       <Badge variant="outline" className="text-[9px] border-emerald-500/30 text-emerald-600 bg-emerald-500/10 rounded-none font-mono uppercase">Recommended</Badge>
                    </div>
                    
                    {TRANSFER_SCENARIOS.map(scenario => (
                       <div key={scenario.id} className="bg-background border border-border p-3 mb-2 last:mb-0 hover:border-foreground cursor-pointer transition-colors group">
                          <div className="flex items-center justify-between mb-2">
                             <div className="flex items-center gap-2">
                                <div className="text-xs font-serif text-rose-600 line-through decoration-rose-500/50">{scenario.out}</div>
                                <ArrowRight className="w-3 h-3 text-muted-foreground" />
                                <div className="text-xs font-serif text-emerald-600 font-bold">{scenario.in}</div>
                             </div>
                             <span className={cn(
                                "text-xs font-mono font-bold",
                                scenario.delta.startsWith('+') ? "text-emerald-600" : "text-rose-600"
                             )}>{scenario.delta} pts</span>
                          </div>
                          <p className="text-[10px] text-muted-foreground leading-tight group-hover:text-foreground transition-colors font-mono">
                             {scenario.reason}
                          </p>
                       </div>
                    ))}
                 </div>

                 <Button variant="outline" className="w-full border-dashed border-border text-muted-foreground hover:text-foreground hover:border-foreground text-xs h-9 rounded-none font-mono uppercase" onClick={() => { toast({ title: "Add Transfer Scenario", description: "Build custom transfer scenarios with multi-week point projections and budget impact analysis." }); }}>
                    <UserPlus className="w-3.5 h-3.5 mr-2" />
                    Add Transfer Scenario
                 </Button>
              </div>
           </div>

        </div>
      </div>
    </TerminalLayout>
  );
}
