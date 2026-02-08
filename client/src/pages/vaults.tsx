import React from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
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
  Activity,
  Briefcase,
  PieChart,
  BarChart2,
  List,
  Grid,
  MoreHorizontal,
  Download,
  Filter
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

// Mock Data
const PORTFOLIO_SUMMARY = [
  { label: "Total AUM", value: "$1,550.00", change: "+5.2%", trend: "up" },
  { label: "Active Leagues", value: "3", change: "0", trend: "same" },
  { label: "Est. Win Share", value: "$3,250.00", change: "+12.1%", trend: "up" },
  { label: "Global Rank", value: "Top 5%", change: "Top 8%", trend: "up" },
];

const VAULTS = [
  { id: 1, name: "Bespoke Invitational", pool: "$12,500", entry: "$500", share: "4.0%", rank: 4, plyrs: 25, win_prob: "12.4%", status: "Active" },
  { id: 2, name: "Office H2H", pool: "$600", entry: "$50", share: "8.3%", rank: 1, plyrs: 12, win_prob: "25.0%", status: "Active" },
  { id: 3, name: "Global Elite Cup", pool: "$250,000", entry: "$1,000", share: "0.4%", rank: 145, plyrs: 250, win_prob: "2.1%", status: "Active" },
];

const PERFORMANCE_MATRIX = [
  { rank: 1, name: "Slot Machine", manager: "Arne Slot", gw: 82, total: 1450, delta: "+45", alpha: "+1.2", value: "£104.5m" },
  { rank: 2, name: "Pep Roulette", manager: "Pep G.", gw: 65, total: 1442, delta: "-12", alpha: "+0.8", value: "£103.2m" },
  { rank: 3, name: "Arteta Ball", manager: "Mikel A.", gw: 78, total: 1435, delta: "+22", alpha: "+0.9", value: "£102.8m" },
  { rank: 4, name: "Ange Ball", manager: "Ange P.", gw: 95, total: 1420, delta: "+55", alpha: "+1.5", value: "£101.5m" },
  { rank: 5, name: "Ten Hag's Eras", manager: "Erik tH", gw: 42, total: 1380, delta: "-35", alpha: "-0.5", value: "£100.2m" },
  { rank: 6, name: "Dyche Ball", manager: "Sean D.", gw: 55, total: 1350, delta: "-5", alpha: "-0.1", value: "£99.8m" },
  { rank: 7, name: "Kloop's Kids", manager: "Jurgen K.", gw: 60, total: 1340, delta: "-15", alpha: "+0.2", value: "£103.5m" },
  { rank: 8, name: "Emery's Good", manager: "Unai E.", gw: 88, total: 1335, delta: "+30", alpha: "+1.1", value: "£102.1m" },
];

export default function Vaults() {
  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden">
        
        {/* Institutional Header */}
        <div className="h-14 border-b border-border flex items-center justify-between px-4 bg-background shrink-0">
           <div className="flex items-center gap-3">
              <div className="p-1.5 bg-primary/10 rounded-sm border border-primary/20">
                 <Trophy className="w-4 h-4 text-primary" />
              </div>
              <div>
                 <h1 className="text-sm font-semibold text-foreground">Mini-League Dashboard</h1>
                 <p className="text-[10px] text-muted-foreground font-mono">Active Competitions & Standings</p>
              </div>
           </div>
           
           <div className="flex items-center gap-2">
              <div className="flex items-center bg-secondary/30 border border-border rounded-sm p-0.5">
                 <button className="p-1.5 hover:bg-secondary rounded-sm text-foreground transition-colors"><List className="w-3.5 h-3.5" /></button>
                 <button className="p-1.5 hover:bg-secondary rounded-sm text-muted-foreground transition-colors"><Grid className="w-3.5 h-3.5" /></button>
              </div>
              <div className="h-6 w-px bg-border mx-1" />
              <Button variant="outline" className="h-7 text-xs font-medium border-border hover:bg-secondary text-muted-foreground">
                 <Download className="w-3 h-3 mr-2" /> Export
              </Button>
              <Button className="h-7 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 border border-primary/50 shadow-sm">
                 + Join League
              </Button>
           </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-4 border-b border-border bg-card/20 divide-x divide-border shrink-0">
           {PORTFOLIO_SUMMARY.map((stat, i) => (
              <div key={i} className="p-4 flex flex-col gap-1">
                 <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{stat.label}</span>
                 <div className="flex items-baseline gap-2">
                    <span className="text-xl font-mono font-semibold text-foreground tracking-tight">{stat.value}</span>
                    <span className={cn(
                       "text-[10px] font-mono",
                       stat.trend === 'up' ? "text-emerald-500" : stat.trend === 'down' ? "text-rose-500" : "text-muted-foreground"
                    )}>{stat.change}</span>
                 </div>
              </div>
           ))}
        </div>

        {/* Main Workspace Split */}
        <div className="flex flex-1 min-h-0">
           
           {/* Left: Vault List (Portfolio View) */}
           <div className="w-80 border-r border-border bg-background flex flex-col shrink-0">
              <div className="p-3 border-b border-border flex justify-between items-center bg-muted/10">
                 <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">My Leagues</span>
                 <Filter className="w-3 h-3 text-muted-foreground cursor-pointer hover:text-foreground" />
              </div>
              <div className="flex-1 overflow-y-auto">
                 {VAULTS.map((vault) => (
                    <div key={vault.id} className={cn(
                       "p-4 border-b border-border hover:bg-muted/20 cursor-pointer transition-colors group relative",
                       vault.id === 1 ? "bg-muted/10" : ""
                    )}>
                       {vault.id === 1 && <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary" />}
                       <div className="flex justify-between items-start mb-2">
                          <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{vault.name}</h3>
                          <Badge variant="outline" className="text-[9px] h-4 px-1 rounded-[2px] border-emerald-500/20 text-emerald-500 bg-emerald-500/5 font-mono">LIVE</Badge>
                       </div>
                       
                       <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                          <div className="flex flex-col">
                             <span className="text-[9px] text-muted-foreground uppercase">Prize Pool</span>
                             <span className="text-xs font-mono font-medium text-foreground">{vault.pool}</span>
                          </div>
                          <div className="flex flex-col text-right">
                             <span className="text-[9px] text-muted-foreground uppercase">Entry</span>
                             <span className="text-xs font-mono font-medium text-foreground">{vault.entry}</span>
                          </div>
                          <div className="flex flex-col">
                             <span className="text-[9px] text-muted-foreground uppercase">Rank</span>
                             <span className="text-xs font-mono font-medium text-foreground">#{vault.rank}<span className="text-muted-foreground text-[9px]">/{vault.plyrs}</span></span>
                          </div>
                          <div className="flex flex-col text-right">
                             <span className="text-[9px] text-muted-foreground uppercase">Win Prob</span>
                             <span className={cn("text-xs font-mono font-medium", vault.win_prob.startsWith('+') || parseFloat(vault.win_prob) > 10 ? "text-emerald-500" : "text-muted-foreground")}>{vault.win_prob}</span>
                          </div>
                       </div>
                    </div>
                 ))}
              </div>
           </div>

           {/* Right: Detailed Analysis */}
           <div className="flex-1 flex flex-col bg-card/10 min-w-0">
              {/* Toolbar */}
              <div className="h-10 border-b border-border flex items-center justify-between px-4 bg-background">
                 <div className="flex items-center gap-4">
                    <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                       Bespoke Invitational 
                       <span className="text-[10px] font-normal text-muted-foreground font-mono px-1.5 py-0.5 bg-secondary rounded-sm">ID: 8829-X</span>
                    </h2>
                    <div className="h-4 w-px bg-border" />
                    <div className="flex gap-4 text-xs">
                       <span className="text-muted-foreground">Manager: <span className="text-foreground">Multiple</span></span>
                       <span className="text-muted-foreground">Inception: <span className="text-foreground">Aug 2025</span></span>
                    </div>
                 </div>
                 <div className="flex items-center gap-1">
                     <button className="px-2 py-1 text-[10px] font-medium bg-primary/10 text-primary border border-primary/20 rounded-sm">Overview</button>
                     <button className="px-2 py-1 text-[10px] font-medium text-muted-foreground hover:text-foreground hover:bg-secondary rounded-sm transition-colors">Holdings</button>
                     <button className="px-2 py-1 text-[10px] font-medium text-muted-foreground hover:text-foreground hover:bg-secondary rounded-sm transition-colors">Analytics</button>
                 </div>
              </div>

              {/* Data Table */}
              <div className="flex-1 overflow-auto">
                 <table className="w-full text-left border-collapse">
                    <thead className="bg-muted/10 sticky top-0 z-10 text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                       <tr>
                          <th className="h-9 px-4 border-b border-border font-medium">Rank</th>
                          <th className="h-9 px-4 border-b border-border font-medium">Portfolio / Manager</th>
                          <th className="h-9 px-4 border-b border-border text-right font-medium">GW Pts</th>
                          <th className="h-9 px-4 border-b border-border text-right font-medium">Total Pts</th>
                          <th className="h-9 px-4 border-b border-border text-right font-medium">Delta</th>
                          <th className="h-9 px-4 border-b border-border text-right font-medium">Alpha</th>
                          <th className="h-9 px-4 border-b border-border text-right font-medium">Valuation</th>
                       </tr>
                    </thead>
                    <tbody className="text-xs font-mono">
                       {PERFORMANCE_MATRIX.map((row, i) => (
                          <tr key={row.rank} className={cn(
                             "border-b border-border/50 hover:bg-muted/30 transition-colors group",
                             i === 2 ? "bg-primary/5 border-l-2 border-l-primary" : ""
                          )}>
                             <td className="px-4 py-2 text-center w-12 text-muted-foreground group-hover:text-foreground">{row.rank}</td>
                             <td className="px-4 py-2">
                                <div className="flex flex-col">
                                   <span className="font-semibold text-foreground font-sans">{row.name}</span>
                                   <span className="text-[10px] text-muted-foreground">{row.manager}</span>
                                </div>
                             </td>
                             <td className="px-4 py-2 text-right">{row.gw}</td>
                             <td className="px-4 py-2 text-right font-bold text-foreground">{row.total}</td>
                             <td className={cn("px-4 py-2 text-right", row.delta.startsWith('+') ? "text-emerald-500" : "text-rose-500")}>{row.delta}</td>
                             <td className={cn("px-4 py-2 text-right", row.alpha.startsWith('+') ? "text-emerald-500" : "text-rose-500")}>{row.alpha}</td>
                             <td className="px-4 py-2 text-right text-muted-foreground">{row.value}</td>
                          </tr>
                       ))}
                    </tbody>
                 </table>
              </div>

              {/* Bottom Analytics Strip */}
              <div className="h-32 border-t border-border bg-background p-4 grid grid-cols-3 gap-6">
                 <div className="border border-border rounded-sm p-3 bg-card/20 relative overflow-hidden">
                    <h4 className="text-[10px] uppercase text-muted-foreground font-bold mb-2">Alpha Generation</h4>
                    <div className="flex items-end gap-1 h-12">
                       {[40, 65, 30, 80, 55, 90, 45, 60, 75, 50].map((h, i) => (
                          <div key={i} className="flex-1 bg-primary/20 hover:bg-primary/50 transition-colors rounded-t-[1px]" style={{ height: `${h}%` }} />
                       ))}
                    </div>
                 </div>
                 <div className="border border-border rounded-sm p-3 bg-card/20">
                    <h4 className="text-[10px] uppercase text-muted-foreground font-bold mb-2">Top Allocation</h4>
                    <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2">
                           <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-400 font-bold text-xs">H</div>
                           <div>
                              <div className="text-xs font-bold text-foreground">Haaland</div>
                              <div className="text-[10px] text-muted-foreground">FWD • MCI</div>
                           </div>
                        </div>
                        <div className="text-right">
                           <div className="text-xs font-mono font-bold text-foreground">82%</div>
                           <div className="text-[10px] text-muted-foreground">Ownership</div>
                        </div>
                    </div>
                 </div>
                 <div className="border border-border rounded-sm p-3 bg-card/20">
                    <h4 className="text-[10px] uppercase text-muted-foreground font-bold mb-2">Risk Metrics</h4>
                    <div className="space-y-1.5 mt-1">
                       <div className="flex justify-between text-[10px] font-mono">
                          <span className="text-muted-foreground">Sharpe Ratio</span>
                          <span className="text-foreground">1.84</span>
                       </div>
                       <div className="flex justify-between text-[10px] font-mono">
                          <span className="text-muted-foreground">Beta</span>
                          <span className="text-foreground">0.92</span>
                       </div>
                       <div className="flex justify-between text-[10px] font-mono">
                          <span className="text-muted-foreground">Volatility</span>
                          <span className="text-emerald-500">Low</span>
                       </div>
                    </div>
                 </div>
              </div>

           </div>
        </div>
      </div>
    </TerminalLayout>
  );
}
