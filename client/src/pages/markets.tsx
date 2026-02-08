import React, { useState } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Settings,
  MoreHorizontal,
  Maximize2,
  ChevronDown,
  Info,
  Clock,
  History,
  Star,
  Share2,
  Edit2,
  Activity,
  LayoutGrid,
  List,
  Map,
  ArrowLeft
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Line, LineChart, ReferenceLine, Treemap } from "recharts";

// --- MOCK DATA ---

const MARKETS = [
  { id: 1, event: "MCI vs BRE", outcome: "Haaland Goal", price: 0.62, change: "+4.5%", vol: "$1.2M", liquidity: "High" },
];

const ORDER_BOOK_BIDS = [
  { price: 68.0, shares: 28508, total: 19385.9 },
  { price: 67.9, shares: 4987, total: 22772.3 },
  { price: 67.8, shares: 1220, total: 23599.9 },
  { price: 67.7, shares: 29, total: 23619.7 },
  { price: 67.5, shares: 1500, total: 24619.7 },
  { price: 67.2, shares: 5000, total: 28000.0 },
  { price: 67.0, shares: 10000, total: 35000.0 },
  { price: 66.8, shares: 12000, total: 43000.0 },
];

const ORDER_BOOK_ASKS = [
  { price: 68.5, shares: 22798, total: 91585.1 },
  { price: 68.4, shares: 23054, total: 75968.3 },
  { price: 68.3, shares: 60050, total: 60199.0 },
  { price: 68.2, shares: 28130, total: 19184.8 },
  { price: 68.8, shares: 5000, total: 95000.0 },
  { price: 69.0, shares: 10000, total: 102000.0 },
  { price: 69.2, shares: 15000, total: 112000.0 },
  { price: 69.5, shares: 20000, total: 126000.0 },
];

// Simple line chart data for Yes/No odds
const CHART_DATA = Array.from({ length: 100 }, (_, i) => {
  // Create a somewhat realistic trend
  const trend = Math.sin(i / 15) * 5 + (i / 10); 
  const noise = (Math.random() - 0.5) * 2;
  
  let yesPrice = 65 + trend + noise;
  // Clamp between 1 and 99
  yesPrice = Math.max(1, Math.min(99, yesPrice));
  
  const noPrice = 100 - yesPrice;

  return {
    time: i,
    yesPrice,
    noPrice
  };
});

const RECENT_TRADES = [
  { outcome: "YES", type: "BUY", price: "68.2¢", amount: 15, total: "$10.00", age: "now", trader: "0x610...8bc" },
  { outcome: "YES", type: "SELL", price: "68.2¢", amount: 15, total: "$10.00", age: "now", trader: "pmic3" },
  { outcome: "YES", type: "BUY", price: "68.2¢", amount: 293, total: "$200.00", age: "2m", trader: "0x992...c13" },
  { outcome: "YES", type: "SELL", price: "68.1¢", amount: 500, total: "$340.50", age: "3m", trader: "whale.eth" },
  { outcome: "NO", type: "BUY", price: "32.0¢", amount: 1000, total: "$320.00", age: "5m", trader: "0xabc...123" },
];

// --- HEATMAP DATA ---

const TREEMAP_DATA = [
  {
    name: "Soccer",
    children: [
      { name: "Soccer Champion", size: 1400000000, formatted: "$1.4B" },
      { name: "UCL Champion", size: 1200000000, formatted: "$1.2B" },
      { name: "Soccer Spread", size: 1100000000, formatted: "$1.1B" },
      { name: "Soccer Game", size: 612800000, formatted: "$612.8M" },
      { name: "Soccer Total Goals", size: 154400000, formatted: "$154.4M" },
      { name: "Soccer Event", size: 139300000, formatted: "$139.3M" },
      { name: "Ballon d'Or", size: 68800000, formatted: "$68.8M" },
      { name: "Soccer Tournament", size: 29800000, formatted: "$29.8M" },
      { name: "Soccer Standings", size: 15000000, formatted: "$15.0M" },
      { name: "Soccer Player", size: 12000000, formatted: "$12.0M" },
      { name: "Soccer Specials", size: 8000000, formatted: "$8.0M" },
    ]
  }
];

// --- COMPONENTS ---

const CustomTreemapContent = (props: any) => {
  const { root, depth, x, y, width, height, index, payload, colors, name, formatted } = props;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          fill: '#ecfdf5', // emerald-50
          stroke: '#10b981', // emerald-500
          strokeWidth: 1,
          strokeOpacity: 0.3,
        }}
      />
      {width > 50 && height > 30 && (
        <foreignObject x={x + 4} y={y + 4} width={width - 8} height={height - 8}>
           <div className="flex flex-col h-full overflow-hidden">
             <span className="text-[10px] font-bold text-foreground truncate w-full">{name}</span>
             <span className="text-[9px] font-mono text-muted-foreground truncate w-full">{formatted}</span>
           </div>
        </foreignObject>
      )}
    </g>
  );
};

function OrderBook() {
  return (
    <div className="flex flex-col h-full bg-card/20 border-b border-border w-full shrink-0 font-sans text-[10px]">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <span className="text-muted-foreground font-semibold">Order Book (Yes)</span>
        <div className="flex items-center gap-1 bg-secondary px-2 py-0.5 rounded text-[10px] text-foreground cursor-pointer hover:bg-secondary/80">
           0.1¢ <ChevronDown className="w-3 h-3" />
        </div>
      </div>
      
      {/* Visual Depth Indicators */}
      <div className="flex px-3 py-2 gap-1 mb-1">
         <div className="h-1 flex-1 bg-secondary rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 w-[36%]" />
         </div>
         <div className="h-1 flex-1 bg-secondary rounded-full overflow-hidden flex justify-end">
            <div className="h-full bg-rose-500 w-[64%]" />
         </div>
      </div>
      <div className="flex justify-between px-3 text-[9px] text-muted-foreground font-medium mb-2">
         <span>B 36%</span>
         <span>64% S</span>
      </div>

      <div className="grid grid-cols-3 px-3 pb-1 text-muted-foreground/70 text-[9px] font-medium">
        <span>Price (¢)</span>
        <span className="text-right">Shares</span>
        <span className="text-right">Total (USD)</span>
      </div>

      {/* ASKS (Red - Top) */}
      <div className="flex-1 flex flex-col justify-end overflow-hidden pb-1">
        {ORDER_BOOK_ASKS.slice().reverse().map((row, i) => (
          <div key={i} className="grid grid-cols-3 px-3 py-[1px] hover:bg-secondary/50 cursor-pointer group transition-colors">
            <span className="text-rose-500 font-mono font-medium tracking-tight">{row.price.toFixed(1)}¢</span>
            <span className="text-muted-foreground text-right group-hover:text-foreground font-mono tracking-tight">{row.shares.toLocaleString()}</span>
            <span className="text-muted-foreground/50 text-right font-mono tracking-tight">${row.total.toFixed(1)}</span>
          </div>
        ))}
      </div>

      {/* SPREAD */}
      <div className="py-1.5 border-y border-border bg-card/50 flex justify-between px-3 items-center">
        <span className="text-muted-foreground font-medium text-[10px]">Spread</span>
        <div className="flex gap-4 tabular-nums text-[10px]">
           <span className="text-foreground font-medium">0.2¢</span>
           <span className="text-muted-foreground">0.294%</span>
        </div>
      </div>

      {/* BIDS (Green - Bottom) */}
      <div className="flex-1 flex flex-col justify-start pt-1">
        {ORDER_BOOK_BIDS.map((row, i) => (
          <div key={i} className="grid grid-cols-3 px-3 py-[1px] hover:bg-secondary/50 cursor-pointer group transition-colors">
            <span className="text-emerald-500 font-mono font-medium tracking-tight">{row.price.toFixed(1)}¢</span>
            <span className="text-muted-foreground text-right group-hover:text-foreground font-mono tracking-tight">{row.shares.toLocaleString()}</span>
            <span className="text-muted-foreground/50 text-right font-mono tracking-tight">${row.total.toFixed(1)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function TradeTicket() {
  const [side, setSide] = useState<'yes' | 'no'>('yes');
  
  return (
    <div className="flex-1 bg-background flex flex-col h-full font-sans border-l border-border shrink-0">
      {/* Top Tabs */}
      <div className="grid grid-cols-2 border-b border-border">
         <button className="py-3 text-xs font-semibold text-foreground bg-secondary/30 border-t-2 border-primary">Buy [Y]</button>
         <button className="py-3 text-xs font-medium text-muted-foreground hover:text-foreground border-t-2 border-transparent transition-colors">Sell [Y]</button>
      </div>

      <div className="p-4 flex flex-col h-full overflow-y-auto">
         {/* Order Type Tabs */}
         <div className="flex gap-6 border-b border-border pb-2 mb-4">
            <button className="text-xs font-semibold text-foreground pb-2 -mb-2.5 border-b-2 border-primary">Market</button>
            <button className="text-xs font-medium text-muted-foreground hover:text-foreground pb-2 -mb-2.5 transition-colors">Limit</button>
            <button className="text-xs font-medium text-muted-foreground hover:text-foreground pb-2 -mb-2.5 flex items-center gap-1 transition-colors">Pro <ChevronDown className="w-3 h-3"/></button>
         </div>

         {/* Inputs */}
         <div className="space-y-4">
            <div className="space-y-1.5">
               <div className="flex justify-between text-[11px] text-muted-foreground font-medium">
                  <span>Shares</span>
                  <span>Bal: <span className="text-foreground">$2,450.20</span></span>
               </div>
               <div className="bg-secondary/30 border border-border rounded-md px-3 py-2.5 flex justify-between items-center hover:border-primary/50 transition-colors cursor-text group">
                  <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">-- Yes</span>
                  <span className="text-sm text-foreground font-mono">$0</span>
               </div>
            </div>
            
            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-4 gap-2">
               {["+$10", "+$50", "+$200", "+$1000"].map(amt => (
                  <button key={amt} className="bg-secondary/50 hover:bg-secondary border border-border rounded-[3px] py-1.5 text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors">
                     {amt}
                  </button>
               ))}
            </div>

            {/* Leverage Slider */}
            <div className="pt-2">
               <div className="h-1 bg-secondary rounded-full relative mb-6 mt-2">
                  <div className="absolute w-2.5 h-2.5 bg-foreground rounded-full -top-0.5 shadow-sm cursor-pointer border border-muted hover:scale-110 transition-transform"></div>
                  <span className="absolute right-0 -top-5 text-[10px] text-muted-foreground font-medium">0%</span>
               </div>
            </div>
            
            {/* Advanced Options */}
            <div className="flex justify-between items-center py-2 border-t border-border">
               <span className="text-[11px] text-muted-foreground font-medium">Take Profit / Stop Loss</span>
               <button className="text-[10px] bg-secondary hover:bg-secondary/80 px-2 py-1 rounded-[3px] text-foreground border border-border transition-colors font-medium">+ Add</button>
            </div>
         </div>

         {/* Bottom Section */}
         <div className="mt-auto space-y-3 pt-4">
            <div className="space-y-2">
               <div className="flex justify-between items-center">
                  <span className="text-[11px] text-muted-foreground">Est. Payout</span>
                  <span className="text-[11px] text-emerald-500 font-mono font-medium">--</span>
               </div>
               <div className="flex justify-between items-center">
                  <span className="text-[11px] text-muted-foreground">Total Cost</span>
                  <span className="text-[11px] text-foreground font-mono font-medium">--</span>
               </div>
            </div>

            <Button className="w-full bg-foreground text-background hover:bg-foreground/90 font-bold h-10 rounded-sm text-sm mt-2">
               Place Order
            </Button>
            
            <p className="text-[9px] text-center text-muted-foreground mt-2">
               By trading, you agree to our <span className="underline cursor-pointer hover:text-foreground">Terms</span> & <span className="underline cursor-pointer hover:text-foreground">Privacy</span>
            </p>
         </div>
      </div>
    </div>
  );
}

function MarketDetailView({ onBack }: { onBack: () => void }) {
  return (
    <>
      {/* Top Header Bar */}
      <div className="h-14 border-b border-border flex items-center justify-between px-4 bg-background shrink-0">
         <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={onBack} className="mr-2 h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div className="w-8 h-8 rounded-full bg-secondary/50 flex items-center justify-center border border-border">
               <img src="https://upload.wikimedia.org/wikipedia/en/8/8e/Seattle_Seahawks_logo.svg" className="w-5 h-5 opacity-90" alt="logo" />
            </div>
            <div>
               <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-foreground">Seattle vs San Francisco</span>
                  <span className="bg-secondary px-1.5 py-0.5 rounded text-[10px] text-muted-foreground border border-border">M</span>
               </div>
               <div className="text-xs text-muted-foreground mt-0.5">NFL • Super Bowl LIX Winner</div>
            </div>
            <div className="flex gap-1 ml-4 h-8">
               <button className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 px-3 rounded-l-sm text-xs font-semibold border border-emerald-500/20 transition-colors">YES 68.2¢</button>
               <button className="bg-secondary hover:bg-secondary/80 text-muted-foreground px-3 rounded-r-sm text-xs font-medium border border-border border-l-0 transition-colors">NO 32.0¢</button>
            </div>
         </div>

         <div className="flex items-center gap-8 text-[11px] text-muted-foreground">
            <div className="flex flex-col">
               <span className="text-[10px] font-medium text-muted-foreground/70 mb-0.5">Expires</span>
               <span className="text-foreground font-medium tabular-nums">18h 24m</span>
            </div>
            <div className="flex flex-col">
               <span className="text-[10px] font-medium text-muted-foreground/70 mb-0.5">24h Vol</span>
               <span className="text-foreground font-medium tabular-nums">$1.1M</span>
            </div>
            <div className="flex flex-col">
               <span className="text-[10px] font-medium text-muted-foreground/70 mb-0.5">Open Interest</span>
               <span className="text-foreground font-medium tabular-nums">$2.4M</span>
            </div>
         </div>

         <div className="flex items-center gap-2">
            <div className="relative">
               <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-muted-foreground" />
               <input className="bg-secondary/50 border border-border rounded-md py-1.5 pl-8 pr-3 text-xs w-48 focus:w-64 transition-all outline-none placeholder:text-muted-foreground" placeholder="Search markets" />
            </div>
            <div className="flex gap-1 border-l border-border pl-2 ml-2">
               <button className="p-1.5 hover:bg-secondary rounded-md text-muted-foreground hover:text-foreground transition-colors"><Settings className="w-4 h-4" /></button>
            </div>
         </div>
      </div>

      {/* Main Workspace */}
      <div className="flex flex-1 min-h-0">
         {/* Left Section (Chart + Bottom Panel) */}
         <div className="flex flex-col flex-1 min-w-0">
            {/* Chart Section */}
            <div className="flex-[3] border-b border-border relative bg-background flex flex-col">
               {/* Chart Toolbar */}
               <div className="h-10 border-b border-border flex items-center px-4 gap-4 bg-background">
                  <div className="flex items-center bg-secondary/30 rounded-md p-0.5 border border-border">
                     {["1H", "4H", "1D", "1W"].map((tf, i) => (
                        <button key={tf} className={cn("px-3 py-1 rounded-[3px] text-[11px] font-medium transition-all", i === 1 ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>{tf}</button>
                     ))}
                  </div>
                  <div className="w-px h-4 bg-border" />
                  <div className="flex items-center gap-1">
                     <button className="flex items-center gap-1.5 px-2 py-1 hover:bg-secondary rounded-md text-muted-foreground hover:text-foreground text-xs font-medium transition-colors">
                        <Activity className="w-3.5 h-3.5" />
                        <span>Indicators</span>
                     </button>
                  </div>
               </div>

               <div className="flex-1 relative p-2">
                  {/* Price Info Overlay */}
                  <div className="absolute top-4 left-4 z-10">
                     <div className="flex items-baseline gap-3">
                        <span className="text-3xl font-semibold text-foreground tabular-nums tracking-tight">68.2¢</span>
                        <span className="text-sm font-medium text-emerald-500 tabular-nums">+0.1 (+0.15%)</span>
                     </div>
                     <div className="text-xs text-muted-foreground mt-1">Global Market Price (GMP)</div>
                  </div>

                  <ResponsiveContainer width="100%" height="100%">
                     <LineChart data={CHART_DATA}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.4} />
                        <XAxis dataKey="time" hide />
                        <YAxis 
                           domain={[0, 100]} 
                           orientation="right" 
                           tick={{fontSize: 11, fill: 'hsl(var(--muted-foreground))'}} 
                           axisLine={false} 
                           tickLine={false}
                           width={45}
                           tickFormatter={(value) => `${value}¢`}
                        />
                        <Tooltip 
                           contentStyle={{
                              background: 'hsl(var(--card))', 
                              border: '1px solid hsl(var(--border))', 
                              borderRadius: '4px',
                              fontSize: '11px',
                              fontFamily: 'var(--font-mono)'
                           }}
                           labelStyle={{ display: 'none' }}
                        />
                        
                        {/* YES Line (Green) */}
                        <Line 
                           type="monotone" 
                           dataKey="yesPrice" 
                           stroke="hsl(var(--primary))" 
                           strokeWidth={2} 
                           dot={false}
                           name="Yes"
                        />
                        
                        {/* NO Line (Red/Grey) */}
                        <Line 
                           type="monotone" 
                           dataKey="noPrice" 
                           stroke="hsl(var(--muted-foreground))" 
                           strokeWidth={2} 
                           strokeDasharray="4 4"
                           dot={false}
                           name="No"
                           opacity={0.5}
                        />
                     </LineChart>
                  </ResponsiveContainer>
               </div>
            </div>

            {/* Bottom Panel (Trades) */}
            <div className="flex-[2] bg-background flex flex-col min-h-0">
               {/* Tabs */}
               <div className="flex border-b border-border px-4 gap-6">
                  {["Positions", "Active Orders", "Trade History", "Fills"].map((tab, i) => (
                     <button key={tab} className={cn(
                        "py-3 text-xs font-medium transition-colors border-b-2",
                        i === 2 ? "text-foreground border-primary" : "text-muted-foreground border-transparent hover:text-foreground"
                     )}>
                        {tab}
                     </button>
                  ))}
               </div>
               
               {/* Toolbar */}
               <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-muted/20">
                  <div className="flex gap-6 text-xs text-muted-foreground">
                     <span>Total Volume: <span className="text-foreground font-medium tabular-nums">113.5K</span></span>
                     <span>Avg Size: <span className="text-foreground font-medium tabular-nums">$54</span></span>
                  </div>
               </div>

               {/* Table */}
               <div className="flex-1 overflow-auto">
                  <table className="w-full text-left">
                     <thead className="text-xs text-muted-foreground bg-muted/20 sticky top-0 z-10">
                        <tr>
                           <th className="font-medium pl-4">Outcome</th>
                           <th className="font-medium">Type</th>
                           <th className="font-medium">Price</th>
                           <th className="font-medium">Amount</th>
                           <th className="font-medium">Total</th>
                           <th className="font-medium">Time</th>
                           <th className="font-medium text-right pr-4">Trader</th>
                        </tr>
                     </thead>
                     <tbody className="text-xs">
                        {RECENT_TRADES.map((trade, i) => (
                           <tr key={i} className="hover:bg-muted/30 border-border/50">
                              <td className="pl-4 font-medium text-foreground">{trade.outcome}</td>
                              <td className={cn("font-medium", trade.type === 'BUY' ? "text-emerald-500" : "text-rose-500")}>{trade.type}</td>
                              <td className="tabular-nums text-foreground">{trade.price}</td>
                              <td className="tabular-nums text-muted-foreground">{trade.amount}</td>
                              <td className="tabular-nums text-foreground">{trade.total}</td>
                              <td className="text-muted-foreground">{trade.age}</td>
                              <td className="text-right pr-4 text-primary hover:underline cursor-pointer font-mono text-[10px]">{trade.trader}</td>
                           </tr>
                        ))}
                     </tbody>
                  </table>
               </div>
            </div>
         </div>

         {/* Right Section (Order Book + Ticket) */}
         <div className="flex shrink-0 border-l border-border w-[320px] bg-card/30">
             <OrderBook />
             <TradeTicket />
         </div>
      </div>
    </>
  );
}

function MarketMapView({ onSelect }: { onSelect: () => void }) {
  return (
     <div className="flex flex-col h-full bg-background overflow-hidden">
        {/* Header */}
        <div className="h-16 border-b border-border flex items-center justify-between px-6 bg-background shrink-0">
           <div>
              <h1 className="text-lg font-serif font-medium text-foreground tracking-tight">
                 Prediction Markets <span className="underline decoration-border underline-offset-4">Volume Distribution</span>
                 <sup className="text-[10px] text-muted-foreground ml-1 font-mono">[Beta]</sup>
              </h1>
              <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                 <span className="hover:text-foreground cursor-pointer transition-colors">Polymarket Volume</span>
                 <span>›</span>
                 <span className="hover:text-foreground cursor-pointer transition-colors">Sports</span>
                 <span>›</span>
                 <span className="font-medium text-foreground">Soccer</span>
              </div>
           </div>

           <div className="flex items-center gap-4">
               <div className="flex items-center bg-secondary/50 rounded-sm p-0.5 border border-border">
                  <button className="px-3 py-1 bg-background text-foreground shadow-sm rounded-[2px] text-xs font-medium">Volume</button>
                  <button className="px-3 py-1 text-muted-foreground hover:text-foreground rounded-[2px] text-xs font-medium transition-colors">Open Interest</button>
               </div>
               
               <div className="w-px h-6 bg-border" />
               
               <div className="flex items-center gap-2">
                   <div className="relative">
                       <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-muted-foreground" />
                       <input className="bg-secondary/30 border border-border rounded-sm py-1.5 pl-8 pr-3 text-xs w-48 focus:w-60 transition-all outline-none placeholder:text-muted-foreground" placeholder="Search..." />
                   </div>
                   <Button variant="outline" size="icon" className="h-8 w-8">
                       <Share2 className="w-3.5 h-3.5 text-muted-foreground" />
                   </Button>
               </div>
           </div>
        </div>

        {/* Toolbar */}
        <div className="h-10 border-b border-border flex items-center justify-between px-6 bg-card/20 shrink-0">
            <div className="flex items-center gap-2">
               <div className="flex items-center bg-secondary/50 rounded-sm p-0.5 border border-border">
                  <button className="px-3 py-1 text-muted-foreground hover:text-foreground rounded-[2px] text-[10px] font-medium transition-colors">All</button>
                  <button className="px-3 py-1 text-muted-foreground hover:text-foreground rounded-[2px] text-[10px] font-medium transition-colors">Kalshi</button>
                  <button className="px-3 py-1 bg-background text-foreground shadow-sm rounded-[2px] text-[10px] font-medium">Polymarket</button>
                  <button className="px-3 py-1 text-muted-foreground hover:text-foreground rounded-[2px] text-[10px] font-medium transition-colors">Compare</button>
               </div>
            </div>
            
            <div className="flex items-center gap-2">
               <div className="flex items-center bg-secondary/50 rounded-sm p-0.5 border border-border">
                  {["Latest", "1w", "2w", "1m", "6m", "1y", "YTD", "All"].map((tf, i) => (
                     <button key={tf} className={cn(
                        "px-2 py-0.5 rounded-[1px] text-[10px] font-medium transition-colors",
                        tf === "All" ? "bg-black text-white" : "text-muted-foreground hover:text-foreground"
                     )}>{tf}</button>
                  ))}
               </div>
            </div>
        </div>

        {/* Treemap Visualization */}
        <div className="flex-1 p-6 overflow-hidden">
           <div className="h-full w-full border border-border rounded-sm overflow-hidden bg-background relative" onClick={onSelect}>
               {/* Label Overlay */}
               <div className="absolute top-3 left-3 z-10 pointer-events-none">
                  <div className="font-bold text-sm text-foreground">Soccer <span className="text-muted-foreground">$4.7B</span></div>
               </div>
               
               <ResponsiveContainer width="100%" height="100%">
                  <Treemap
                    data={TREEMAP_DATA}
                    dataKey="size"
                    stroke="#fff"
                    fill="#10b981"
                    content={<CustomTreemapContent />}
                  >
                  </Treemap>
               </ResponsiveContainer>
           </div>
        </div>
     </div>
  );
}

export default function Markets() {
  const [viewMode, setViewMode] = useState<'map' | 'detail'>('map');

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden">
        {viewMode === 'map' ? (
           <MarketMapView onSelect={() => setViewMode('detail')} />
        ) : (
           <MarketDetailView onBack={() => setViewMode('map')} />
        )}

        {/* Global Footer Status Bar (Only visible in Map mode as Detail has its own) */}
        {viewMode === 'map' && (
           <div className="h-7 border-t border-border bg-background flex items-center justify-between px-4 text-[10px] text-muted-foreground select-none shrink-0">
              <div className="flex items-center gap-2">
                 <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
                 <span className="font-medium text-emerald-500">System Normal</span>
              </div>
              <div className="flex items-center gap-4 tabular-nums">
                 <span>Gas: 12 Gwei</span>
                 <span>ETH: $2,450.20</span>
                 <span className="text-muted-foreground/50">v2.4.0</span>
              </div>
           </div>
        )}
      </div>
    </TerminalLayout>
  );
}
