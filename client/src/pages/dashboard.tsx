import React from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { 
  ArrowUpRight, 
  ArrowDownRight, 
  Activity, 
  PieChart, 
  History,
  Wallet,
  Download,
  MoreHorizontal
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Area, AreaChart, ResponsiveContainer, YAxis, Tooltip, XAxis, CartesianGrid, Pie, Cell, PieChart as RechartsPieChart } from "recharts";

// --- Mock Data ---

const PORTFOLIO_HISTORY = Array.from({ length: 90 }, (_, i) => {
  const trend = i * 0.5 + Math.sin(i / 10) * 5;
  return {
    date: `Day ${i}`,
    value: 10000 + trend * 100 + (Math.random() - 0.5) * 500
  };
});

const ALLOCATION_DATA = [
  { name: "Active Vaults", value: 45, color: "hsl(var(--primary))" },
  { name: "Open Trades", value: 30, color: "hsl(var(--accent))" },
  { name: "Cash (USDC)", value: 25, color: "hsl(var(--muted-foreground))" },
];

const ACTIVE_POSITIONS = [
  { id: 1, type: "VAULT", name: "Bespoke Invitational", entry: "$500.00", current: "$562.00", pnl: "+$62.00", roi: "+12.4%", status: "Live" },
  { id: 2, type: "TRADE", name: "Haaland Goal (Yes)", entry: "$1,200.00", current: "$1,350.00", pnl: "+$150.00", roi: "+12.5%", status: "Open" },
  { id: 3, type: "TRADE", name: "Saka Assist (No)", entry: "$800.00", current: "$760.00", pnl: "-$40.00", roi: "-5.0%", status: "Open" },
  { id: 4, type: "VAULT", name: "Office H2H", entry: "$50.00", current: "$62.50", pnl: "+$12.50", roi: "+25.0%", status: "Live" },
];

const TRANSACTIONS = [
  { id: 1, type: "Deposit", date: "2026-02-08 14:30", amount: "+$5,000.00", status: "Completed" },
  { id: 2, type: "Vault Entry", date: "2026-02-07 09:15", amount: "-$500.00", status: "Completed" },
  { id: 3, type: "Trade Settlement", date: "2026-02-06 16:45", amount: "+$340.00", status: "Completed" },
  { id: 4, type: "Withdrawal", date: "2026-02-01 10:00", amount: "-$1,000.00", status: "Completed" },
];

// --- Components ---

function StatCard({ label, value, sub }: { label: string, value: string, sub?: React.ReactNode }) {
  return (
    <div className="bg-card/30 border border-border p-4 rounded-sm flex flex-col gap-1">
      <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">{label}</span>
      <span className="text-2xl font-mono font-medium text-foreground tracking-tight">{value}</span>
      {sub && <div className="text-xs text-muted-foreground mt-1">{sub}</div>}
    </div>
  );
}

export default function Portfolio() {
  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden">
        
        {/* Header */}
        <div className="h-14 border-b border-border flex items-center justify-between px-6 bg-background shrink-0">
           <div className="flex items-center gap-3">
              <div className="p-1.5 bg-secondary rounded-sm border border-border">
                 <Wallet className="w-4 h-4 text-foreground" />
              </div>
              <h1 className="text-sm font-semibold text-foreground">Portfolio Overview</h1>
           </div>
           <div className="flex gap-2">
              <Button variant="outline" className="h-8 text-xs font-medium border-border hover:bg-secondary">
                 <Download className="w-3 h-3 mr-2" /> Statements
              </Button>
              <Button className="h-8 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90">
                 Deposit Funds
              </Button>
           </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
           
           {/* Top Stats Grid */}
           <div className="grid grid-cols-4 gap-4 mb-6">
              <StatCard 
                 label="Total Account Value" 
                 value="$14,635.50" 
                 sub={<span className="text-emerald-500 font-mono">+$1,240.50 (9.2%) <span className="text-muted-foreground">30d</span></span>} 
              />
              <StatCard 
                 label="Buying Power" 
                 value="$3,658.00" 
                 sub={<span className="text-muted-foreground">Available to trade</span>} 
              />
              <StatCard 
                 label="Active Capital" 
                 value="$10,977.50" 
                 sub={<span className="text-muted-foreground">Allocated in positions</span>} 
              />
              <StatCard 
                 label="Realized PnL (YTD)" 
                 value="+$4,250.00" 
                 sub={<span className="text-emerald-500 font-mono">Avg ROI: 18.5%</span>} 
              />
           </div>

           {/* Charts Section */}
           <div className="grid grid-cols-3 gap-6 mb-6 h-80">
              
              {/* Equity Curve (2/3 width) */}
              <div className="col-span-2 bg-card/20 border border-border rounded-sm p-4 flex flex-col">
                 <div className="flex justify-between items-center mb-4">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Performance History</h3>
                    <div className="flex gap-2">
                       {["1W", "1M", "3M", "YTD", "ALL"].map((tf, i) => (
                          <button key={tf} className={cn(
                             "px-2 py-0.5 text-[10px] font-medium rounded-sm transition-colors",
                             i === 1 ? "bg-primary/20 text-primary" : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                          )}>{tf}</button>
                       ))}
                    </div>
                 </div>
                 <div className="flex-1 min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                       <AreaChart data={PORTFOLIO_HISTORY}>
                          <defs>
                             <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                             </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.5} />
                          <XAxis dataKey="date" hide />
                          <YAxis 
                             orientation="right" 
                             tick={{fontSize: 10, fill: 'hsl(var(--muted-foreground))'}} 
                             axisLine={false} 
                             tickLine={false}
                             domain={['dataMin', 'dataMax']}
                             tickFormatter={(val) => `$${(val/1000).toFixed(1)}k`}
                          />
                          <Tooltip 
                             contentStyle={{background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', fontSize: '12px'}} 
                             formatter={(value: number) => [`$${value.toFixed(2)}`, 'Value']}
                             labelStyle={{display: 'none'}}
                          />
                          <Area 
                             type="monotone" 
                             dataKey="value" 
                             stroke="hsl(var(--primary))" 
                             strokeWidth={2} 
                             fill="url(#equityGradient)" 
                          />
                       </AreaChart>
                    </ResponsiveContainer>
                 </div>
              </div>

              {/* Asset Allocation (1/3 width) */}
              <div className="bg-card/20 border border-border rounded-sm p-4 flex flex-col">
                 <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-4">Asset Allocation</h3>
                 <div className="flex-1 min-h-0 relative">
                    <ResponsiveContainer width="100%" height="100%">
                       <RechartsPieChart>
                          <Pie
                             data={ALLOCATION_DATA}
                             cx="50%"
                             cy="50%"
                             innerRadius={60}
                             outerRadius={80}
                             paddingAngle={5}
                             dataKey="value"
                             stroke="none"
                          >
                             {ALLOCATION_DATA.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                             ))}
                          </Pie>
                          <Tooltip 
                             contentStyle={{background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', fontSize: '12px'}} 
                          />
                       </RechartsPieChart>
                    </ResponsiveContainer>
                    {/* Center Text */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                       <span className="text-2xl font-mono font-bold text-foreground">75%</span>
                       <span className="text-[10px] text-muted-foreground uppercase">Deployed</span>
                    </div>
                 </div>
                 <div className="space-y-2 mt-4">
                    {ALLOCATION_DATA.map((item) => (
                       <div key={item.name} className="flex justify-between items-center text-xs">
                          <div className="flex items-center gap-2">
                             <div className="w-2 h-2 rounded-full" style={{ background: item.color }} />
                             <span className="text-muted-foreground">{item.name}</span>
                          </div>
                          <span className="font-mono font-medium text-foreground">{item.value}%</span>
                       </div>
                    ))}
                 </div>
              </div>

           </div>

           {/* Active Positions Table */}
           <div className="border border-border rounded-sm overflow-hidden mb-6">
              <div className="h-10 border-b border-border bg-card/20 flex items-center justify-between px-4">
                 <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Active Positions</h3>
                 <Button variant="ghost" size="sm" className="h-6 text-[10px] text-muted-foreground">View All</Button>
              </div>
              <table className="w-full text-left">
                 <thead className="bg-muted/10 text-[10px] uppercase text-muted-foreground font-medium">
                    <tr>
                       <th className="px-4 py-2">Asset</th>
                       <th className="px-4 py-2">Type</th>
                       <th className="px-4 py-2 text-right">Entry</th>
                       <th className="px-4 py-2 text-right">Current Value</th>
                       <th className="px-4 py-2 text-right">PnL</th>
                       <th className="px-4 py-2 text-right">ROI</th>
                       <th className="px-4 py-2 text-right">Status</th>
                    </tr>
                 </thead>
                 <tbody className="text-xs font-mono">
                    {ACTIVE_POSITIONS.map((pos) => (
                       <tr key={pos.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-3 font-semibold text-foreground font-sans">{pos.name}</td>
                          <td className="px-4 py-3">
                             <span className={cn(
                                "text-[9px] px-1.5 py-0.5 rounded-sm border font-sans",
                                pos.type === "VAULT" ? "bg-primary/10 text-primary border-primary/20" : "bg-accent/10 text-accent border-accent/20"
                             )}>{pos.type}</span>
                          </td>
                          <td className="px-4 py-3 text-right text-muted-foreground">{pos.entry}</td>
                          <td className="px-4 py-3 text-right text-foreground font-medium">{pos.current}</td>
                          <td className={cn("px-4 py-3 text-right font-medium", pos.pnl.startsWith('+') ? "text-emerald-500" : "text-rose-500")}>{pos.pnl}</td>
                          <td className={cn("px-4 py-3 text-right font-medium", pos.roi.startsWith('+') ? "text-emerald-500" : "text-rose-500")}>{pos.roi}</td>
                          <td className="px-4 py-3 text-right text-muted-foreground font-sans">{pos.status}</td>
                       </tr>
                    ))}
                 </tbody>
              </table>
           </div>

           {/* Recent Transactions */}
           <div className="border border-border rounded-sm overflow-hidden">
              <div className="h-10 border-b border-border bg-card/20 flex items-center justify-between px-4">
                 <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Recent Transactions</h3>
              </div>
              <table className="w-full text-left">
                 <thead className="bg-muted/10 text-[10px] uppercase text-muted-foreground font-medium">
                    <tr>
                       <th className="px-4 py-2">Type</th>
                       <th className="px-4 py-2">Date</th>
                       <th className="px-4 py-2 text-right">Amount</th>
                       <th className="px-4 py-2 text-right">Status</th>
                    </tr>
                 </thead>
                 <tbody className="text-xs font-mono">
                    {TRANSACTIONS.map((tx) => (
                       <tr key={tx.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-2 font-medium text-foreground font-sans">{tx.type}</td>
                          <td className="px-4 py-2 text-muted-foreground">{tx.date}</td>
                          <td className={cn("px-4 py-2 text-right font-medium", tx.amount.startsWith('+') ? "text-emerald-500" : "text-foreground")}>{tx.amount}</td>
                          <td className="px-4 py-2 text-right text-muted-foreground font-sans">{tx.status}</td>
                       </tr>
                    ))}
                 </tbody>
              </table>
           </div>

        </div>
      </div>
    </TerminalLayout>
  );
}
