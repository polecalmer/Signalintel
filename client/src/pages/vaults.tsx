import React from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  Trophy, 
  Users, 
  TrendingUp, 
  TrendingDown, 
  Minus, 
  ArrowUpRight, 
  Shield, 
  Target,
  Crown,
  Medal,
  Activity
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";

// Mock Data
const LEAGUES = [
  { id: 1, name: "Bespoke Invitational", stake: "$500", pot: "$12,500", rank: "4th", participants: 25, status: "Active" },
  { id: 2, name: "Office H2H", stake: "$50", pot: "$600", rank: "1st", participants: 12, status: "Active" },
  { id: 3, name: "Global Elite Cup", stake: "$1000", pot: "$250,000", rank: "145th", participants: 250, status: "Active" },
];

const LEADERBOARD = [
  { rank: 1, name: "Slot Machine", manager: "Arne Slot", gw: 82, total: 1450, change: "up", captain: "Haaland", chips: "WC, FH", value: "£104.5" },
  { rank: 2, name: "Pep Roulette", manager: "Pep G.", gw: 65, total: 1442, change: "down", captain: "Foden", chips: "WC", value: "£103.2" },
  { rank: 3, name: "Arteta Ball", manager: "Mikel A.", gw: 78, total: 1435, change: "up", captain: "Saka", chips: "None", value: "£102.8" },
  { rank: 4, name: "Ange Ball", manager: "Ange P.", gw: 95, total: 1420, change: "up", captain: "Son", chips: "TC", value: "£101.5" },
  { rank: 5, name: "Ten Hag's Eras", manager: "Erik tH", gw: 42, total: 1380, change: "down", captain: "Onana", chips: "WC, BB", value: "£100.2" },
  { rank: 6, name: "Dyche Ball", manager: "Sean D.", gw: 55, total: 1350, change: "same", captain: "Pickford", chips: "None", value: "£99.8" },
  { rank: 7, name: "Kloop's Kids", manager: "Jurgen K.", gw: 60, total: 1340, change: "down", captain: "Salah", chips: "WC", value: "£103.5" },
  { rank: 8, name: "Emery's Good Ebening", manager: "Unai E.", gw: 88, total: 1335, change: "up", captain: "Watkins", chips: "None", value: "£102.1" },
];

const RIVALS = [
  { name: "Pep Roulette", gap: "8 pts", status: "Chasing", trend: "Closing" },
  { name: "Ange Ball", gap: "15 pts", status: "Leading", trend: "Widening" },
];

export default function Vaults() {
  return (
    <TerminalLayout>
      <div className="flex flex-col h-full space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
           <div>
              <h1 className="text-2xl font-display font-bold text-foreground flex items-center gap-3">
                 <Trophy className="w-8 h-8 text-primary" /> 
                 Vaults HQ
              </h1>
              <p className="text-sm text-muted-foreground font-mono mt-1">
                 Manage your active leagues, track payouts, and monitor rivals.
              </p>
           </div>
           
           <div className="flex gap-3">
              <Button variant="outline" className="font-mono text-xs h-9">
                 <Shield className="w-3 h-3 mr-2" /> Rules
              </Button>
              <Button className="font-mono text-xs font-bold h-9 bg-primary text-primary-foreground hover:bg-primary/90">
                 <ArrowUpRight className="w-3 h-3 mr-2" /> Create Vault
              </Button>
           </div>
        </div>

        {/* Top Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
           <Card className="bg-card/50 border-border">
              <CardContent className="p-6 flex items-center justify-between">
                 <div>
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">Total Active Stake</p>
                    <p className="text-2xl font-mono font-bold text-foreground">$1,550.00</p>
                 </div>
                 <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Shield className="w-5 h-5 text-primary" />
                 </div>
              </CardContent>
           </Card>
           
           <Card className="bg-card/50 border-border">
              <CardContent className="p-6 flex items-center justify-between">
                 <div>
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">Potential Payout</p>
                    <p className="text-2xl font-mono font-bold text-primary">$12,500.00</p>
                 </div>
                 <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Trophy className="w-5 h-5 text-primary" />
                 </div>
              </CardContent>
           </Card>

           <Card className="bg-card/50 border-border">
              <CardContent className="p-6 flex items-center justify-between">
                 <div>
                    <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">Highest Rank</p>
                    <p className="text-2xl font-mono font-bold text-foreground">1st</p>
                    <p className="text-[10px] text-muted-foreground font-mono">Office H2H</p>
                 </div>
                 <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Crown className="w-5 h-5 text-primary" />
                 </div>
              </CardContent>
           </Card>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0 overflow-hidden">
           
           {/* Left: League Selector & Details */}
           <div className="w-full lg:w-80 flex flex-col gap-4 shrink-0 overflow-y-auto custom-scrollbar">
              <div className="text-sm font-bold uppercase tracking-wider text-muted-foreground px-1">Your Vaults</div>
              
              {LEAGUES.map((league) => (
                 <div key={league.id} className={cn(
                    "bg-card border p-4 rounded-sm cursor-pointer transition-all hover:border-primary/50 group",
                    league.id === 1 ? "border-primary/50 bg-primary/5" : "border-border"
                 )}>
                    <div className="flex justify-between items-start mb-3">
                       <h3 className="font-bold text-foreground group-hover:text-primary transition-colors">{league.name}</h3>
                       <Badge variant="outline" className="font-mono text-[10px] uppercase border-primary/20 text-primary bg-primary/10">Active</Badge>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-y-2 text-xs font-mono mb-3">
                       <div className="text-muted-foreground">Stake: <span className="text-foreground">{league.stake}</span></div>
                       <div className="text-muted-foreground text-right">Pot: <span className="text-primary font-bold">{league.pot}</span></div>
                       <div className="text-muted-foreground">Rank: <span className="text-foreground">{league.rank}</span></div>
                       <div className="text-muted-foreground text-right">Plyrs: <span className="text-foreground">{league.participants}</span></div>
                    </div>

                    <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                       <div className="bg-primary h-full w-[65%]" />
                    </div>
                    <div className="flex justify-between text-[10px] text-muted-foreground mt-1 font-mono">
                       <span>Season Progress</span>
                       <span>GW 23/38</span>
                    </div>
                 </div>
              ))}

              <div className="bg-card border border-dashed border-border p-4 rounded-sm flex flex-col items-center justify-center text-center gap-2 cursor-pointer hover:bg-secondary/20 hover:border-primary/30 transition-colors">
                 <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center">
                    <ArrowUpRight className="w-4 h-4 text-muted-foreground" />
                 </div>
                 <span className="text-xs font-medium text-muted-foreground">Join New Vault</span>
              </div>
           </div>

           {/* Right: Detailed Leaderboard */}
           <div className="flex-1 bg-card border border-border rounded-sm flex flex-col overflow-hidden">
              <div className="p-4 border-b border-border flex justify-between items-center bg-muted/10">
                 <div className="flex items-center gap-3">
                    <h2 className="font-bold text-lg">Bespoke Invitational</h2>
                    <span className="text-xs font-mono text-muted-foreground bg-secondary px-2 py-1 rounded-sm">25 Entrants</span>
                 </div>
                 <div className="flex items-center gap-4 text-xs font-mono">
                    <span className="text-muted-foreground">Next Payout: <span className="text-foreground font-bold">GW 38</span></span>
                    <span className="text-muted-foreground">Est. 1st Place: <span className="text-primary font-bold">$7,500</span></span>
                 </div>
              </div>

              {/* Leaderboard Table */}
              <div className="flex-1 overflow-auto custom-scrollbar">
                 <table className="w-full text-left border-collapse">
                    <thead className="bg-muted/30 sticky top-0 z-10 text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                       <tr>
                          <th className="p-3 text-center w-12">Rk</th>
                          <th className="p-3">Team & Manager</th>
                          <th className="p-3 text-right">GW Pts</th>
                          <th className="p-3 text-right">Total</th>
                          <th className="p-3 text-right hidden md:table-cell">Team Val</th>
                          <th className="p-3 text-left pl-6 hidden md:table-cell">Captain</th>
                          <th className="p-3 text-left hidden lg:table-cell">Chips Used</th>
                       </tr>
                    </thead>
                    <tbody className="text-xs font-mono">
                       {LEADERBOARD.map((team) => (
                          <tr key={team.rank} className={cn(
                             "border-b border-border/50 hover:bg-white/5 transition-colors cursor-pointer group",
                             team.name === "Arteta Ball" && "bg-primary/5 border-l-2 border-l-primary"
                          )}>
                             <td className="p-3 text-center">
                                <div className="flex flex-col items-center justify-center gap-0.5">
                                   <span className={cn("font-bold text-sm", team.rank === 1 ? "text-primary" : team.rank <= 3 ? "text-foreground" : "text-muted-foreground")}>
                                      {team.rank}
                                   </span>
                                   {team.change === 'up' && <TrendingUp className="w-2 h-2 text-primary" />}
                                   {team.change === 'down' && <TrendingDown className="w-2 h-2 text-destructive" />}
                                   {team.change === 'same' && <Minus className="w-2 h-2 text-muted-foreground" />}
                                </div>
                             </td>
                             <td className="p-3">
                                <div className="flex flex-col">
                                   <span className="font-bold text-sm text-foreground group-hover:text-primary transition-colors font-sans">{team.name}</span>
                                   <span className="text-[10px] text-muted-foreground">{team.manager}</span>
                                </div>
                             </td>
                             <td className="p-3 text-right font-medium">{team.gw}</td>
                             <td className="p-3 text-right font-bold text-foreground">{team.total}</td>
                             <td className="p-3 text-right text-muted-foreground hidden md:table-cell">{team.value}</td>
                             <td className="p-3 pl-6 hidden md:table-cell">
                                <span className="bg-secondary px-1.5 py-0.5 rounded-sm text-[10px] border border-border">
                                   {team.captain} (C)
                                </span>
                             </td>
                             <td className="p-3 text-muted-foreground hidden lg:table-cell">
                                {team.chips === "None" ? "-" : team.chips}
                             </td>
                          </tr>
                       ))}
                    </tbody>
                 </table>
              </div>
              
              {/* Rivalry Widget (Bottom of Leaderboard) */}
              <div className="border-t border-border p-4 bg-muted/10 grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                       <Target className="w-3 h-3" /> Key Rivalries
                    </h3>
                    <div className="space-y-2">
                       {RIVALS.map((rival, i) => (
                          <div key={i} className="flex items-center justify-between bg-background border border-border p-2 rounded-sm">
                             <div className="flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-destructive" />
                                <span className="text-xs font-bold">{rival.name}</span>
                             </div>
                             <div className="flex items-center gap-4 text-[10px] font-mono">
                                <span className="text-muted-foreground">Gap: <span className="text-foreground font-bold">{rival.gap}</span></span>
                                <span className={cn(
                                   "px-1.5 py-0.5 rounded-sm",
                                   rival.status === "Leading" ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"
                                )}>{rival.status}</span>
                             </div>
                          </div>
                       ))}
                    </div>
                 </div>
                 
                 <div className="flex flex-col justify-center">
                    <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Pot Distribution</div>
                    <div className="flex h-8 rounded-sm overflow-hidden w-full font-mono text-[10px] font-bold text-black text-center leading-8">
                       <div className="bg-[#ffd700] w-[50%]">1st (50%)</div>
                       <div className="bg-[#c0c0c0] w-[30%]">2nd (30%)</div>
                       <div className="bg-[#cd7f32] w-[20%]">3rd (20%)</div>
                    </div>
                    <div className="flex justify-between mt-1 text-[10px] font-mono text-muted-foreground">
                       <span>Winner: $6,250</span>
                       <span>Runner-up: $3,750</span>
                       <span>Bronze: $2,500</span>
                    </div>
                 </div>
              </div>

           </div>

        </div>
      </div>
    </TerminalLayout>
  );
}
