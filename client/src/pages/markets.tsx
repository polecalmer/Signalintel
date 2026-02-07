import React, { useState } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Settings,
  MoreHorizontal,
  ArrowUpRight,
  Maximize2,
  ChevronDown
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

// --- MOCK DATA ---

const MARKETS = [
  { id: 1, event: "MCI vs BRE", outcome: "Haaland Goal", price: 0.62, change: "+4.5%", vol: "$1.2M", liquidity: "High" },
  { id: 2, event: "LIV vs MUN", outcome: "Salah Assist", price: 0.35, change: "+2.1%", vol: "$850k", liquidity: "Med" },
  { id: 3, event: "ARS vs CHE", outcome: "Saka Goal", price: 0.42, change: "-1.2%", vol: "$620k", liquidity: "High" },
  { id: 4, event: "MCI vs BRE", outcome: "MCI Win", price: 0.82, change: "+0.5%", vol: "$3.5M", liquidity: "Deep" },
  { id: 5, event: "Premier League", outcome: "Winner: Arsenal", price: 0.28, change: "-5.4%", vol: "$12M", liquidity: "Deep" },
  { id: 6, event: "Premier League", outcome: "Winner: Liverpool", price: 0.45, change: "+3.2%", vol: "$15M", liquidity: "Deep" },
];

const ORDER_BOOK_BIDS = [
  { price: 0.619, size: 4500, total: 4500 },
  { price: 0.618, size: 12000, total: 16500 },
  { price: 0.615, size: 8500, total: 25000 },
  { price: 0.610, size: 25000, total: 50000 },
  { price: 0.605, size: 50000, total: 100000 },
  { price: 0.600, size: 150000, total: 250000 },
  { price: 0.595, size: 100000, total: 350000 },
  { price: 0.590, size: 50000, total: 400000 },
  { price: 0.580, size: 25000, total: 425000 },
];

const ORDER_BOOK_ASKS = [
  { price: 0.640, size: 25000, total: 350000 },
  { price: 0.635, size: 50000, total: 325000 },
  { price: 0.630, size: 150000, total: 275000 },
  { price: 0.628, size: 60000, total: 125000 },
  { price: 0.625, size: 30000, total: 65000 },
  { price: 0.624, size: 12000, total: 35000 },
  { price: 0.622, size: 15000, total: 23000 },
  { price: 0.621, size: 8000, total: 8000 },
];

const CHART_DATA = Array.from({ length: 150 }, (_, i) => {
  const base = 0.58 + Math.sin(i/20) * 0.04 + (i/300);
  return {
    time: i,
    price: base + (Math.random() - 0.5) * 0.01,
  };
});

// --- COMPONENTS ---

function MarketList() {
  return (
    <div className="flex flex-col h-full border-r border-border bg-[#0a0a0a] w-[260px] shrink-0">
      <div className="p-2 border-b border-border">
         <div className="relative">
            <Search className="absolute left-2 top-2 w-3 h-3 text-muted-foreground" />
            <input className="w-full bg-[#161616] border border-border rounded-sm py-1.5 pl-7 pr-2 text-[10px] font-mono focus:border-primary outline-none placeholder:text-muted-foreground/50 text-foreground" placeholder="Search..." />
         </div>
         <div className="flex gap-1 mt-2 overflow-x-auto scrollbar-hide">
            {["All", "EPL", "NBA", "NFL"].map(tag => (
               <button key={tag} className="px-2 py-0.5 bg-[#161616] hover:bg-[#222] text-[10px] rounded-sm text-muted-foreground hover:text-foreground transition-colors font-mono">
                  {tag}
               </button>
            ))}
         </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar">
         <div className="flex justify-between px-3 py-1.5 text-[9px] font-mono text-muted-foreground uppercase tracking-wider bg-[#111] border-b border-border">
            <span>Market</span>
            <span>Price / 24h</span>
         </div>
         {MARKETS.map((m) => (
            <div key={m.id} className="flex justify-between items-center px-3 py-2 border-b border-border/20 hover:bg-[#161616] cursor-pointer group transition-colors">
               <div className="flex flex-col">
                  <span className="text-[11px] font-bold text-foreground group-hover:text-primary transition-colors font-mono">{m.outcome}</span>
                  <span className="text-[9px] text-muted-foreground font-mono">{m.event}</span>
               </div>
               <div className="text-right">
                  <div className="text-[11px] font-mono text-foreground font-medium">{m.price.toFixed(2)}</div>
                  <div className={cn("text-[9px] font-mono", m.change.startsWith('+') ? "text-primary" : "text-destructive")}>{m.change}</div>
               </div>
            </div>
         ))}
      </div>
    </div>
  );
}

function OrderBook() {
   return (
      <div className="flex flex-col h-[50%] border-b border-border bg-[#0a0a0a] font-mono text-[10px]">
         <div className="flex items-center justify-between px-2 py-1.5 border-b border-border bg-[#111]">
            <span className="text-muted-foreground font-bold">Order Book</span>
            <div className="flex gap-1">
               <button className="p-0.5 hover:bg-[#222] rounded"><ChevronDown className="w-3 h-3 text-muted-foreground" /></button>
            </div>
         </div>
         
         <div className="grid grid-cols-3 px-2 py-1 text-muted-foreground/50 text-[9px] uppercase tracking-wider">
            <span>Price</span>
            <span className="text-right">Size</span>
            <span className="text-right">Total</span>
         </div>

         {/* ASKS */}
         <div className="flex-1 flex flex-col justify-end overflow-hidden pb-0.5">
            {ORDER_BOOK_ASKS.slice().reverse().map((row, i) => (
               <div key={i} className="grid grid-cols-3 px-2 py-[1px] relative hover:bg-[#161616] cursor-pointer group">
                  <div className="absolute right-0 top-0 bottom-0 bg-destructive/10 z-0" style={{ width: `${(row.total/350000)*100}%` }} />
                  <span className="text-destructive relative z-10">{row.price.toFixed(3)}</span>
                  <span className="text-muted-foreground text-right relative z-10 group-hover:text-foreground">{row.size.toLocaleString()}</span>
                  <span className="text-muted-foreground/50 text-right relative z-10">{row.total.toLocaleString()}</span>
               </div>
            ))}
         </div>

         {/* SPREAD */}
         <div className="py-1 border-y border-border bg-[#111] flex justify-between px-3 items-center">
            <span className="text-[12px] text-primary font-bold">0.620</span>
            <span className="text-[9px] text-muted-foreground">Spread 0.16%</span>
         </div>

         {/* BIDS */}
         <div className="flex-1 flex flex-col justify-start pt-0.5">
            {ORDER_BOOK_BIDS.map((row, i) => (
               <div key={i} className="grid grid-cols-3 px-2 py-[1px] relative hover:bg-[#161616] cursor-pointer group">
                  <div className="absolute right-0 top-0 bottom-0 bg-primary/10 z-0" style={{ width: `${(row.total/425000)*100}%` }} />
                  <span className="text-primary relative z-10">{row.price.toFixed(3)}</span>
                  <span className="text-muted-foreground text-right relative z-10 group-hover:text-foreground">{row.size.toLocaleString()}</span>
                  <span className="text-muted-foreground/50 text-right relative z-10">{row.total.toLocaleString()}</span>
               </div>
            ))}
         </div>
      </div>
   );
}

function TradeTicket() {
   const [side, setSide] = useState<'yes' | 'no'>('yes');
   const [leverage, setLeverage] = useState(5);
   
   return (
      <div className="flex-1 bg-[#0a0a0a] flex flex-col font-mono">
         {/* Tabs */}
         <div className="flex border-b border-border bg-[#111]">
            <button 
               onClick={() => setSide('yes')}
               className={cn("flex-1 py-2 text-[11px] font-bold transition-all border-b-2", side === 'yes' ? "border-primary text-primary bg-[#161616]" : "border-transparent text-muted-foreground hover:text-foreground hover:bg-[#161616]")}
            >
               BUY / LONG
            </button>
            <button 
               onClick={() => setSide('no')}
               className={cn("flex-1 py-2 text-[11px] font-bold transition-all border-b-2", side === 'no' ? "border-destructive text-destructive bg-[#161616]" : "border-transparent text-muted-foreground hover:text-foreground hover:bg-[#161616]")}
            >
               SELL / SHORT
            </button>
         </div>

         <div className="p-3 flex flex-col gap-3">
            <div className="flex gap-2 mb-1">
               {["Limit", "Market", "Stop"].map(type => (
                  <button key={type} className="px-2 py-1 text-[10px] rounded-sm bg-[#161616] hover:bg-[#222] text-muted-foreground hover:text-foreground transition-colors border border-border">
                     {type}
                  </button>
               ))}
            </div>

            <div className="space-y-3">
               <div>
                  <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                     <span>Price (USDC)</span>
                  </div>
                  <div className="flex bg-[#111] border border-border rounded-sm items-center px-2 focus-within:border-primary transition-colors">
                     <input className="w-full bg-transparent py-1.5 text-xs outline-none text-foreground" defaultValue="0.620" />
                     <span className="text-[10px] text-muted-foreground ml-2">USDC</span>
                  </div>
               </div>

               <div>
                  <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                     <span>Size</span>
                     <span className="cursor-pointer hover:text-primary">Max</span>
                  </div>
                  <div className="flex bg-[#111] border border-border rounded-sm items-center px-2 focus-within:border-primary transition-colors">
                     <input className="w-full bg-transparent py-1.5 text-xs outline-none text-foreground" placeholder="0.00" />
                     <span className="text-[10px] text-muted-foreground ml-2">USDC</span>
                  </div>
               </div>

               <div>
                  <div className="flex justify-between text-[10px] text-muted-foreground mb-2">
                     <span>Leverage</span>
                     <span className="text-primary font-bold">{leverage}x</span>
                  </div>
                  <div className="relative h-4 flex items-center select-none cursor-pointer group">
                     <div className="absolute w-full h-1 bg-[#222] rounded-full group-hover:bg-[#333]" />
                     <div className="absolute h-1 bg-primary rounded-full transition-all" style={{ width: `${(leverage/20)*100}%` }} />
                     {[1, 5, 10, 20].map(tick => (
                        <div 
                           key={tick} 
                           className={cn("absolute w-2 h-2 rounded-full -ml-1 transition-colors z-10", leverage >= tick ? "bg-primary" : "bg-[#444]")}
                           style={{ left: `${(tick/20)*100}%` }}
                           onClick={() => setLeverage(tick)}
                        />
                     ))}
                  </div>
               </div>
            </div>

            <div className="mt-4 pt-3 border-t border-border space-y-1">
               <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>Cost</span>
                  <span className="text-foreground">$0.00</span>
               </div>
               <div className="flex justify-between text-[10px] text-muted-foreground">
                  <span>Fees</span>
                  <span>$0.00</span>
               </div>
            </div>

            <Button className={cn(
               "w-full h-9 font-bold text-xs mt-2 rounded-sm shadow-lg tracking-wide",
               side === 'yes' ? "bg-primary text-black hover:bg-primary/90" : "bg-destructive text-white hover:bg-destructive/90"
            )}>
               {side === 'yes' ? "BUY / LONG" : "SELL / SHORT"}
            </Button>
         </div>
      </div>
   );
}

export default function Markets() {
  return (
    <TerminalLayout>
      <div className="flex h-full overflow-hidden bg-black text-foreground">
        
        {/* Left: Market List */}
        <MarketList />

        {/* Center: Chart & Positions */}
        <div className="flex-1 flex flex-col min-w-0 border-r border-border">
           
           {/* Header */}
           <div className="h-10 border-b border-border px-4 flex justify-between items-center bg-[#0d0d0d] shrink-0">
              <div className="flex items-center gap-3">
                 <h1 className="text-sm font-bold font-mono text-foreground flex items-center gap-2">
                    Haaland Goal vs BRE
                    <span className="px-1 bg-primary/10 text-primary text-[9px] rounded-sm border border-primary/20">PERP</span>
                 </h1>
              </div>
              <div className="flex gap-6 text-right font-mono">
                 <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground">Mark</span>
                    <span className="text-xs font-bold text-primary">0.620</span>
                 </div>
                 <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground">24h</span>
                    <span className="text-xs font-bold text-primary">+4.5%</span>
                 </div>
                 <div className="flex items-center gap-2">
                    <span className="text-[10px] text-muted-foreground">Funding</span>
                    <span className="text-xs text-primary">0.002%</span>
                 </div>
              </div>
           </div>

           {/* Chart */}
           <div className="flex-[3] relative bg-[#0a0a0a] min-h-0">
              <div className="absolute top-2 left-2 z-10 flex gap-1">
                 {["15m", "1H", "4H", "1D"].map(tf => (
                    <button key={tf} className="px-2 py-0.5 bg-[#161616] hover:bg-[#222] border border-border text-[9px] rounded-sm text-muted-foreground hover:text-foreground transition-colors font-mono">
                       {tf}
                    </button>
                 ))}
              </div>
              <ResponsiveContainer width="100%" height="100%">
                 <AreaChart data={CHART_DATA}>
                    <defs>
                       <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.1}/>
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                       </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1a1a1a" vertical={false} />
                    <XAxis dataKey="time" hide />
                    <YAxis 
                       domain={['auto', 'auto']} 
                       orientation="right" 
                       tick={{fontSize: 9, fill: '#444', fontFamily: 'monospace'}} 
                       axisLine={false} 
                       tickLine={false}
                       width={35}
                    />
                    <Tooltip 
                       contentStyle={{background: '#0d0d0d', border: '1px solid #222', borderRadius: '2px', fontFamily: 'monospace', fontSize: '10px'}} 
                       itemStyle={{color: '#fff'}}
                       labelStyle={{display: 'none'}}
                       cursor={{ stroke: '#333', strokeWidth: 1 }}
                    />
                    <Area 
                       type="step" 
                       dataKey="price" 
                       stroke="hsl(var(--primary))" 
                       strokeWidth={1.5}
                       fill="url(#chartGradient)" 
                       isAnimationActive={false}
                    />
                 </AreaChart>
              </ResponsiveContainer>
           </div>

           {/* Positions */}
           <div className="flex-[2] border-t border-border bg-[#0a0a0a] flex flex-col min-h-0">
              <div className="flex border-b border-border bg-[#111]">
                 {["Positions (2)", "Open Orders (0)", "History", "Transfers"].map((tab, i) => (
                    <button key={tab} className={cn(
                       "px-3 py-1.5 text-[10px] font-bold font-mono uppercase transition-colors hover:text-foreground",
                       i === 0 ? "text-primary border-b-2 border-primary bg-[#161616]" : "text-muted-foreground border-b-2 border-transparent"
                    )}>
                       {tab}
                    </button>
                 ))}
              </div>
              <div className="flex-1 overflow-auto custom-scrollbar">
                 <table className="w-full text-left">
                    <thead className="bg-[#111] text-[9px] font-mono text-muted-foreground uppercase sticky top-0 z-10">
                       <tr>
                          <th className="px-3 py-1.5 font-normal">Market</th>
                          <th className="px-3 py-1.5 font-normal">Side</th>
                          <th className="px-3 py-1.5 font-normal text-right">Size</th>
                          <th className="px-3 py-1.5 font-normal text-right">Entry</th>
                          <th className="px-3 py-1.5 font-normal text-right">Mark</th>
                          <th className="px-3 py-1.5 font-normal text-right">Liq</th>
                          <th className="px-3 py-1.5 font-normal text-right">PnL</th>
                       </tr>
                    </thead>
                    <tbody className="text-[10px] font-mono">
                       <tr className="border-b border-border/20 hover:bg-[#161616] group">
                          <td className="px-3 py-1.5 font-bold text-foreground">Haaland Goal</td>
                          <td className="px-3 py-1.5 text-primary">Long 5x</td>
                          <td className="px-3 py-1.5 text-right text-foreground">$5,000</td>
                          <td className="px-3 py-1.5 text-right text-muted-foreground">0.580</td>
                          <td className="px-3 py-1.5 text-right text-foreground">0.620</td>
                          <td className="px-3 py-1.5 text-right text-destructive">0.495</td>
                          <td className="px-3 py-1.5 text-right text-primary">+$345.00</td>
                       </tr>
                       <tr className="border-b border-border/20 hover:bg-[#161616] group">
                          <td className="px-3 py-1.5 font-bold text-foreground">MCI Win</td>
                          <td className="px-3 py-1.5 text-primary">Long 2x</td>
                          <td className="px-3 py-1.5 text-right text-foreground">$2,500</td>
                          <td className="px-3 py-1.5 text-right text-muted-foreground">0.800</td>
                          <td className="px-3 py-1.5 text-right text-foreground">0.820</td>
                          <td className="px-3 py-1.5 text-right text-destructive">0.420</td>
                          <td className="px-3 py-1.5 text-right text-primary">+$62.50</td>
                       </tr>
                    </tbody>
                 </table>
              </div>
           </div>
        </div>

        {/* Right: Order Book & Ticket */}
        <div className="flex flex-col w-[280px] shrink-0">
           <OrderBook />
           <div className="flex-1 border-t border-border min-h-0">
              <TradeTicket />
           </div>
        </div>
      </div>
    </TerminalLayout>
  );
}
