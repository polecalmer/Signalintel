import React, { useState } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { 
  Search, 
  Settings,
  MoreHorizontal,
  Maximize2,
  ChevronDown,
  ChevronRight,
  Info,
  Clock,
  History,
  Star,
  Share2,
  Edit2,
  Activity,
  ArrowLeft,
  Filter,
  Trophy,
  Calendar,
  TrendingUp,
  Globe
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Line, LineChart, ReferenceLine, Treemap } from "recharts";

// --- MOCK DATA ---

// Public / Polymarket Data
const DATA_MATCHES = [
  { name: "Liverpool vs Man City", size: 450000, color: "#10b981", change: "+12%" },
  { name: "Real Madrid vs Barcelona", size: 380000, color: "#059669", change: "+5%" },
  { name: "Bayern vs Dortmund", size: 210000, color: "#34d399", change: "+2%" },
  { name: "Inter vs Milan", size: 180000, color: "#6ee7b7", change: "+8%" },
  { name: "Arsenal vs Chelsea", size: 150000, color: "#f43f5e", change: "-3%" },
  { name: "PSG vs Lyon", size: 120000, color: "#fb7185", change: "-1%" },
];

const DATA_LEAGUES = [
  { name: "Premier League Winner", size: 1200000, color: "#059669", change: "+15%" },
  { name: "La Liga Winner", size: 850000, color: "#10b981", change: "+8%" },
  { name: "UCL Winner", size: 600000, color: "#34d399", change: "+12%" },
  { name: "Serie A Winner", size: 450000, color: "#f43f5e", change: "-2%" },
];

const DATA_EVENTS = [
  { name: "Both Teams To Score", size: 320000, color: "#10b981", change: "+4%" },
  { name: "Total Goals > 2.5", size: 280000, color: "#059669", change: "+9%" },
  { name: "Match Result", size: 250000, color: "#34d399", change: "+2%" },
];

const DATA_PLAYERS = [
  { name: "Haaland Golden Boot", size: 180000, color: "#10b981", change: "+8%" },
  { name: "Kane Golden Boot", size: 140000, color: "#059669", change: "+5%" },
  { name: "Salah Assist King", size: 85000, color: "#34d399", change: "+3%" },
];

// Bespoke / Private Data
const DATA_MINI_LEAGUES = [
  { name: "Office PL Rivals", size: 45000, color: "#10b981", change: "+12%" },
  { name: "Global Elite div.1", size: 38000, color: "#059669", change: "+5%" },
  { name: "Streamers Cup", size: 21000, color: "#34d399", change: "+2%" },
  { name: "Reddit FPL League", size: 18000, color: "#6ee7b7", change: "+8%" },
];

const DATA_H2H = [
  { name: "You vs @sarah_fpl", size: 500, color: "#10b981", change: "+0%" },
  { name: "Magnus Carlsen vs The World", size: 12000, color: "#059669", change: "+15%" },
  { name: "GW24: Ben vs Dan", size: 250, color: "#34d399", change: "+2%" },
];

const DATA_SPRINTS = [
  { name: "GW24-28 Sprint", size: 15000, color: "#10b981", change: "+4%" },
  { name: "February Manager", size: 8000, color: "#059669", change: "+9%" },
  { name: "Double GW Special", size: 5000, color: "#34d399", change: "+2%" },
];

const DATA_CUSTOM = [
  { name: "Highest GW Score", size: 25000, color: "#f43f5e", change: "-5%" },
  { name: "Most Captain Points", size: 12000, color: "#fb7185", change: "-3%" },
  { name: "No Chips Challenge", size: 8000, color: "#6ee7b7", change: "+1%" },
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

// --- COMPONENTS ---

// Custom Treemap Content
const CustomizedContent = (props: any) => {
  const { root, depth, x, y, width, height, index, payload, colors, rank, name, value } = props;

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          fill: depth < 2 ? "transparent" : "#1F1F1F", // Dark grey fill
          stroke: "#fff",
          strokeWidth: 2, // Thicker white borders
          strokeOpacity: 1,
        }}
        className="transition-colors hover:fill-[#2a2a2a]"
      />
      
      {depth === 2 && width > 50 && height > 40 ? (
        <foreignObject x={x} y={y} width={width} height={height} style={{ pointerEvents: 'none' }}>
           <div className="w-full h-full p-3 flex flex-col justify-between select-none">
              <span className="text-[11px] font-serif font-bold leading-tight text-white drop-shadow-sm truncate w-full tracking-wide">
                 {name}
              </span>
              <div className="flex justify-between items-end">
                 <span className="text-[10px] font-mono text-white/70 font-medium">
                    {(value / 1000).toFixed(0)}k
                 </span>
              </div>
           </div>
        </foreignObject>
      ) : null}
    </g>
  );
};


function OrderBook() {
  return (
    <div className="flex flex-col h-full bg-background border-b border-border w-full shrink-0 font-mono text-[10px]">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <span className="text-muted-foreground font-semibold font-mono uppercase tracking-wider">Order Book (Yes)</span>
        <div className="flex items-center gap-1 bg-secondary/50 px-2 py-0.5 border border-border text-[10px] text-foreground cursor-pointer hover:bg-secondary transition-colors">
           0.1¢ <ChevronDown className="w-3 h-3" />
        </div>
      </div>
      
      {/* Visual Depth Indicators */}
      <div className="flex px-3 py-2 gap-1 mb-1">
         <div className="h-1 flex-1 bg-secondary rounded-none overflow-hidden border border-border">
            <div className="h-full bg-emerald-500 w-[36%]" />
         </div>
         <div className="h-1 flex-1 bg-secondary rounded-none overflow-hidden flex justify-end border border-border">
            <div className="h-full bg-rose-500 w-[64%]" />
         </div>
      </div>
      <div className="flex justify-between px-3 text-[9px] text-muted-foreground font-medium mb-2 font-mono">
         <span>B 36%</span>
         <span>64% S</span>
      </div>

      <div className="grid grid-cols-3 px-3 pb-1 text-muted-foreground/70 text-[9px] font-medium font-mono uppercase">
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
      <div className="py-1.5 border-y border-border bg-secondary/10 flex justify-between px-3 items-center">
        <span className="text-muted-foreground font-medium text-[10px] font-mono uppercase">Spread</span>
        <div className="flex gap-4 tabular-nums text-[10px] font-mono">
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
    <div className="flex-1 bg-background flex flex-col h-full font-mono border-l border-border shrink-0">
      {/* Top Tabs */}
      <div className="grid grid-cols-2 border-b border-border">
         <button className="py-3 text-xs font-semibold text-foreground bg-secondary/30 border-t-2 border-foreground font-mono uppercase">Buy [Y]</button>
         <button className="py-3 text-xs font-medium text-muted-foreground hover:text-foreground border-t-2 border-transparent transition-colors font-mono uppercase">Sell [Y]</button>
      </div>

      <div className="p-4 flex flex-col h-full overflow-y-auto">
         {/* Order Type Tabs */}
         <div className="flex gap-6 border-b border-border pb-2 mb-4">
            <button className="text-xs font-semibold text-foreground pb-2 -mb-2.5 border-b-2 border-foreground font-mono uppercase">Market</button>
            <button className="text-xs font-medium text-muted-foreground hover:text-foreground pb-2 -mb-2.5 transition-colors font-mono uppercase">Limit</button>
            <button className="text-xs font-medium text-muted-foreground hover:text-foreground pb-2 -mb-2.5 flex items-center gap-1 transition-colors font-mono uppercase">Pro <ChevronDown className="w-3 h-3"/></button>
         </div>

         {/* Inputs */}
         <div className="space-y-4">
            <div className="space-y-1.5">
               <div className="flex justify-between text-[11px] text-muted-foreground font-medium font-mono uppercase">
                  <span>Shares</span>
                  <span>Bal: <span className="text-foreground">$2,450.20</span></span>
               </div>
               <div className="bg-background border border-border px-3 py-2.5 flex justify-between items-center hover:border-foreground transition-colors cursor-text group">
                  <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors font-mono">-- Yes</span>
                  <span className="text-sm text-foreground font-mono">$0</span>
               </div>
            </div>
            
            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-4 gap-2">
               {["+$10", "+$50", "+$200", "+$1000"].map(amt => (
                  <button key={amt} className="bg-background hover:bg-secondary border border-border py-1.5 text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors font-mono">
                     {amt}
                  </button>
               ))}
            </div>

            {/* Leverage Slider */}
            <div className="pt-2">
               <div className="h-px bg-border relative mb-6 mt-2">
                  <div className="absolute w-2 h-2 bg-foreground rounded-none -top-1 shadow-sm cursor-pointer border border-foreground hover:scale-110 transition-transform"></div>
                  <span className="absolute right-0 -top-5 text-[10px] text-muted-foreground font-medium font-mono">0%</span>
               </div>
            </div>
            
            {/* Advanced Options */}
            <div className="flex justify-between items-center py-2 border-t border-border">
               <span className="text-[11px] text-muted-foreground font-medium font-mono uppercase">Take Profit / Stop Loss</span>
               <button className="text-[10px] bg-secondary hover:bg-secondary/80 px-2 py-1 text-foreground border border-border transition-colors font-mono uppercase">+ Add</button>
            </div>
         </div>

         {/* Bottom Section */}
         <div className="mt-auto space-y-3 pt-4">
            <div className="space-y-2">
               <div className="flex justify-between items-center">
                  <span className="text-[11px] text-muted-foreground font-mono uppercase">Est. Payout</span>
                  <span className="text-[11px] text-emerald-600 font-mono font-medium">--</span>
               </div>
               <div className="flex justify-between items-center">
                  <span className="text-[11px] text-muted-foreground font-mono uppercase">Total Cost</span>
                  <span className="text-[11px] text-foreground font-mono font-medium">--</span>
               </div>
            </div>

            <Button className="w-full bg-foreground text-background hover:bg-foreground/90 font-bold h-10 rounded-none text-sm mt-2 font-mono uppercase">
               Place Order
            </Button>
            
            <p className="text-[9px] text-center text-muted-foreground mt-2 font-mono">
               By trading, you agree to our <span className="underline cursor-pointer hover:text-foreground">Terms</span> & <span className="underline cursor-pointer hover:text-foreground">Privacy</span>
            </p>
         </div>
      </div>
    </div>
  );
}

// --- SUB-PAGES ---

function MarketDiscovery({ onSelectMarket }: { onSelectMarket: () => void }) {
   const [marketType, setMarketType] = useState<'public' | 'bespoke'>('public');
   const [view, setView] = useState<string>('Matches');

   // Reset view when switching market types
   React.useEffect(() => {
      if (marketType === 'public') setView('Matches');
      else setView('Mini Leagues');
   }, [marketType]);

   const getTreemapData = () => {
      if (marketType === 'public') {
         switch(view) {
            case 'Leagues': return [{ name: 'Leagues', children: DATA_LEAGUES }];
            case 'Events': return [{ name: 'Events', children: DATA_EVENTS }];
            case 'Players': return [{ name: 'Players', children: DATA_PLAYERS }];
            case 'Matches': 
            default: return [{ name: 'Matches', children: DATA_MATCHES }];
         }
      } else {
         switch(view) {
            case 'H2H': return [{ name: 'H2H', children: DATA_H2H }];
            case 'Sprints': return [{ name: 'Sprints', children: DATA_SPRINTS }];
            case 'Custom': return [{ name: 'Custom', children: DATA_CUSTOM }];
            case 'Mini Leagues': 
            default: return [{ name: 'Mini Leagues', children: DATA_MINI_LEAGUES }];
         }
      }
   };

   const tabs = marketType === 'public' 
      ? ['Matches', 'Leagues', 'Events', 'Players']
      : ['Mini Leagues', 'H2H', 'Sprints', 'Custom'];

   return (
      <div className="flex flex-col h-full bg-background overflow-hidden">
         {/* Discovery Header */}
         <div className="h-16 border-b border-border flex items-center justify-between px-6 shrink-0 bg-background">
            <div className="flex items-center gap-6">
               <div>
                  <h1 className="text-xl font-bold font-serif text-foreground">Markets</h1>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono mt-1">
                     <span>Global Liquidity: $14.2M</span>
                     <span className="text-foreground">•</span>
                     <span>Active Events: 42</span>
                  </div>
               </div>
               
               {/* Market Type Switcher */}
               <div className="flex bg-secondary/50 p-1 border border-border">
                  <button 
                     onClick={() => setMarketType('public')}
                     className={cn(
                        "px-3 py-1 text-xs font-mono font-bold uppercase transition-all",
                        marketType === 'public' ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                     )}
                  >
                     Public
                  </button>
                  <button 
                     onClick={() => setMarketType('bespoke')}
                     className={cn(
                        "px-3 py-1 text-xs font-mono font-bold uppercase transition-all",
                        marketType === 'bespoke' ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                     )}
                  >
                     Bespoke
                  </button>
               </div>
            </div>
            
            <div className="flex items-center gap-3">
               <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <input className="bg-background border border-border py-2 pl-9 pr-4 text-xs w-64 focus:w-80 transition-all outline-none placeholder:text-muted-foreground font-mono h-9" placeholder="Search markets..." />
               </div>
               <Button variant="outline" size="sm" className="h-9 rounded-none font-mono text-xs uppercase border-border hover:bg-secondary">
                  <Filter className="w-3.5 h-3.5 mr-2" /> Filters
               </Button>
            </div>
         </div>

         {/* Main Content Area */}
         <div className="flex-1 overflow-hidden p-6 flex flex-col">
            
            {/* View Filters */}
            <div className="flex gap-4 mb-6 shrink-0 border-b border-border pb-4">
               {tabs.map((tab) => (
                  <button 
                     key={tab}
                     onClick={() => setView(tab)}
                     className={cn(
                        "text-sm font-bold font-serif px-6 py-2.5 transition-all border uppercase tracking-wider",
                        view === tab 
                           ? "bg-black text-white border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)] translate-x-[-1px] translate-y-[-1px]" 
                           : "bg-white text-black border-black hover:bg-black hover:text-white"
                     )}
                  >
                     {tab}
                  </button>
               ))}
            </div>

            {/* Treemap Visualization */}
            <div className="flex-1 border border-border bg-background relative min-h-0">
               {/* Legend Overlay */}
               <div className="absolute top-4 right-4 z-10 flex gap-2">
                  <div className="flex items-center gap-2 bg-white/90 px-3 py-1.5 border border-black/10 shadow-sm text-[10px] font-mono rounded-sm">
                     <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                     <span className="text-black font-medium tracking-tight">Bullish Volume</span>
                  </div>
                  <div className="flex items-center gap-2 bg-white/90 px-3 py-1.5 border border-black/10 shadow-sm text-[10px] font-mono rounded-sm">
                     <div className="w-2 h-2 bg-rose-500 rounded-full animate-pulse"></div>
                     <span className="text-black font-medium tracking-tight">Bearish Volume</span>
                  </div>
               </div>

               <ResponsiveContainer width="100%" height="100%">
                  <Treemap
                     data={getTreemapData()}
                     dataKey="size"
                     stroke="#fff"
                     fill="#333"
                     content={<CustomizedContent />}
                     onClick={onSelectMarket}
                     isAnimationActive={false}
                  />
               </ResponsiveContainer>
            </div>
         </div>
      </div>
   );
}

function ActiveMarketView({ onBack }: { onBack: () => void }) {
   return (
      <div className="flex flex-col h-full bg-background text-foreground font-mono overflow-hidden transition-colors duration-300">
        
        {/* Top Header Bar */}
        <div className="h-12 border-b border-border flex items-center justify-between px-4 bg-background shrink-0">
           <div className="flex items-center gap-4">
              <button onClick={onBack} className="p-1 hover:bg-secondary border border-transparent hover:border-border transition-colors mr-2">
                 <ArrowLeft className="w-4 h-4 text-muted-foreground" />
              </button>
              <div className="w-8 h-8 bg-secondary/50 flex items-center justify-center border border-border">
                 <img src="https://upload.wikimedia.org/wikipedia/en/8/8e/Seattle_Seahawks_logo.svg" className="w-5 h-5 opacity-90 grayscale" alt="logo" />
              </div>
              <div>
                 <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-foreground font-serif">Seattle vs San Francisco</span>
                    <span className="bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground border border-border font-mono">M</span>
                 </div>
                 <div className="text-xs text-muted-foreground mt-0.5 font-mono">NFL • Super Bowl LIX Winner</div>
              </div>
              <div className="flex gap-1 ml-4 h-7">
                 <button className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 px-3 text-xs font-semibold border border-emerald-500/20 transition-colors font-mono">YES 68.2¢</button>
                 <button className="bg-secondary hover:bg-secondary/80 text-muted-foreground px-3 text-xs font-medium border border-border border-l-0 transition-colors font-mono">NO 32.0¢</button>
              </div>
           </div>

           <div className="flex items-center gap-8 text-[11px] text-muted-foreground font-mono">
              <div className="flex flex-col">
                 <span className="text-[10px] font-medium text-muted-foreground/70 mb-0.5 uppercase">Expires</span>
                 <span className="text-foreground font-medium tabular-nums">18h 24m</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[10px] font-medium text-muted-foreground/70 mb-0.5 uppercase">24h Vol</span>
                 <span className="text-foreground font-medium tabular-nums">$1.1M</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[10px] font-medium text-muted-foreground/70 mb-0.5 uppercase">Open Interest</span>
                 <span className="text-foreground font-medium tabular-nums">$2.4M</span>
              </div>
           </div>

           <div className="flex items-center gap-2">
              <div className="relative">
                 <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-muted-foreground" />
                 <input className="bg-background border border-border py-1.5 pl-8 pr-3 text-xs w-48 focus:w-64 transition-all outline-none placeholder:text-muted-foreground font-mono" placeholder="Search markets" />
              </div>
              <div className="flex gap-1 border-l border-border pl-2 ml-2">
                 <button className="p-1.5 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"><Settings className="w-4 h-4" /></button>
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
                    <div className="flex items-center bg-background p-0.5 border border-border">
                       {["1H", "4H", "1D", "1W"].map((tf, i) => (
                          <button key={tf} className={cn("px-3 py-1 text-[11px] font-medium transition-all font-mono", i === 1 ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}>{tf}</button>
                       ))}
                    </div>
                    <div className="w-px h-4 bg-border" />
                    <div className="flex items-center gap-1">
                       <button className="flex items-center gap-1.5 px-2 py-1 hover:bg-secondary text-muted-foreground hover:text-foreground text-xs font-medium transition-colors font-mono uppercase">
                          <Activity className="w-3.5 h-3.5" />
                          <span>Indicators</span>
                       </button>
                    </div>
                 </div>

                 <div className="flex-1 relative p-2">
                    {/* Price Info Overlay */}
                    <div className="absolute top-4 left-4 z-10">
                       <div className="flex items-baseline gap-3">
                          <span className="text-3xl font-medium text-foreground tabular-nums tracking-tight font-serif">68.2¢</span>
                          <span className="text-sm font-medium text-emerald-600 tabular-nums font-mono">+0.1 (+0.15%)</span>
                       </div>
                       <div className="text-xs text-muted-foreground mt-1 font-mono">Global Market Price (GMP)</div>
                    </div>

                    <ResponsiveContainer width="100%" height="100%">
                       <LineChart data={CHART_DATA}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.4} />
                          <XAxis dataKey="time" hide />
                          <YAxis 
                             domain={[0, 100]} 
                             orientation="right" 
                             tick={{fontSize: 11, fill: 'hsl(var(--muted-foreground))', fontFamily: 'var(--font-mono)'}} 
                             axisLine={false} 
                             tickLine={false}
                             width={45}
                             tickFormatter={(value) => `${value}¢`}
                          />
                          <Tooltip 
                             contentStyle={{
                                background: 'hsl(var(--background))', 
                                border: '1px solid hsl(var(--border))', 
                                borderRadius: '0px',
                                fontSize: '11px',
                                fontFamily: 'var(--font-mono)'
                             }}
                             labelStyle={{ display: 'none' }}
                          />
                          
                          {/* YES Line (Green) */}
                          <Line 
                             type="monotone" 
                             dataKey="yesPrice" 
                             stroke="hsl(var(--foreground))" 
                             strokeWidth={1.5} 
                             dot={false}
                             name="Yes"
                          />
                          
                          {/* NO Line (Red/Grey) */}
                          <Line 
                             type="monotone" 
                             dataKey="noPrice" 
                             stroke="hsl(var(--muted-foreground))" 
                             strokeWidth={1.5} 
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
                          "py-3 text-xs font-medium transition-colors border-b-2 font-mono uppercase tracking-wide",
                          i === 2 ? "text-foreground border-foreground" : "text-muted-foreground border-transparent hover:text-foreground"
                       )}>
                          {tab}
                       </button>
                    ))}
                 </div>
                 
                 {/* Toolbar */}
                 <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-secondary/10">
                    <div className="flex gap-6 text-xs text-muted-foreground font-mono">
                       <span>Total Volume: <span className="text-foreground font-medium tabular-nums">113.5K</span></span>
                       <span>Avg Size: <span className="text-foreground font-medium tabular-nums">$54</span></span>
                    </div>
                 </div>

                 {/* Table */}
                 <div className="flex-1 overflow-auto">
                    <table className="w-full text-left">
                       <thead className="text-xs text-muted-foreground bg-secondary/20 sticky top-0 z-10 font-mono uppercase">
                          <tr>
                             <th className="font-medium pl-4 border-r border-border">Outcome</th>
                             <th className="font-medium border-r border-border">Type</th>
                             <th className="font-medium border-r border-border">Price</th>
                             <th className="font-medium border-r border-border">Amount</th>
                             <th className="font-medium border-r border-border">Total</th>
                             <th className="font-medium border-r border-border">Time</th>
                             <th className="font-medium text-right pr-4">Trader</th>
                          </tr>
                       </thead>
                       <tbody className="text-xs font-mono">
                          {RECENT_TRADES.map((trade, i) => (
                             <tr key={i} className="hover:bg-secondary/10 border-border/50">
                                <td className="pl-4 font-medium text-foreground border-r border-border">{trade.outcome}</td>
                                <td className={cn("font-medium border-r border-border", trade.type === 'BUY' ? "text-emerald-600" : "text-rose-600")}>{trade.type}</td>
                                <td className="tabular-nums text-foreground border-r border-border">{trade.price}</td>
                                <td className="tabular-nums text-muted-foreground border-r border-border">{trade.amount}</td>
                                <td className="tabular-nums text-foreground border-r border-border">{trade.total}</td>
                                <td className="text-muted-foreground border-r border-border">{trade.age}</td>
                                <td className="text-right pr-4 text-foreground hover:underline cursor-pointer font-mono text-[10px]">{trade.trader}</td>
                             </tr>
                          ))}
                       </tbody>
                    </table>
                 </div>
              </div>
           </div>

           {/* Right Section (Order Book + Ticket) */}
           <div className="flex shrink-0 border-l border-border w-[320px] bg-background">
               <div className="flex flex-col w-full h-full">
                  <div className="h-1/2 flex flex-col border-b border-border min-h-0">
                     <OrderBook />
                  </div>
                  <div className="h-1/2 flex flex-col min-h-0">
                     <TradeTicket />
                  </div>
               </div>
           </div>
        </div>
        
        {/* Status Bar */}
        <div className="h-7 border-t border-border bg-background flex items-center justify-between px-4 text-[10px] text-muted-foreground select-none font-mono">
           <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
              <span className="font-medium text-emerald-600">Operational</span>
           </div>
           <div className="flex items-center gap-4 tabular-nums">
              <span>Gas: 12 Gwei</span>
              <span>ETH: $2,450.20</span>
              <span className="text-muted-foreground/50">v2.4.0</span>
           </div>
        </div>
      </div>
   );
}

export default function Markets() {
  const [activeMarket, setActiveMarket] = useState(false);

  return (
    <TerminalLayout>
      {activeMarket ? (
         <ActiveMarketView onBack={() => setActiveMarket(false)} />
      ) : (
         <MarketDiscovery onSelectMarket={() => setActiveMarket(true)} />
      )}
    </TerminalLayout>
  );
}
