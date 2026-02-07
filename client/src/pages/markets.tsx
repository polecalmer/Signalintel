import React, { useState } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { 
  Search, 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Clock, 
  DollarSign, 
  BarChart2, 
  ArrowUpRight,
  Maximize2,
  List,
  Filter
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, BarChart, Bar } from "recharts";

// --- MOCK DATA ---

const MARKETS = [
  { id: 1, event: "MCI vs BRE", outcome: "Haaland Goal", price: 0.62, change: "+4.5%", vol: "$1.2M", liquidity: "High" },
  { id: 2, event: "LIV vs MUN", outcome: "Salah Assist", price: 0.35, change: "+2.1%", vol: "$850k", liquidity: "Med" },
  { id: 3, event: "ARS vs CHE", outcome: "Saka Goal", price: 0.42, change: "-1.2%", vol: "$620k", liquidity: "High" },
  { id: 4, event: "MCI vs BRE", outcome: "MCI Win", price: 0.82, change: "+0.5%", vol: "$3.5M", liquidity: "Very High" },
  { id: 5, event: "Premier League", outcome: "Winner: Arsenal", price: 0.28, change: "-5.4%", vol: "$12M", liquidity: "Deep" },
  { id: 6, event: "Premier League", outcome: "Winner: Liverpool", price: 0.45, change: "+3.2%", vol: "$15M", liquidity: "Deep" },
];

const ORDER_BOOK_BIDS = [
  { price: 0.61, size: 4500, total: 4500 },
  { price: 0.60, size: 12000, total: 16500 },
  { price: 0.59, size: 8500, total: 25000 },
  { price: 0.58, size: 25000, total: 50000 },
  { price: 0.55, size: 50000, total: 100000 },
];

const ORDER_BOOK_ASKS = [
  { price: 0.66, size: 60000, total: 108500 },
  { price: 0.65, size: 30000, total: 48500 },
  { price: 0.64, size: 12000, total: 18500 },
  { price: 0.63, size: 5000, total: 6500 },
  { price: 0.62, size: 1500, total: 1500 },
];

const CHART_DATA = Array.from({ length: 100 }, (_, i) => ({
  time: i,
  price: 0.55 + Math.sin(i/10) * 0.05 + (i/200)
}));

// --- COMPONENTS ---

function MarketList() {
  return (
    <div className="flex flex-col h-full border-r border-border bg-card/50 w-80 shrink-0">
      {/* Search & Filter */}
      <div className="p-3 border-b border-border space-y-3">
         <div className="relative">
            <Search className="absolute left-2 top-2 w-3.5 h-3.5 text-muted-foreground" />
            <input className="w-full bg-background border border-border rounded-sm py-1.5 pl-8 pr-2 text-xs font-mono focus:border-primary outline-none" placeholder="Search markets..." />
         </div>
         <div className="flex gap-2">
            {["All", "EPL", "UCL", "NBA"].map(tag => (
               <button key={tag} className="px-2 py-0.5 bg-secondary hover:bg-secondary/80 text-[10px] rounded-sm text-muted-foreground hover:text-foreground transition-colors">
                  {tag}
               </button>
            ))}
         </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
         {MARKETS.map((m) => (
            <div key={m.id} className="p-3 border-b border-border/50 hover:bg-white/5 cursor-pointer group transition-colors">
               <div className="flex justify-between items-start mb-1">
                  <span className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">{m.outcome}</span>
                  <span className="text-xs font-mono font-bold text-foreground">{m.price.toFixed(2)}</span>
               </div>
               <div className="flex justify-between items-center text-[10px] text-muted-foreground font-mono">
                  <span>{m.event}</span>
                  <span className={cn(m.change.startsWith('+') ? "text-primary" : "text-destructive")}>{m.change}</span>
               </div>
            </div>
         ))}
      </div>
    </div>
  );
}

function OrderBook() {
   return (
      <div className="flex flex-col h-full border-l border-border bg-card/30 w-64 shrink-0 font-mono">
         <div className="p-2 border-b border-border text-[10px] uppercase text-muted-foreground font-bold flex justify-between">
            <span>Price</span>
            <span>Size (USDC)</span>
         </div>
         
         {/* ASKS (Red) */}
         <div className="flex-1 flex flex-col justify-end overflow-hidden pb-1">
            {ORDER_BOOK_ASKS.slice().reverse().map((row, i) => (
               <div key={i} className="flex justify-between px-2 py-0.5 text-[10px] relative hover:bg-white/5 cursor-pointer">
                  <div className="absolute right-0 top-0 bottom-0 bg-destructive/10" style={{ width: `${(row.size/60000)*100}%` }} />
                  <span className="text-destructive relative z-10">{row.price.toFixed(2)}</span>
                  <span className="text-muted-foreground relative z-10">{row.size.toLocaleString()}</span>
               </div>
            ))}
         </div>

         {/* SPREAD */}
         <div className="py-1 border-y border-border bg-secondary/20 text-center text-xs font-bold text-foreground flex justify-between px-2 items-center">
            <span className="text-primary">0.62</span>
            <span className="text-[10px] text-muted-foreground font-normal">Spread: 0.01</span>
         </div>

         {/* BIDS (Green) */}
         <div className="flex-1 flex flex-col justify-start pt-1">
            {ORDER_BOOK_BIDS.map((row, i) => (
               <div key={i} className="flex justify-between px-2 py-0.5 text-[10px] relative hover:bg-white/5 cursor-pointer">
                  <div className="absolute right-0 top-0 bottom-0 bg-primary/10" style={{ width: `${(row.size/50000)*100}%` }} />
                  <span className="text-primary relative z-10">{row.price.toFixed(2)}</span>
                  <span className="text-muted-foreground relative z-10">{row.size.toLocaleString()}</span>
               </div>
            ))}
         </div>
      </div>
   );
}

function TradeTicket() {
   const [side, setSide] = useState<'yes' | 'no'>('yes');
   
   return (
      <div className="w-72 border-l border-border bg-card p-4 flex flex-col h-full">
         <div className="mb-6">
            <div className="flex bg-secondary p-1 rounded-sm mb-4">
               <button 
                  onClick={() => setSide('yes')}
                  className={cn("flex-1 py-1.5 text-xs font-bold rounded-sm transition-all", side === 'yes' ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
               >
                  YES (Long)
               </button>
               <button 
                  onClick={() => setSide('no')}
                  className={cn("flex-1 py-1.5 text-xs font-bold rounded-sm transition-all", side === 'no' ? "bg-destructive text-destructive-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
               >
                  NO (Short)
               </button>
            </div>

            <div className="space-y-4">
               <div className="space-y-1">
                  <div className="flex justify-between text-[10px] uppercase text-muted-foreground font-bold">
                     <span>Price</span>
                     <span className="text-primary cursor-pointer hover:underline">Market</span>
                  </div>
                  <div className="relative">
                     <span className="absolute left-3 top-2 text-muted-foreground">$</span>
                     <input className="w-full bg-background border border-border rounded-sm py-2 pl-6 pr-3 text-sm font-mono focus:border-primary outline-none" value="0.62" />
                  </div>
               </div>

               <div className="space-y-1">
                  <div className="flex justify-between text-[10px] uppercase text-muted-foreground font-bold">
                     <span>Size</span>
                     <span>Max: $12,450</span>
                  </div>
                  <div className="relative">
                     <input className="w-full bg-background border border-border rounded-sm py-2 pl-3 pr-12 text-sm font-mono focus:border-primary outline-none" placeholder="0.00" />
                     <span className="absolute right-3 top-2 text-[10px] text-muted-foreground font-bold pt-0.5">USDC</span>
                  </div>
               </div>
               
               {/* Leverage Slider (Perps Style) */}
               <div className="space-y-2 pt-2">
                  <div className="flex justify-between text-[10px] uppercase text-muted-foreground font-bold">
                     <span>Leverage</span>
                     <span className="text-primary">5x</span>
                  </div>
                  <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                     <div className="h-full bg-primary w-[25%]" />
                  </div>
                  <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                     <span>1x</span>
                     <span>5x</span>
                     <span>10x</span>
                     <span>20x</span>
                  </div>
               </div>
            </div>
         </div>

         <div className="mt-auto space-y-3">
            <div className="bg-secondary/20 border border-border p-3 rounded-sm space-y-1">
               <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Est. Payout</span>
                  <span className="font-mono text-foreground font-bold">$0.00</span>
               </div>
               <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Fees</span>
                  <span className="font-mono text-muted-foreground">$0.00</span>
               </div>
            </div>
            
            <Button className={cn(
               "w-full h-10 font-bold text-sm",
               side === 'yes' ? "bg-primary text-primary-foreground hover:bg-primary/90" : "bg-destructive text-destructive-foreground hover:bg-destructive/90"
            )}>
               {side === 'yes' ? "BUY YES" : "BUY NO"}
            </Button>
         </div>
      </div>
   );
}

export default function Markets() {
  return (
    <TerminalLayout>
      <div className="flex h-full overflow-hidden bg-background">
        
        {/* Left: Market List */}
        <MarketList />

        {/* Center: Chart & Order Book */}
        <div className="flex-1 flex flex-col min-w-0">
           
           {/* Header */}
           <div className="h-14 border-b border-border px-4 flex justify-between items-center bg-card">
              <div className="flex items-center gap-3">
                 <div className="flex flex-col">
                    <h1 className="text-lg font-bold font-display flex items-center gap-2">
                       Haaland Goal vs BRE
                       <span className="px-1.5 py-0.5 bg-primary/10 text-primary text-[10px] rounded-sm border border-primary/20 uppercase tracking-wider font-mono">Spot</span>
                    </h1>
                    <span className="text-[10px] text-muted-foreground font-mono">Premier League • Kickoff 15:00 GMT</span>
                 </div>
              </div>
              
              <div className="flex gap-6 text-right">
                 <div>
                    <div className="text-[10px] text-muted-foreground uppercase">Mark Price</div>
                    <div className="text-lg font-mono font-bold text-primary">0.62</div>
                 </div>
                 <div>
                    <div className="text-[10px] text-muted-foreground uppercase">24h Chg</div>
                    <div className="text-sm font-mono font-bold text-primary">+4.5%</div>
                 </div>
                 <div>
                    <div className="text-[10px] text-muted-foreground uppercase">24h Vol</div>
                    <div className="text-sm font-mono font-bold text-foreground">$1.2M</div>
                 </div>
                 <div>
                    <div className="text-[10px] text-muted-foreground uppercase">Funding</div>
                    <div className="text-sm font-mono font-bold text-foreground">0.01%</div>
                 </div>
              </div>
           </div>

           {/* Main Workspace */}
           <div className="flex-1 flex min-h-0">
              {/* Chart Area */}
              <div className="flex-1 bg-background flex flex-col relative">
                 {/* Chart Toolbar */}
                 <div className="absolute top-2 left-2 z-10 flex gap-1">
                    {["1H", "4H", "1D", "1W"].map(tf => (
                       <button key={tf} className="px-2 py-0.5 bg-secondary/50 hover:bg-secondary border border-border/50 text-[10px] rounded-sm text-muted-foreground hover:text-foreground transition-colors">
                          {tf}
                       </button>
                    ))}
                 </div>
                 
                 <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={CHART_DATA}>
                       <defs>
                          <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                             <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                             <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                          </linearGradient>
                       </defs>
                       <XAxis dataKey="time" hide />
                       <YAxis domain={['auto', 'auto']} orientation="right" tick={{fontSize: 10, fill: '#666'}} axisLine={false} tickLine={false} />
                       <Tooltip 
                          contentStyle={{background: '#111', border: '1px solid #333'}} 
                          itemStyle={{color: 'hsl(var(--primary))'}}
                          labelStyle={{display: 'none'}}
                       />
                       <Area 
                          type="monotone" 
                          dataKey="price" 
                          stroke="hsl(var(--primary))" 
                          strokeWidth={2}
                          fill="url(#chartFill)" 
                       />
                    </AreaChart>
                 </ResponsiveContainer>
                 
                 {/* Open Positions / Bottom Panel */}
                 <div className="h-48 border-t border-border bg-card">
                    <div className="flex border-b border-border">
                       <button className="px-4 py-2 text-xs font-bold text-primary border-b-2 border-primary bg-primary/5">Positions (2)</button>
                       <button className="px-4 py-2 text-xs font-bold text-muted-foreground hover:text-foreground">Open Orders (0)</button>
                       <button className="px-4 py-2 text-xs font-bold text-muted-foreground hover:text-foreground">History</button>
                    </div>
                    <div className="p-0">
                       <table className="w-full text-left">
                          <thead className="bg-muted/20 text-[10px] font-mono text-muted-foreground uppercase">
                             <tr>
                                <th className="px-4 py-2 font-normal">Market</th>
                                <th className="px-4 py-2 font-normal">Side</th>
                                <th className="px-4 py-2 font-normal text-right">Size</th>
                                <th className="px-4 py-2 font-normal text-right">Entry</th>
                                <th className="px-4 py-2 font-normal text-right">Mark</th>
                                <th className="px-4 py-2 font-normal text-right">PnL</th>
                             </tr>
                          </thead>
                          <tbody className="text-xs font-mono">
                             <tr className="border-b border-border/50 hover:bg-white/5">
                                <td className="px-4 py-2 font-bold">Haaland Goal</td>
                                <td className="px-4 py-2 text-primary">Long 5x</td>
                                <td className="px-4 py-2 text-right">$5,000</td>
                                <td className="px-4 py-2 text-right">0.58</td>
                                <td className="px-4 py-2 text-right">0.62</td>
                                <td className="px-4 py-2 text-right text-primary">+$345.00</td>
                             </tr>
                             <tr className="border-b border-border/50 hover:bg-white/5">
                                <td className="px-4 py-2 font-bold">MCI Win</td>
                                <td className="px-4 py-2 text-primary">Long 2x</td>
                                <td className="px-4 py-2 text-right">$2,500</td>
                                <td className="px-4 py-2 text-right">0.80</td>
                                <td className="px-4 py-2 text-right">0.82</td>
                                <td className="px-4 py-2 text-right text-primary">+$62.50</td>
                             </tr>
                          </tbody>
                       </table>
                    </div>
                 </div>
              </div>

              {/* Order Book Panel */}
              <OrderBook />
           </div>
        </div>

        {/* Right: Trading Ticket */}
        <TradeTicket />
      </div>
    </TerminalLayout>
  );
}
