import React, { useState } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  TrendingUp, 
  TrendingDown, 
  Activity, 
  Settings,
  MoreHorizontal,
  ArrowUpRight,
  Maximize2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, BarChart, Bar, ComposedChart, ReferenceLine } from "recharts";

// --- MOCK DATA ---

const MARKETS = [
  { id: 1, event: "MCI vs BRE", outcome: "Haaland Goal", price: 0.62, change: "+4.5%", vol: "$1.2M", liquidity: "High", trend: [0.55, 0.56, 0.58, 0.60, 0.61, 0.62] },
  { id: 2, event: "LIV vs MUN", outcome: "Salah Assist", price: 0.35, change: "+2.1%", vol: "$850k", liquidity: "Med", trend: [0.32, 0.33, 0.34, 0.34, 0.35, 0.35] },
  { id: 3, event: "ARS vs CHE", outcome: "Saka Goal", price: 0.42, change: "-1.2%", vol: "$620k", liquidity: "High", trend: [0.45, 0.44, 0.43, 0.42, 0.42, 0.42] },
  { id: 4, event: "MCI vs BRE", outcome: "MCI Win", price: 0.82, change: "+0.5%", vol: "$3.5M", liquidity: "Deep", trend: [0.80, 0.81, 0.81, 0.82, 0.82, 0.82] },
  { id: 5, event: "Premier League", outcome: "Winner: Arsenal", price: 0.28, change: "-5.4%", vol: "$12M", liquidity: "Deep", trend: [0.32, 0.30, 0.29, 0.28, 0.28, 0.28] },
  { id: 6, event: "Premier League", outcome: "Winner: Liverpool", price: 0.45, change: "+3.2%", vol: "$15M", liquidity: "Deep", trend: [0.40, 0.42, 0.43, 0.44, 0.45, 0.45] },
];

const ORDER_BOOK_BIDS = [
  { price: 0.619, size: 4500, total: 4500 },
  { price: 0.618, size: 12000, total: 16500 },
  { price: 0.615, size: 8500, total: 25000 },
  { price: 0.610, size: 25000, total: 50000 },
  { price: 0.605, size: 50000, total: 100000 },
  { price: 0.600, size: 150000, total: 250000 },
  { price: 0.595, size: 100000, total: 350000 },
];

const ORDER_BOOK_ASKS = [
  { price: 0.630, size: 150000, total: 271500 },
  { price: 0.628, size: 60000, total: 121500 },
  { price: 0.625, size: 30000, total: 61500 },
  { price: 0.624, size: 12000, total: 31500 },
  { price: 0.622, size: 15000, total: 19500 },
  { price: 0.621, size: 4500, total: 4500 },
];

const CHART_DATA = Array.from({ length: 100 }, (_, i) => {
  const base = 0.55 + Math.sin(i/15) * 0.05 + (i/150);
  const open = base + (Math.random() - 0.5) * 0.01;
  const close = base + (Math.random() - 0.5) * 0.01;
  const high = Math.max(open, close) + Math.random() * 0.01;
  const low = Math.min(open, close) - Math.random() * 0.01;
  return {
    time: i,
    open, close, high, low,
    volume: Math.random() * 1000,
    price: close // for simple area fallback
  };
});

// --- COMPONENTS ---

function Sparkline({ data, color }: { data: number[], color: string }) {
  const chartData = data.map((v, i) => ({ i, v }));
  return (
    <div className="h-6 w-16">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData}>
          <Area type="monotone" dataKey="v" stroke={color} fill="none" strokeWidth={1.5} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function MarketList() {
  return (
    <div className="flex flex-col h-full border-r border-border bg-black w-[300px] shrink-0">
      {/* Search & Filter */}
      <div className="p-2 border-b border-border space-y-2">
         <div className="relative">
            <Search className="absolute left-2 top-2 w-3 h-3 text-muted-foreground" />
            <input className="w-full bg-[#111] border border-border rounded-sm py-1.5 pl-7 pr-2 text-[11px] font-mono focus:border-primary outline-none placeholder:text-muted-foreground/50 text-foreground" placeholder="SEARCH TICKER" />
         </div>
         <div className="flex gap-1 overflow-x-auto scrollbar-hide">
            {["ALL", "EPL", "UCL", "NBA", "NFL"].map(tag => (
               <button key={tag} className="px-2 py-0.5 bg-secondary/50 hover:bg-secondary text-[10px] rounded-sm text-muted-foreground hover:text-foreground transition-colors font-mono border border-transparent hover:border-border">
                  {tag}
               </button>
            ))}
         </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar bg-black">
         <div className="grid grid-cols-4 px-3 py-1 text-[9px] font-mono text-muted-foreground uppercase tracking-wider border-b border-border/50">
            <div className="col-span-2">Market</div>
            <div className="text-right">Price</div>
            <div className="text-right">24h</div>
         </div>
         {MARKETS.map((m) => (
            <div key={m.id} className="grid grid-cols-4 px-3 py-2 border-b border-border/30 hover:bg-[#111] cursor-pointer group transition-colors items-center">
               <div className="col-span-2 flex flex-col">
                  <span className="text-[11px] font-bold text-foreground group-hover:text-primary transition-colors font-mono">{m.outcome}</span>
                  <span className="text-[9px] text-muted-foreground font-mono">{m.event}</span>
               </div>
               <div className="text-right font-mono text-[11px] text-foreground font-medium">
                  {m.price.toFixed(2)}
               </div>
               <div className={cn("text-right font-mono text-[10px]", m.change.startsWith('+') ? "text-primary" : "text-destructive")}>
                  {m.change}
               </div>
            </div>
         ))}
      </div>
    </div>
  );
}

function OrderBook() {
   return (
      <div className="flex flex-col h-full border-l border-border bg-black w-[280px] shrink-0 font-mono text-[10px]">
         <div className="px-2 py-1.5 border-b border-border text-muted-foreground font-bold flex justify-between bg-[#111]">
            <span>Price (USDC)</span>
            <span>Size</span>
            <span>Total</span>
         </div>
         
         {/* ASKS (Red) */}
         <div className="flex-1 flex flex-col justify-end overflow-hidden pb-1 bg-black">
            {ORDER_BOOK_ASKS.slice().reverse().map((row, i) => (
               <div key={i} className="flex justify-between px-2 py-[2px] relative hover:bg-white/5 cursor-pointer group">
                  <div className="absolute right-0 top-0 bottom-0 bg-destructive/10 transition-all group-hover:bg-destructive/20" style={{ width: `${(row.size/150000)*100}%` }} />
                  <span className="text-destructive relative z-10 font-medium">{row.price.toFixed(3)}</span>
                  <span className="text-muted-foreground relative z-10 group-hover:text-foreground">{row.size.toLocaleString()}</span>
                  <span className="text-muted-foreground/50 relative z-10 w-12 text-right">{row.total.toLocaleString()}</span>
               </div>
            ))}
         </div>

         {/* SPREAD */}
         <div className="py-1.5 border-y border-border bg-[#111] text-center font-bold text-foreground flex justify-between px-3 items-center">
            <span className="text-[14px] text-primary tracking-tight">0.620</span>
            <div className="flex items-center gap-1 text-[9px] text-muted-foreground font-normal">
               <Activity className="w-3 h-3" />
               <span>Spread 0.16%</span>
            </div>
         </div>

         {/* BIDS (Green) */}
         <div className="flex-1 flex flex-col justify-start pt-1 bg-black">
            {ORDER_BOOK_BIDS.map((row, i) => (
               <div key={i} className="flex justify-between px-2 py-[2px] relative hover:bg-white/5 cursor-pointer group">
                  <div className="absolute right-0 top-0 bottom-0 bg-primary/10 transition-all group-hover:bg-primary/20" style={{ width: `${(row.size/150000)*100}%` }} />
                  <span className="text-primary relative z-10 font-medium">{row.price.toFixed(3)}</span>
                  <span className="text-muted-foreground relative z-10 group-hover:text-foreground">{row.size.toLocaleString()}</span>
                  <span className="text-muted-foreground/50 relative z-10 w-12 text-right">{row.total.toLocaleString()}</span>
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
      <div className="w-[320px] border-l border-border bg-[#0d0d0d] flex flex-col h-full font-mono">
         <div className="flex border-b border-border">
            <button className="flex-1 py-3 text-xs font-bold text-primary border-b-2 border-primary bg-primary/5">Trade</button>
            <button className="flex-1 py-3 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-white/5">Vault</button>
         </div>

         <div className="p-4 flex flex-col h-full">
             {/* Side Selector */}
            <div className="grid grid-cols-2 gap-px bg-border rounded-sm overflow-hidden mb-6 border border-border">
               <button 
                  onClick={() => setSide('yes')}
                  className={cn("py-2 text-xs font-bold transition-all hover:bg-[#222]", side === 'yes' ? "bg-primary text-black" : "bg-[#111] text-muted-foreground")}
               >
                  YES (Long)
               </button>
               <button 
                  onClick={() => setSide('no')}
                  className={cn("py-2 text-xs font-bold transition-all hover:bg-[#222]", side === 'no' ? "bg-destructive text-white" : "bg-[#111] text-muted-foreground")}
               >
                  NO (Short)
               </button>
            </div>

            <div className="space-y-5">
               {/* Order Type */}
               <div className="flex justify-between text-[10px] text-muted-foreground mb-1">
                  <span className="uppercase tracking-wider">Order Type</span>
               </div>
               <div className="flex gap-2 mb-4">
                  <button className="px-3 py-1 bg-[#222] text-xs text-foreground rounded-sm border border-primary/30">Limit</button>
                  <button className="px-3 py-1 bg-transparent text-xs text-muted-foreground hover:text-foreground rounded-sm border border-transparent hover:border-border">Market</button>
                  <button className="px-3 py-1 bg-transparent text-xs text-muted-foreground hover:text-foreground rounded-sm border border-transparent hover:border-border">Stop</button>
               </div>

               {/* Inputs */}
               <div className="space-y-4">
                  <div className="space-y-1">
                     <div className="flex justify-between text-[10px] uppercase text-muted-foreground">
                        <span>Limit Price</span>
                     </div>
                     <div className="relative group">
                        <span className="absolute left-3 top-2.5 text-muted-foreground">$</span>
                        <input className="w-full bg-[#111] border border-border rounded-sm py-2 pl-6 pr-3 text-sm font-mono focus:border-primary outline-none text-foreground transition-colors group-hover:border-border/80" defaultValue="0.620" />
                     </div>
                  </div>

                  <div className="space-y-1">
                     <div className="flex justify-between text-[10px] uppercase text-muted-foreground">
                        <span>Size</span>
                        <span className="text-primary cursor-pointer hover:underline">Max: $12,450</span>
                     </div>
                     <div className="relative group">
                        <input className="w-full bg-[#111] border border-border rounded-sm py-2 pl-3 pr-12 text-sm font-mono focus:border-primary outline-none text-foreground transition-colors group-hover:border-border/80" placeholder="0.00" />
                        <span className="absolute right-3 top-2.5 text-[10px] text-muted-foreground font-bold">USDC</span>
                     </div>
                  </div>
               </div>
               
               {/* Leverage Slider */}
               <div className="space-y-3 pt-2">
                  <div className="flex justify-between text-[10px] uppercase text-muted-foreground">
                     <span>Leverage</span>
                     <span className="text-primary font-bold">{leverage}x</span>
                  </div>
                  <div className="relative h-6 flex items-center select-none">
                     <div className="absolute w-full h-1 bg-[#222] rounded-full" />
                     <div className="absolute h-1 bg-primary rounded-full" style={{ width: `${(leverage/20)*100}%` }} />
                     {/* Ticks */}
                     {[1, 5, 10, 20].map(tick => (
                        <div 
                           key={tick} 
                           className={cn(
                              "absolute w-2 h-2 rounded-full -ml-1 cursor-pointer transition-colors z-10", 
                              leverage >= tick ? "bg-primary" : "bg-[#333]"
                           )}
                           style={{ left: `${(tick/20)*100}%` }}
                           onClick={() => setLeverage(tick)}
                        />
                     ))}
                  </div>
                  <div className="flex justify-between text-[9px] font-mono text-muted-foreground px-0.5">
                     <span>1x</span>
                     <span>5x</span>
                     <span>10x</span>
                     <span>20x</span>
                  </div>
               </div>
            </div>

            <div className="mt-auto space-y-3">
               <div className="bg-[#111] border border-border p-3 rounded-sm space-y-1.5">
                  <div className="flex justify-between text-[10px] font-mono">
                     <span className="text-muted-foreground">Est. Payout</span>
                     <span className="text-foreground font-bold">$0.00</span>
                  </div>
                  <div className="flex justify-between text-[10px] font-mono">
                     <span className="text-muted-foreground">Fees</span>
                     <span className="text-muted-foreground">$0.00</span>
                  </div>
                  <div className="flex justify-between text-[10px] font-mono pt-1 border-t border-border/50">
                     <span className="text-muted-foreground">Total Cost</span>
                     <span className="text-foreground">$0.00</span>
                  </div>
               </div>
               
               <Button className={cn(
                  "w-full h-11 font-bold text-sm rounded-sm tracking-wide shadow-lg",
                  side === 'yes' ? "bg-primary text-black hover:bg-primary/90 shadow-[0_0_15px_rgba(0,255,135,0.2)]" : "bg-destructive text-white hover:bg-destructive/90 shadow-[0_0_15px_rgba(255,59,48,0.2)]"
               )}>
                  {side === 'yes' ? "PLACE BUY ORDER" : "PLACE SELL ORDER"}
               </Button>
            </div>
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

        {/* Center: Chart & Order Book */}
        <div className="flex-1 flex flex-col min-w-0">
           
           {/* Header */}
           <div className="h-12 border-b border-border px-4 flex justify-between items-center bg-[#0d0d0d]">
              <div className="flex items-center gap-3">
                 <div className="flex flex-col">
                    <h1 className="text-sm font-bold font-mono text-foreground flex items-center gap-2">
                       Haaland Goal vs BRE
                       <span className="px-1 py-0.5 bg-primary/10 text-primary text-[9px] rounded-sm border border-primary/20 uppercase tracking-wider font-mono leading-none">Perp</span>
                    </h1>
                 </div>
              </div>
              
              <div className="flex gap-8 text-right font-mono">
                 <div>
                    <div className="text-[9px] text-muted-foreground uppercase">Mark</div>
                    <div className="text-sm font-bold text-primary">0.620</div>
                 </div>
                 <div>
                    <div className="text-[9px] text-muted-foreground uppercase">Index</div>
                    <div className="text-sm text-foreground">0.618</div>
                 </div>
                 <div>
                    <div className="text-[9px] text-muted-foreground uppercase">24h Chg</div>
                    <div className="text-sm font-bold text-primary">+4.5%</div>
                 </div>
                 <div>
                    <div className="text-[9px] text-muted-foreground uppercase">24h Vol</div>
                    <div className="text-sm text-foreground">$1.2M</div>
                 </div>
                 <div>
                    <div className="text-[9px] text-muted-foreground uppercase">Funding</div>
                    <div className="text-sm text-primary">0.002%</div>
                 </div>
              </div>
           </div>

           {/* Main Workspace */}
           <div className="flex-1 flex min-h-0 bg-black">
              {/* Chart Area */}
              <div className="flex-1 flex flex-col relative border-r border-border">
                 {/* Chart Toolbar */}
                 <div className="absolute top-3 left-3 z-10 flex gap-1">
                    {["15m", "1H", "4H", "1D"].map(tf => (
                       <button key={tf} className="px-2 py-1 bg-[#222] hover:bg-[#333] border border-border text-[10px] rounded-sm text-muted-foreground hover:text-foreground transition-colors font-mono">
                          {tf}
                       </button>
                    ))}
                    <div className="w-px h-6 bg-border mx-1" />
                    <button className="p-1 bg-[#222] hover:bg-[#333] border border-border rounded-sm text-muted-foreground hover:text-foreground">
                       <Settings className="w-3 h-3" />
                    </button>
                 </div>
                 
                 {/* Chart */}
                 <div className="flex-1 relative">
                    <ResponsiveContainer width="100%" height="100%">
                       <ComposedChart data={CHART_DATA}>
                          <defs>
                             <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2}/>
                                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                             </linearGradient>
                          </defs>
                          <XAxis dataKey="time" hide />
                          <YAxis 
                             domain={['auto', 'auto']} 
                             orientation="right" 
                             tick={{fontSize: 10, fill: '#444', fontFamily: 'monospace'}} 
                             axisLine={false} 
                             tickLine={false}
                             width={40}
                          />
                          <Tooltip 
                             contentStyle={{background: '#0d0d0d', border: '1px solid #333', borderRadius: '2px', fontFamily: 'monospace', fontSize: '10px'}} 
                             itemStyle={{color: '#fff'}}
                             labelStyle={{display: 'none'}}
                             cursor={{ stroke: '#444', strokeWidth: 1, strokeDasharray: '4 4' }}
                          />
                          <Area 
                             type="monotone" 
                             dataKey="close" 
                             stroke="hsl(var(--primary))" 
                             strokeWidth={1.5}
                             fill="url(#chartFill)" 
                             isAnimationActive={false}
                          />
                          <Bar dataKey="volume" fill="#222" yAxisId={0} barSize={2} />
                       </ComposedChart>
                    </ResponsiveContainer>
                 </div>
                 
                 {/* Open Positions / Bottom Panel */}
                 <div className="h-48 border-t border-border bg-[#0d0d0d]">
                    <div className="flex border-b border-border">
                       <button className="px-4 py-2 text-[11px] font-bold text-primary border-b-2 border-primary bg-primary/5 font-mono uppercase">Positions (2)</button>
                       <button className="px-4 py-2 text-[11px] font-bold text-muted-foreground hover:text-foreground font-mono uppercase">Open Orders (0)</button>
                       <button className="px-4 py-2 text-[11px] font-bold text-muted-foreground hover:text-foreground font-mono uppercase">Fills</button>
                       <button className="px-4 py-2 text-[11px] font-bold text-muted-foreground hover:text-foreground font-mono uppercase">Payments</button>
                    </div>
                    <div className="p-0">
                       <table className="w-full text-left">
                          <thead className="bg-[#111] text-[10px] font-mono text-muted-foreground uppercase border-b border-border">
                             <tr>
                                <th className="px-4 py-2 font-normal">Market</th>
                                <th className="px-4 py-2 font-normal">Side</th>
                                <th className="px-4 py-2 font-normal text-right">Size</th>
                                <th className="px-4 py-2 font-normal text-right">Entry</th>
                                <th className="px-4 py-2 font-normal text-right">Mark</th>
                                <th className="px-4 py-2 font-normal text-right">Liq. Price</th>
                                <th className="px-4 py-2 font-normal text-right">PnL</th>
                             </tr>
                          </thead>
                          <tbody className="text-[11px] font-mono bg-black">
                             <tr className="border-b border-border/30 hover:bg-[#111] group">
                                <td className="px-4 py-2 font-bold text-foreground">Haaland Goal</td>
                                <td className="px-4 py-2 text-primary">Long 5x</td>
                                <td className="px-4 py-2 text-right text-foreground">$5,000</td>
                                <td className="px-4 py-2 text-right text-muted-foreground">0.580</td>
                                <td className="px-4 py-2 text-right text-foreground">0.620</td>
                                <td className="px-4 py-2 text-right text-destructive">0.495</td>
                                <td className="px-4 py-2 text-right text-primary">+$345.00</td>
                             </tr>
                             <tr className="border-b border-border/30 hover:bg-[#111] group">
                                <td className="px-4 py-2 font-bold text-foreground">MCI Win</td>
                                <td className="px-4 py-2 text-primary">Long 2x</td>
                                <td className="px-4 py-2 text-right text-foreground">$2,500</td>
                                <td className="px-4 py-2 text-right text-muted-foreground">0.800</td>
                                <td className="px-4 py-2 text-right text-foreground">0.820</td>
                                <td className="px-4 py-2 text-right text-destructive">0.420</td>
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
