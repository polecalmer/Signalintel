import React, { useState } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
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
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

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

const TEAM_COLORS: Record<string, string> = {
  "Slot Machine": "#10b981",
  "Pep Roulette": "#3b82f6",
  "Arteta Ball": "#f59e0b",
  "Ange Ball": "#8b5cf6",
  "Ten Hag's Eras": "#f43f5e",
  "Dyche Ball": "#6b7280",
  "Kloop's Kids": "#06b6d4",
  "Emery's Good": "#ec4899",
};

function generateWinProbData() {
  const currentGW = 24;
  const teams = PERFORMANCE_MATRIX;
  const avgPPG = teams.map(t => t.total / currentGW);
  const runningTotals = teams.map(() => 0);
  const gwData: Record<string, any>[] = [];

  for (let gw = 1; gw <= currentGW; gw++) {
    teams.forEach((team, idx) => {
      const base = avgPPG[idx];
      const variance = (Math.sin(gw * (idx + 1) * 0.7) * 0.3 + Math.cos(gw * 0.5 + idx) * 0.2) * base;
      runningTotals[idx] += base + variance;
    });

    const maxRunning = Math.max(...runningTotals);
    const minRunning = Math.min(...runningTotals);
    const range = maxRunning - minRunning || 1;
    const remainingGWs = 38 - gw;

    const rawProbs = teams.map((_, idx) => {
      const pointsAboveMin = runningTotals[idx] - minRunning;
      const normalized = pointsAboveMin / range;
      const momentum = runningTotals[idx] / gw;
      const momentumFactor = momentum / (Math.max(...runningTotals.map((r) => r / gw)) || 1);
      const decayFactor = Math.max(0.2, 1 - (remainingGWs / 38) * 0.6);
      return Math.pow(normalized * 0.6 + momentumFactor * 0.4, 1 + decayFactor);
    });

    const totalProb = rawProbs.reduce((a, b) => a + b, 0) || 1;
    const entry: Record<string, any> = { gw: `GW${gw}` };
    teams.forEach((team, idx) => {
      entry[team.name] = parseFloat(((rawProbs[idx] / totalProb) * 100).toFixed(1));
    });
    gwData.push(entry);
  }
  return gwData;
}

const WIN_PROB_DATA = generateWinProbData();

export default function Vaults() {
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [detailTab, setDetailTab] = useState('Overview');
  const [selectedVault, setSelectedVault] = useState(1);
  const { toast } = useToast();

  const selectedVaultData = VAULTS.find(v => v.id === selectedVault) || VAULTS[0];

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden transition-colors duration-300">
        
        {/* Institutional Header */}
        <div className="h-12 border-b border-border flex items-center justify-between px-4 bg-background shrink-0">
           <div className="flex items-center gap-3">
              <div className="p-1.5 bg-secondary border border-border">
                 <Trophy className="w-4 h-4 text-foreground" />
              </div>
              <div>
                 <h1 className="text-sm font-semibold text-foreground font-serif uppercase tracking-wider">Mini-League Dashboard</h1>
                 <p className="text-[10px] text-muted-foreground font-mono uppercase">Active Competitions & Standings</p>
              </div>
           </div>
           
           <div className="flex items-center gap-2">
              <div className="flex items-center bg-background border border-border p-0.5">
                 <button data-testid="button-view-list" onClick={() => setViewMode('list')} className={cn("p-1.5 rounded-none transition-colors", viewMode === 'list' ? "bg-secondary text-foreground" : "hover:bg-secondary text-muted-foreground")}><List className="w-3.5 h-3.5" /></button>
                 <button data-testid="button-view-grid" onClick={() => setViewMode('grid')} className={cn("p-1.5 rounded-none transition-colors", viewMode === 'grid' ? "bg-secondary text-foreground" : "hover:bg-secondary text-muted-foreground")}><Grid className="w-3.5 h-3.5" /></button>
              </div>
              <div className="h-6 w-px bg-border mx-1" />
              <Button variant="outline" className="h-7 text-xs font-medium border-border hover:bg-secondary text-muted-foreground font-mono uppercase rounded-none" onClick={() => {
                    const headers = ["Rank","Portfolio","Manager","GW Pts","Total Pts","Delta","Alpha","Valuation"];
                    const rows = PERFORMANCE_MATRIX.map(r => [r.rank, r.name, r.manager, r.gw, r.total, r.delta, r.alpha, r.value].join(","));
                    const csv = [headers.join(","), ...rows].join("\n");
                    const blob = new Blob([csv], { type: "text/csv" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `league-standings-${selectedVaultData.name.replace(/\s+/g, "-").toLowerCase()}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                    toast({ title: "Export Complete", description: `Downloaded standings for ${selectedVaultData.name} as CSV.` });
                 }}>
                 <Download className="w-3 h-3 mr-2" /> Export
              </Button>
              <Button className="h-7 text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 border border-transparent shadow-sm font-mono uppercase rounded-none" onClick={() => toast({ title: "Join League", description: "Browse available leagues, view entry requirements, and join competitions to compete for prize pools." })}>
                 + Join League
              </Button>
           </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-4 border-b border-border bg-secondary/10 divide-x divide-border shrink-0">
           {PORTFOLIO_SUMMARY.map((stat, i) => (
              <div key={i} className="p-4 flex flex-col gap-1">
                 <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium font-mono">{stat.label}</span>
                 <div className="flex items-baseline gap-2">
                    <span className="text-xl font-serif font-medium text-foreground tracking-tight">{stat.value}</span>
                    <span className={cn(
                       "text-[10px] font-mono",
                       stat.trend === 'up' ? "text-emerald-600" : stat.trend === 'down' ? "text-rose-600" : "text-muted-foreground"
                    )}>{stat.change}</span>
                 </div>
              </div>
           ))}
        </div>

        {/* Main Workspace Split */}
        <div className="flex flex-1 min-h-0">
           
           {/* Left: Vault List (Portfolio View) */}
           <div className="w-80 border-r border-border bg-background flex flex-col shrink-0">
              <div className="p-3 border-b border-border flex justify-between items-center bg-secondary/10">
                 <span className="text-xs font-bold text-muted-foreground uppercase tracking-wide font-mono">My Leagues</span>
                 <Filter className="w-3 h-3 text-muted-foreground cursor-pointer hover:text-foreground" onClick={() => toast({ title: "League Filters", description: "Filter leagues by entry fee, pool size, number of participants, and competition type." })} />
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar">
                 {VAULTS.map((vault) => (
                    <div key={vault.id} onClick={() => setSelectedVault(vault.id)} className={cn(
                       "p-4 border-b border-border hover:bg-secondary/10 cursor-pointer transition-colors group relative",
                       selectedVault === vault.id ? "bg-secondary/5" : ""
                    )}>
                       {selectedVault === vault.id && <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-foreground" />}
                       <div className="flex justify-between items-start mb-2">
                          <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors font-serif">{vault.name}</h3>
                          <Badge variant="outline" className="text-[9px] h-4 px-1 rounded-none border-emerald-500/20 text-emerald-600 bg-emerald-500/5 font-mono">LIVE</Badge>
                       </div>
                       
                       <div className="grid grid-cols-2 gap-y-2 gap-x-4">
                          <div className="flex flex-col">
                             <span className="text-[9px] text-muted-foreground uppercase font-mono">Prize Pool</span>
                             <span className="text-xs font-mono font-medium text-foreground">{vault.pool}</span>
                          </div>
                          <div className="flex flex-col text-right">
                             <span className="text-[9px] text-muted-foreground uppercase font-mono">Entry</span>
                             <span className="text-xs font-mono font-medium text-foreground">{vault.entry}</span>
                          </div>
                          <div className="flex flex-col">
                             <span className="text-[9px] text-muted-foreground uppercase font-mono">Rank</span>
                             <span className="text-xs font-mono font-medium text-foreground">#{vault.rank}<span className="text-muted-foreground text-[9px]">/{vault.plyrs}</span></span>
                          </div>
                          <div className="flex flex-col text-right">
                             <span className="text-[9px] text-muted-foreground uppercase font-mono">Win Prob</span>
                             <span className={cn("text-xs font-mono font-medium", vault.win_prob.startsWith('+') || parseFloat(vault.win_prob) > 10 ? "text-emerald-600" : "text-muted-foreground")}>{vault.win_prob}</span>
                          </div>
                       </div>
                    </div>
                 ))}
              </div>
           </div>

           {/* Right: Detailed Analysis */}
           <div className="flex-1 flex flex-col bg-background min-w-0">
              {/* Toolbar */}
              <div className="h-10 border-b border-border flex items-center justify-between px-4 bg-background">
                 <div className="flex items-center gap-4">
                    <h2 className="text-sm font-bold text-foreground flex items-center gap-2 font-serif uppercase tracking-wider">
                       {selectedVaultData.name}
                       <span className="text-[10px] font-normal text-muted-foreground font-mono px-1.5 py-0.5 bg-secondary border border-border">ID: {selectedVaultData.id}29-X</span>
                    </h2>
                    <div className="h-4 w-px bg-border" />
                    <div className="flex gap-4 text-xs font-mono">
                       <span className="text-muted-foreground">Manager: <span className="text-foreground">Multiple</span></span>
                       <span className="text-muted-foreground">Inception: <span className="text-foreground">Aug 2025</span></span>
                    </div>
                 </div>
                 <div className="flex items-center gap-1">
                     {["Overview", "Holdings", "Analytics"].map(tab => (
                        <button 
                           key={tab}
                           data-testid={`button-detail-${tab.toLowerCase()}`}
                           onClick={() => setDetailTab(tab)}
                           className={cn(
                              "px-2 py-1 text-[10px] font-medium rounded-none font-mono uppercase transition-colors",
                              detailTab === tab ? "bg-foreground text-background border border-foreground" : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                           )}
                        >{tab}</button>
                     ))}
                 </div>
              </div>

              {/* Data Table */}
              <div className="flex-1 overflow-auto custom-scrollbar">
                 {detailTab === "Holdings" && (
                    <div className="p-6 space-y-4">
                       <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono mb-4">Portfolio Holdings — {selectedVaultData.name}</div>
                       <div className="grid grid-cols-2 gap-4">
                          {[
                             { player: "Haaland", team: "MCI", pos: "FWD", price: "£14.2m", pts: 142, ownership: "82%" },
                             { player: "Salah", team: "LIV", pos: "MID", price: "£13.5m", pts: 138, ownership: "75%" },
                             { player: "Saka", team: "ARS", pos: "MID", price: "£10.8m", pts: 115, ownership: "62%" },
                             { player: "Alexander-Arnold", team: "LIV", pos: "DEF", price: "£7.5m", pts: 98, ownership: "55%" },
                          ].map((h, i) => (
                             <div key={i} className="bg-background border border-border p-3 flex justify-between items-center hover:bg-secondary/10 transition-colors">
                                <div>
                                   <div className="text-xs font-semibold text-foreground font-serif">{h.player}</div>
                                   <div className="text-[10px] text-muted-foreground font-mono uppercase">{h.team} • {h.pos} • {h.price}</div>
                                </div>
                                <div className="text-right">
                                   <div className="text-xs font-mono font-bold text-foreground">{h.pts} pts</div>
                                   <div className="text-[10px] text-muted-foreground font-mono">{h.ownership} own</div>
                                </div>
                             </div>
                          ))}
                       </div>
                    </div>
                 )}
                 {detailTab === "Analytics" && (
                    <div className="p-6 space-y-4">
                       <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground font-mono mb-4">Performance Analytics — {selectedVaultData.name}</div>
                       <div className="grid grid-cols-3 gap-4">
                          <div className="bg-background border border-border p-4">
                             <div className="text-[10px] text-muted-foreground uppercase font-mono mb-1">Avg GW Points</div>
                             <div className="text-xl font-serif font-medium text-foreground">68.4</div>
                             <div className="text-[10px] text-emerald-600 font-mono">+5.2 vs league avg</div>
                          </div>
                          <div className="bg-background border border-border p-4">
                             <div className="text-[10px] text-muted-foreground uppercase font-mono mb-1">Captain Hit Rate</div>
                             <div className="text-xl font-serif font-medium text-foreground">72%</div>
                             <div className="text-[10px] text-muted-foreground font-mono">18/25 gameweeks</div>
                          </div>
                          <div className="bg-background border border-border p-4">
                             <div className="text-[10px] text-muted-foreground uppercase font-mono mb-1">Transfer ROI</div>
                             <div className="text-xl font-serif font-medium text-foreground">+124</div>
                             <div className="text-[10px] text-emerald-600 font-mono">net pts from transfers</div>
                          </div>
                       </div>
                       <div className="bg-background border border-border p-4">
                          <div className="text-[10px] text-muted-foreground uppercase font-mono mb-3">Points Trend (Last 10 GWs)</div>
                          <div className="flex items-end gap-1 h-20">
                             {[55, 72, 48, 88, 65, 92, 58, 75, 82, 95].map((h, i) => (
                                <div key={i} className="flex-1 bg-foreground/20 hover:bg-foreground/40 transition-colors rounded-t-sm" style={{ height: `${h}%` }} />
                             ))}
                          </div>
                          <div className="flex justify-between text-[9px] text-muted-foreground font-mono mt-1">
                             <span>GW16</span>
                             <span>GW25</span>
                          </div>
                       </div>
                    </div>
                 )}
                 {detailTab === "Overview" && <table className="w-full text-left border-collapse">
                    <thead className="bg-secondary/10 sticky top-0 z-10 text-[10px] text-muted-foreground font-medium uppercase tracking-wider font-mono">
                       <tr>
                          <th className="h-9 px-4 border-b border-border font-medium border-r border-border">Rank</th>
                          <th className="h-9 px-4 border-b border-border font-medium border-r border-border">Portfolio / Manager</th>
                          <th className="h-9 px-4 border-b border-border text-right font-medium border-r border-border">GW Pts</th>
                          <th className="h-9 px-4 border-b border-border text-right font-medium border-r border-border">Total Pts</th>
                          <th className="h-9 px-4 border-b border-border text-right font-medium border-r border-border">Delta</th>
                          <th className="h-9 px-4 border-b border-border text-right font-medium border-r border-border">Alpha</th>
                          <th className="h-9 px-4 border-b border-border text-right font-medium">Valuation</th>
                       </tr>
                    </thead>
                    <tbody className="text-xs font-mono">
                       {PERFORMANCE_MATRIX.map((row, i) => (
                          <tr key={row.rank} className={cn(
                             "border-b border-border hover:bg-secondary/5 transition-colors group",
                             i === 2 ? "bg-secondary/10 border-l-2 border-l-foreground" : ""
                          )}>
                             <td className="px-4 py-2 text-center w-12 text-muted-foreground group-hover:text-foreground border-r border-border">{row.rank}</td>
                             <td className="px-4 py-2 border-r border-border">
                                <div className="flex flex-col">
                                   <span className="font-semibold text-foreground font-serif">{row.name}</span>
                                   <span className="text-[10px] text-muted-foreground font-mono uppercase">{row.manager}</span>
                                </div>
                             </td>
                             <td className="px-4 py-2 text-right border-r border-border">{row.gw}</td>
                             <td className="px-4 py-2 text-right font-bold text-foreground border-r border-border">{row.total}</td>
                             <td className={cn("px-4 py-2 text-right border-r border-border", row.delta.startsWith('+') ? "text-emerald-600" : "text-rose-600")}>{row.delta}</td>
                             <td className={cn("px-4 py-2 text-right border-r border-border", row.alpha.startsWith('+') ? "text-emerald-600" : "text-rose-600")}>{row.alpha}</td>
                             <td className="px-4 py-2 text-right text-muted-foreground">{row.value}</td>
                          </tr>
                       ))}
                    </tbody>
                 </table>}
              </div>

              {/* Win Probability Chart */}
              <div className="h-52 border-t border-border bg-background flex flex-col">
                 <div className="px-4 py-2 border-b border-border flex items-center justify-between bg-secondary/10 shrink-0">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider font-bold">Implied Win Probability by Gameweek</span>
                    <div className="flex items-center gap-3 flex-wrap">
                       {PERFORMANCE_MATRIX.slice(0, 5).map((team) => (
                          <div key={team.name} className="flex items-center gap-1">
                             <div className="w-2 h-2" style={{ backgroundColor: TEAM_COLORS[team.name] || "#888" }} />
                             <span className="text-[9px] font-mono text-muted-foreground">{team.name}</span>
                          </div>
                       ))}
                       <span className="text-[9px] font-mono text-muted-foreground">+{PERFORMANCE_MATRIX.length - 5} more</span>
                    </div>
                 </div>
                 <div className="flex-1 p-2 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                       <LineChart data={WIN_PROB_DATA}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.4} />
                          <XAxis
                             dataKey="gw"
                             tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))', fontFamily: 'var(--font-mono)' }}
                             axisLine={{ stroke: 'hsl(var(--border))' }}
                             tickLine={false}
                             interval={3}
                             height={20}
                          />
                          <YAxis
                             domain={[0, 35]}
                             tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))', fontFamily: 'var(--font-mono)' }}
                             axisLine={false}
                             tickLine={false}
                             width={30}
                             tickFormatter={(value) => `${value}%`}
                          />
                          <Tooltip
                             contentStyle={{
                                background: 'hsl(var(--background))',
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '0px',
                                fontSize: '10px',
                                fontFamily: 'var(--font-mono)',
                                padding: '8px'
                             }}
                             labelStyle={{ fontWeight: 'bold', marginBottom: '4px' }}
                             formatter={(value: number, name: string) => [`${value}%`, name]}
                          />
                          {PERFORMANCE_MATRIX.map((team) => (
                             <Line
                                key={team.name}
                                type="monotone"
                                dataKey={team.name}
                                stroke={TEAM_COLORS[team.name] || "#888"}
                                strokeWidth={1.5}
                                dot={false}
                                name={team.name}
                             />
                          ))}
                       </LineChart>
                    </ResponsiveContainer>
                 </div>
              </div>

           </div>
        </div>
      </div>
    </TerminalLayout>
  );
}
