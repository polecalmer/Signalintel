import React from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  Activity, 
  Filter, 
  MoreHorizontal,
  Maximize2,
  RefreshCcw
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Area, AreaChart, ResponsiveContainer, YAxis, Tooltip } from "recharts";

// --- Mock Data ---

const MARKET_DATA = [
  { id: 1, event: "MCI vs BRE", player: "Haaland", market: "Anytime Goal", type: "Over", line: 0.5, odds: 1.85, implied: "54.0%", model: "62.1%", delta: "+8.1%", vol: "$450k" },
  { id: 2, event: "LIV vs MUN", player: "Salah", market: "Shots on Target", type: "Over", line: 1.5, odds: 2.10, implied: "47.6%", model: "55.2%", delta: "+7.6%", vol: "$320k" },
  { id: 3, event: "ARS vs CHE", player: "Saka", market: "Assist", type: "Yes", line: 0.5, odds: 3.50, implied: "28.5%", model: "34.1%", delta: "+5.6%", vol: "$890k" },
  { id: 4, event: "NEW vs IPS", player: "Isak", market: "Anytime Goal", type: "Over", line: 0.5, odds: 2.00, implied: "50.0%", model: "54.5%", delta: "+4.5%", vol: "$120k" },
  { id: 5, event: "TOT vs WHU", player: "Son", market: "Passes", type: "Over", line: 32.5, odds: 1.90, implied: "52.6%", model: "56.2%", delta: "+3.6%", vol: "$210k" },
  { id: 6, event: "AVL vs EVE", player: "Watkins", market: "Anytime Goal", type: "Over", line: 0.5, odds: 2.40, implied: "41.6%", model: "44.8%", delta: "+3.2%", vol: "$150k" },
  { id: 7, event: "BHA vs LEI", player: "Mitoma", market: "Dribbles", type: "Over", line: 2.5, odds: 1.75, implied: "57.1%", model: "59.2%", delta: "+2.1%", vol: "$80k" },
  { id: 8, event: "WOL vs FUL", player: "Cunha", market: "Shots", type: "Over", line: 2.5, odds: 1.95, implied: "51.2%", model: "52.8%", delta: "+1.6%", vol: "$95k" },
];

const CHART_DATA = Array.from({ length: 50 }, (_, i) => ({
  time: i,
  value: 50 + Math.random() * 20 + Math.sin(i / 5) * 10
}));

// --- Components ---

function MetricBox({ label, value, sub, trend }: { label: string, value: string, sub?: string, trend?: "up" | "down" }) {
  return (
    <div className="flex flex-col border-r border-border px-6 py-3 min-w-[140px]">
      <span className="text-[10px] font-mono uppercase text-muted-foreground tracking-wider mb-1">{label}</span>
      <div className="flex items-baseline gap-2">
        <span className="text-xl font-mono font-medium text-foreground tracking-tighter">{value}</span>
        {trend && (
           <span className={cn("text-[10px] font-mono", trend === "up" ? "text-primary" : "text-destructive")}>
             {trend === "up" ? "▲" : "▼"}
           </span>
        )}
      </div>
      {sub && <span className="text-[10px] text-muted-foreground/70 font-mono">{sub}</span>}
    </div>
  );
}

function MarketRow({ data }: { data: typeof MARKET_DATA[0] }) {
  return (
    <div className="grid grid-cols-12 gap-1 px-4 py-2 border-b border-border hover:bg-secondary/50 transition-colors cursor-pointer group items-center">
       {/* Event & Player */}
       <div className="col-span-3 flex flex-col">
          <span className="font-bold text-xs text-foreground group-hover:text-primary transition-colors">{data.player}</span>
          <span className="text-[10px] text-muted-foreground font-mono">{data.event}</span>
       </div>
       
       {/* Market Type */}
       <div className="col-span-2 flex flex-col justify-center">
          <span className="text-xs text-foreground font-medium">{data.market}</span>
          <span className="text-[10px] text-muted-foreground font-mono">{data.type} {data.line}</span>
       </div>

       {/* Odds */}
       <div className="col-span-1 flex items-center justify-end font-mono text-sm text-foreground">
          {data.odds.toFixed(2)}
       </div>

       {/* Implied Prob */}
       <div className="col-span-1 flex items-center justify-end font-mono text-xs text-muted-foreground">
          {data.implied}
       </div>

       {/* Model Prob */}
       <div className="col-span-1 flex items-center justify-end font-mono text-xs text-primary font-bold">
          {data.model}
       </div>

       {/* Delta (The Edge) */}
       <div className="col-span-2 flex items-center justify-end pr-4">
          <div className="bg-primary/10 border border-primary/20 text-primary px-2 py-0.5 rounded-sm font-mono text-xs font-bold">
             {data.delta}
          </div>
       </div>

       {/* Volume */}
       <div className="col-span-1 flex items-center justify-end font-mono text-xs text-muted-foreground">
          {data.vol}
       </div>

       {/* Actions */}
       <div className="col-span-1 flex items-center justify-end opacity-0 group-hover:opacity-100 transition-opacity">
          <Button size="sm" variant="outline" className="h-6 w-6 p-0 border-primary/50 text-primary hover:bg-primary hover:text-primary-foreground">
             <ArrowUpRight className="w-3 h-3" />
          </Button>
       </div>
    </div>
  );
}

export default function Dashboard() {
  return (
    <TerminalLayout>
      <div className="flex flex-col h-full">
        
        {/* Ticker / Top Stats */}
        <div className="h-16 border-b border-border bg-card flex overflow-x-auto overflow-y-hidden scrollbar-hide">
           <MetricBox label="Vault NAV" value="$245,030" sub="GW 23" trend="up" />
           <MetricBox label="Active PnL" value="+$3,290" sub="1.4% 24h" trend="up" />
           <MetricBox label="Exp. Value" value="$12,450" sub="Based on open edges" />
           <MetricBox label="Open Positions" value="14" sub="Exposure: $4.5k" />
           <div className="flex-1 flex items-center justify-end px-6 gap-2">
              <Button variant="outline" size="sm" className="h-7 text-xs font-mono border-dashed border-border text-muted-foreground hover:text-foreground">
                 <RefreshCcw className="w-3 h-3 mr-2" />
                 Last updated: 14s ago
              </Button>
           </div>
        </div>

        {/* Main Workspace Split */}
        <div className="flex-1 flex overflow-hidden">
           
           {/* Left Panel: Market Scanner (65%) */}
           <div className="flex-[2] border-r border-border flex flex-col bg-background">
              {/* Toolbar */}
              <div className="h-10 border-b border-border flex items-center justify-between px-4 bg-card/50">
                 <div className="flex items-center gap-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                       <Activity className="w-3 h-3" /> Scanner
                    </span>
                    <div className="h-4 w-px bg-border" />
                    <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                       <span className="bg-primary/20 text-primary px-1.5 rounded-sm">GW23</span>
                       <span className="text-muted-foreground hover:text-foreground cursor-pointer">EPL</span>
                       <span className="text-muted-foreground hover:text-foreground cursor-pointer">La Liga</span>
                    </div>
                 </div>
                 <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                       <Filter className="w-3 h-3 text-muted-foreground" />
                    </Button>
                    <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                       <Maximize2 className="w-3 h-3 text-muted-foreground" />
                    </Button>
                 </div>
              </div>

              {/* Table Header */}
              <div className="grid grid-cols-12 gap-1 px-4 py-2 border-b border-border bg-card/20 text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
                 <div className="col-span-3">Asset</div>
                 <div className="col-span-2">Market</div>
                 <div className="col-span-1 text-right">Odds</div>
                 <div className="col-span-1 text-right">Mkt %</div>
                 <div className="col-span-1 text-right text-primary">Model %</div>
                 <div className="col-span-2 text-right pr-4">Edge</div>
                 <div className="col-span-1 text-right">Vol</div>
                 <div className="col-span-1"></div>
              </div>

              {/* Table Body */}
              <div className="flex-1 overflow-y-auto custom-scrollbar">
                 {MARKET_DATA.map((row) => (
                    <MarketRow key={row.id} data={row} />
                 ))}
                 {/* Duplicate rows to fill screen for feel */}
                 {MARKET_DATA.map((row) => (
                    <MarketRow key={`dup-${row.id}`} data={{...row, id: row.id + 100}} />
                 ))}
              </div>
           </div>

           {/* Right Panel: Execution & Chart (35%) */}
           <div className="flex-1 flex flex-col bg-card/30">
              
              {/* Selected Market Header */}
              <div className="h-14 border-b border-border p-4 flex justify-between items-center bg-card">
                 <div>
                    <h2 className="text-sm font-bold text-foreground">Haaland - Anytime Goal</h2>
                    <span className="text-[10px] font-mono text-muted-foreground">MCI vs BRE • Kickoff 15:00</span>
                 </div>
                 <div className="text-right">
                    <span className="text-lg font-mono font-medium text-primary">1.85</span>
                 </div>
              </div>

              {/* Chart Area */}
              <div className="h-48 border-b border-border bg-background p-4 relative">
                 <div className="absolute top-2 left-4 z-10">
                    <span className="text-[10px] font-mono text-muted-foreground uppercase">Price History (24H)</span>
                 </div>
                 <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={CHART_DATA}>
                       <defs>
                          <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                             <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2}/>
                             <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                          </linearGradient>
                       </defs>
                       <Tooltip cursor={{stroke: 'hsl(var(--muted-foreground))', strokeWidth: 1}} contentStyle={{background: '#111', border: '1px solid #333', fontSize: '12px'}} />
                       <Area 
                          type="monotone" 
                          dataKey="value" 
                          stroke="hsl(var(--primary))" 
                          strokeWidth={1.5}
                          fill="url(#chartGradient)" 
                       />
                       <YAxis hide domain={['dataMin', 'dataMax']} />
                    </AreaChart>
                 </ResponsiveContainer>
              </div>

              {/* Execution Ticket */}
              <div className="p-4 flex-1 flex flex-col gap-4">
                 <div className="grid grid-cols-2 gap-2">
                    <Button variant="outline" className="border-border hover:bg-secondary text-xs h-8">
                       Limit
                    </Button>
                    <Button variant="default" className="bg-primary/20 text-primary hover:bg-primary/30 border border-primary/20 text-xs h-8">
                       Market
                    </Button>
                 </div>

                 <div className="space-y-3 pt-2">
                    <div className="space-y-1">
                       <label className="text-[10px] font-mono uppercase text-muted-foreground">Stake (USDC)</label>
                       <div className="flex">
                          <input className="flex-1 bg-background border border-border rounded-l-sm px-3 py-1.5 text-sm font-mono focus:border-primary outline-none" placeholder="0.00" />
                          <div className="bg-secondary border border-l-0 border-border rounded-r-sm px-3 flex items-center text-xs text-muted-foreground font-mono">USDC</div>
                       </div>
                    </div>
                    
                    <div className="flex justify-between text-xs font-mono text-muted-foreground pt-1">
                       <span>Bal: $12,450.00</span>
                       <span className="text-primary cursor-pointer hover:underline">MAX</span>
                    </div>
                 </div>

                 <div className="mt-auto space-y-3">
                    <div className="bg-secondary/30 rounded-sm p-3 border border-border/50 space-y-1">
                       <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Est. Payout</span>
                          <span className="font-mono">$0.00</span>
                       </div>
                       <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">Est. ROI</span>
                          <span className="font-mono text-primary">--%</span>
                       </div>
                    </div>
                    
                    <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-bold tracking-tight rounded-sm h-10">
                       PLACE ORDER
                    </Button>
                 </div>
              </div>

           </div>

        </div>
      </div>
    </TerminalLayout>
  );
}
