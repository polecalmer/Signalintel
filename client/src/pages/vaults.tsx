import React from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { 
  Trophy, 
  Users, 
  TrendingUp, 
  ArrowRight, 
  Target,
  Crown,
  List,
  Grid,
  Download,
  Filter,
  ChevronRight,
  Sparkles
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

// Mock Data
const LEAGUE_SUMMARY = [
  { label: "Active Leagues", value: "3", sub: "2 Premium" },
  { label: "Global Rank", value: "Top 5%", sub: "Top 8% Last GW" },
  { label: "Est. Win Share", value: "$3,250", sub: "+12.1% vs Entry", trend: "up" },
];

const LEAGUES = [
  { 
    id: 1, 
    name: "Bespoke Invitational", 
    type: "Premium",
    role: "Member",
    rank: 4, 
    total_players: 25, 
    prize_pool: "$12,500", 
    next_deadline: "1d 4h",
    top_rival: "Arne Slot",
    status: "Active" 
  },
  { 
    id: 2, 
    name: "Office H2H", 
    type: "Private",
    role: "Admin",
    rank: 1, 
    total_players: 12, 
    prize_pool: "$600", 
    next_deadline: "1d 4h",
    top_rival: "Dave from Accounting",
    status: "Active" 
  },
  { 
    id: 3, 
    name: "Global Elite Cup", 
    type: "Public",
    role: "Member",
    rank: 145, 
    total_players: 250, 
    prize_pool: "$250,000", 
    next_deadline: "1d 4h",
    top_rival: "Magnus Carlsen",
    status: "Active" 
  },
];

const STANDINGS = [
  { rank: 1, name: "Slot Machine", manager: "Arne Slot", gw: 82, total: 1450, form: "WWDLW" },
  { rank: 2, name: "Pep Roulette", manager: "Pep G.", gw: 65, total: 1442, form: "LWWWD" },
  { rank: 3, name: "Arteta Ball", manager: "Mikel A.", gw: 78, total: 1435, form: "WDWWW" },
  { rank: 4, name: "Besopke User", manager: "You", gw: 95, total: 1420, form: "WWWWW" },
  { rank: 5, name: "Ten Hag's Eras", manager: "Erik tH", gw: 42, total: 1380, form: "LLLDL" },
];

const EDGE_OPPORTUNITIES = [
  { player: "Cole Palmer", market: "Anytime G/A", edge: "+13%", mkt_prob: 42, model_prob: 55 },
  { player: "Gabriel", market: "Clean Sheet", edge: "+10%", mkt_prob: 38, model_prob: 48 },
  { player: "Haaland", market: "Hat-trick", edge: "+4%", mkt_prob: 8, model_prob: 12 },
  { player: "Saka", market: "Assist", edge: "+3%", mkt_prob: 32, model_prob: 35 },
];

function EdgeCard({ data }: { data: typeof EDGE_OPPORTUNITIES[0] }) {
  return (
    <div className="bg-card border border-border p-3 rounded-sm mb-2 last:mb-0">
      <div className="flex justify-between items-start mb-2">
        <div>
          <div className="text-xs font-bold text-foreground">{data.player}</div>
          <div className="text-[10px] text-muted-foreground">{data.market}</div>
        </div>
        <Badge variant="outline" className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 text-[10px] font-mono">
          {data.edge}
        </Badge>
      </div>
      
      <div className="space-y-1.5">
        {/* Comparison Bars */}
        <div className="flex items-center gap-2 text-[9px] font-mono">
          <div className="w-8 text-muted-foreground">Mkt</div>
          <div className="flex-1 h-1.5 bg-secondary rounded-full overflow-hidden">
            <div className="h-full bg-muted-foreground/50 rounded-full" style={{ width: `${data.mkt_prob}%` }} />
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
  );
}

export default function Vaults() {
  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden">
        
        {/* Clean Header */}
        <div className="h-14 border-b border-border flex items-center justify-between px-6 bg-background shrink-0">
           <div className="flex items-center gap-3">
              <div className="p-1.5 bg-secondary rounded-sm border border-border">
                 <Trophy className="w-4 h-4 text-foreground" />
              </div>
              <div>
                 <h1 className="text-sm font-semibold text-foreground">Mini-Leagues</h1>
                 <p className="text-[10px] text-muted-foreground font-mono">Active Competitions</p>
              </div>
           </div>
           
           <Button className="h-7 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90">
              <Users className="w-3 h-3 mr-2" /> Join League
           </Button>
        </div>

        {/* Simplified KPI Strip */}
        <div className="grid grid-cols-3 border-b border-border bg-background divide-x divide-border shrink-0">
           {LEAGUE_SUMMARY.map((stat, i) => (
              <div key={i} className="px-6 py-4 flex flex-col justify-center">
                 <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium mb-1">{stat.label}</span>
                 <div className="flex items-baseline gap-2">
                    <span className="text-xl font-medium text-foreground tracking-tight">{stat.value}</span>
                    <span className={cn(
                       "text-[10px] font-mono px-1.5 py-0.5 rounded-sm bg-secondary/50 text-muted-foreground",
                       stat.trend === 'up' && "text-emerald-500 bg-emerald-500/10"
                    )}>{stat.sub}</span>
                 </div>
              </div>
           ))}
        </div>

        <div className="flex flex-1 min-h-0 bg-secondary/5 p-6 gap-6">
           
           {/* Left Column: League List */}
           <div className="flex-[2] flex flex-col gap-6 min-w-0">
              <div className="space-y-4">
                 <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Your Leagues</h2>
                    <Button variant="ghost" size="sm" className="h-6 text-[10px] text-muted-foreground">View All</Button>
                 </div>
                 
                 {LEAGUES.map(league => (
                    <div key={league.id} className="bg-background border border-border rounded-sm p-4 hover:border-primary/30 transition-all cursor-pointer group shadow-sm">
                       <div className="flex justify-between items-start mb-4">
                          <div className="flex gap-3">
                             <div className="w-10 h-10 bg-secondary rounded-full flex items-center justify-center border border-border">
                                <Trophy className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                             </div>
                             <div>
                                <h3 className="font-semibold text-sm text-foreground">{league.name}</h3>
                                <div className="flex items-center gap-2 text-[10px] text-muted-foreground mt-0.5">
                                   <Badge variant="secondary" className="h-4 px-1 rounded-[2px] font-normal">{league.type}</Badge>
                                   <span>•</span>
                                   <span>{league.total_players} Managers</span>
                                </div>
                             </div>
                          </div>
                          <div className="text-right">
                             <div className="text-xs font-mono font-medium text-foreground">{league.prize_pool}</div>
                             <div className="text-[10px] text-muted-foreground">Prize Pool</div>
                          </div>
                       </div>
                       
                       <div className="bg-secondary/20 rounded-sm p-3 flex items-center justify-between">
                          <div className="flex gap-6">
                             <div>
                                <div className="text-[10px] text-muted-foreground uppercase mb-0.5">Your Rank</div>
                                <div className="text-sm font-bold text-foreground">#{league.rank}</div>
                             </div>
                             <div>
                                <div className="text-[10px] text-muted-foreground uppercase mb-0.5">Top Rival</div>
                                <div className="text-sm font-medium text-foreground">{league.top_rival}</div>
                             </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground" />
                       </div>
                    </div>
                 ))}
              </div>

              {/* Standings Snippet */}
              <div className="bg-background border border-border rounded-sm overflow-hidden flex-1 flex flex-col min-h-0">
                 <div className="h-10 border-b border-border flex items-center justify-between px-4 bg-background">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Bespoke Invitational Standings</h3>
                    <Filter className="w-3.5 h-3.5 text-muted-foreground" />
                 </div>
                 <div className="flex-1 overflow-auto">
                    <table className="w-full text-left">
                       <thead className="bg-secondary/20 text-[10px] text-muted-foreground font-medium uppercase">
                          <tr>
                             <th className="px-4 py-2 w-12 text-center">Pos</th>
                             <th className="px-4 py-2">Manager</th>
                             <th className="px-4 py-2 text-center">GW</th>
                             <th className="px-4 py-2 text-center">Total</th>
                             <th className="px-4 py-2 text-right">Form</th>
                          </tr>
                       </thead>
                       <tbody className="text-xs">
                          {STANDINGS.map((row, i) => (
                             <tr key={row.rank} className={cn(
                                "border-b border-border/50 hover:bg-secondary/10 transition-colors",
                                row.manager === "You" && "bg-primary/5 border-l-2 border-l-primary"
                             )}>
                                <td className="px-4 py-3 text-center font-mono text-muted-foreground">{row.rank}</td>
                                <td className="px-4 py-3 font-medium">
                                   <div className="text-foreground">{row.name}</div>
                                   <div className="text-[10px] text-muted-foreground">{row.manager}</div>
                                </td>
                                <td className="px-4 py-3 text-center font-mono">{row.gw}</td>
                                <td className="px-4 py-3 text-center font-bold font-mono">{row.total}</td>
                                <td className="px-4 py-3 text-right font-mono text-[10px] tracking-widest text-muted-foreground">{row.form}</td>
                             </tr>
                          ))}
                       </tbody>
                    </table>
                 </div>
              </div>
           </div>

           {/* Right Column: Analyst Edges */}
           <div className="w-80 flex flex-col gap-6 shrink-0">
              <div className="bg-background border border-border rounded-sm overflow-hidden shadow-sm flex flex-col h-full">
                 <div className="p-4 border-b border-border bg-card/10 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-emerald-500" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-foreground">Market Edges</h2>
                 </div>
                 
                 <div className="p-4 flex-1 overflow-y-auto">
                    <div className="text-[10px] text-muted-foreground mb-3 leading-relaxed">
                       Live arbitrage opportunities between prediction markets and your league rivals' ownership.
                    </div>
                    {EDGE_OPPORTUNITIES.map((edge, i) => (
                       <EdgeCard key={i} data={edge} />
                    ))}
                 </div>
                 
                 <div className="p-4 border-t border-border bg-secondary/10">
                    <Button variant="outline" className="w-full text-xs h-8 border-dashed border-border text-muted-foreground hover:text-foreground">
                       View All Signals
                    </Button>
                 </div>
              </div>
           </div>

        </div>
      </div>
    </TerminalLayout>
  );
}
