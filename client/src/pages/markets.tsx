import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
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

const greenColors = ["#10b981", "#059669", "#34d399", "#6ee7b7"];
const redColors = ["#f43f5e", "#fb7185"];

function getColorFromChangePct(changePct: string): string {
  const val = parseFloat(changePct);
  if (val >= 0) {
    return greenColors[Math.floor(Math.random() * greenColors.length)];
  }
  return redColors[Math.floor(Math.random() * redColors.length)];
}

const CATEGORY_TABS = [
  { label: "All", category: "all" },
  { label: "Football", category: "football" },
  { label: "Basketball", category: "basketball" },
  { label: "NFL", category: "american_football" },
  { label: "Hockey", category: "hockey" },
  { label: "Combat", category: "combat" },
  { label: "Motorsport", category: "motorsport" },
];

function formatVolumeDisplay(vol: number): string {
  if (vol >= 1_000_000) return `$${(vol / 1_000_000).toFixed(1)}M`;
  if (vol >= 1_000) return `$${(vol / 1_000).toFixed(0)}K`;
  return `$${vol.toFixed(0)}`;
}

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
                    {value >= 1000000 ? `$${(value / 1000000).toFixed(1)}M` : value >= 1000 ? `$${(value / 1000).toFixed(0)}K` : `$${value}`}
                 </span>
              </div>
           </div>
        </foreignObject>
      ) : null}
    </g>
  );
};


function OrderBook({ marketId }: { marketId?: string }) {
  const { data: allOrders = [] } = useQuery<any[]>({
    queryKey: ["/api/markets/" + marketId + "/orders"],
    enabled: !!marketId,
  });

  const bids = marketId
    ? allOrders
        .filter((o: any) => o.side === "bid")
        .sort((a: any, b: any) => b.price - a.price)
    : [];

  const asks = marketId
    ? allOrders
        .filter((o: any) => o.side === "ask")
        .sort((a: any, b: any) => a.price - b.price)
    : [];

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
        {asks.slice().reverse().map((row: any, i: number) => (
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
        {bids.map((row: any, i: number) => (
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
  const [orderType, setOrderType] = useState<'market' | 'limit' | 'pro'>('market');
  const [amount, setAmount] = useState(0);
  const { toast } = useToast();
  
  return (
    <div className="flex-1 bg-background flex flex-col h-full font-mono border-l border-border shrink-0">
      {/* Top Tabs */}
      <div className="grid grid-cols-2 border-b border-border">
         <button 
            data-testid="button-buy-tab"
            onClick={() => setSide('yes')}
            className={cn("py-3 text-xs font-semibold font-mono uppercase transition-colors", side === 'yes' ? "text-foreground bg-secondary/30 border-t-2 border-foreground" : "text-muted-foreground hover:text-foreground border-t-2 border-transparent")}
         >Buy [Y]</button>
         <button 
            data-testid="button-sell-tab"
            onClick={() => setSide('no')}
            className={cn("py-3 text-xs font-semibold font-mono uppercase transition-colors", side === 'no' ? "text-foreground bg-secondary/30 border-t-2 border-foreground" : "text-muted-foreground hover:text-foreground border-t-2 border-transparent")}
         >Sell [Y]</button>
      </div>

      <div className="p-4 flex flex-col h-full overflow-y-auto">
         {/* Order Type Tabs */}
         <div className="flex gap-6 border-b border-border pb-2 mb-4">
            {(["market", "limit", "pro"] as const).map(type => (
               <button 
                  key={type}
                  data-testid={`button-order-${type}`}
                  onClick={() => setOrderType(type)}
                  className={cn(
                     "text-xs font-medium pb-2 -mb-2.5 transition-colors font-mono uppercase",
                     type === 'pro' ? "flex items-center gap-1" : "",
                     orderType === type ? "font-semibold text-foreground border-b-2 border-foreground" : "text-muted-foreground hover:text-foreground border-b-2 border-transparent"
                  )}
               >
                  {type} {type === 'pro' && <ChevronDown className="w-3 h-3"/>}
               </button>
            ))}
         </div>

         {/* Inputs */}
         <div className="space-y-4">
            <div className="space-y-1.5">
               <div className="flex justify-between text-[11px] text-muted-foreground font-medium font-mono uppercase">
                  <span>Shares</span>
                  <span>Bal: <span className="text-foreground">$2,450.20</span></span>
               </div>
               <div className="bg-background border border-border px-3 py-2.5 flex justify-between items-center hover:border-foreground transition-colors cursor-text group">
                  <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors font-mono">{amount > 0 ? amount : "--"} {side === 'yes' ? 'Yes' : 'No'}</span>
                  <span className="text-sm text-foreground font-mono">${amount}</span>
               </div>
            </div>
            
            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-4 gap-2">
               {[10, 50, 200, 1000].map(amt => (
                  <button 
                     key={amt} 
                     data-testid={`button-amount-${amt}`}
                     onClick={() => setAmount(prev => prev + amt)}
                     className="bg-background hover:bg-secondary border border-border py-1.5 text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors font-mono"
                  >
                     +${amt}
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

            <Button 
               data-testid="button-place-order"
               className="w-full bg-foreground text-background hover:bg-foreground/90 font-bold h-10 rounded-none text-sm mt-2 font-mono uppercase"
               onClick={() => {
                  if (amount <= 0) {
                     toast({ title: "Enter an amount", description: "Select a trade amount before placing an order." });
                     return;
                  }
                  toast({ title: "Order Submitted", description: `${side === 'yes' ? 'Buy' : 'Sell'} ${orderType} order for $${amount} placed.` });
                  setAmount(0);
               }}
            >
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

function MarketDiscovery({ onSelectMarket }: { onSelectMarket: (id: string) => void }) {
   const [activeCategory, setActiveCategory] = useState<string>('all');
   const [searchTerm, setSearchTerm] = useState('');
   const { data: markets = [], isLoading } = useQuery<any[]>({ queryKey: ["/api/markets"] });

   const totalVolume = markets.reduce((sum: number, m: any) => sum + (m.volume || 0), 0);
   const activeCount = markets.filter((m: any) => m.status === 'active').length;

   const getTreemapData = () => {
      const filtered = markets
        .filter((m: any) => activeCategory === 'all' || m.category === activeCategory)
        .filter((m: any) => !searchTerm || m.name.toLowerCase().includes(searchTerm.toLowerCase()))
        .map((m: any) => ({
          name: m.name,
          size: m.volume || 1,
          color: getColorFromChangePct(m.change_pct || "+0%"),
          change: m.change_pct,
          id: m.id,
        }));
      return [{ name: activeCategory, children: filtered }];
   };

   return (
      <div className="flex flex-col h-full bg-background overflow-hidden">
         {/* Discovery Header */}
         <div className="h-16 border-b border-border flex items-center justify-between px-6 shrink-0 bg-background">
            <div className="flex items-center gap-6">
               <div>
                  <h1 className="text-xl font-bold font-serif text-foreground">Markets</h1>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono mt-1">
                     <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                     <span>Live from Polymarket</span>
                     <span className="text-foreground">•</span>
                     <span>Total Volume: {formatVolumeDisplay(totalVolume)}</span>
                     <span className="text-foreground">•</span>
                     <span>Active Markets: {activeCount}</span>
                  </div>
               </div>
            </div>
            
            <div className="flex items-center gap-3">
               <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <input 
                     data-testid="input-search-markets"
                     className="bg-background border border-border py-2 pl-9 pr-4 text-xs w-64 focus:w-80 transition-all outline-none placeholder:text-muted-foreground font-mono h-9" 
                     placeholder="Search markets..." 
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                  />
               </div>
               <Button variant="outline" size="sm" className="h-9 rounded-none font-mono text-xs uppercase border-border hover:bg-secondary">
                  <Filter className="w-3.5 h-3.5 mr-2" /> Filters
               </Button>
            </div>
         </div>

         {/* Main Content Area */}
         <div className="flex-1 overflow-hidden p-6 flex flex-col">
            
            {/* View Filters */}
            <div className="flex gap-3 mb-6 shrink-0 border-b border-border pb-4 flex-wrap">
               {CATEGORY_TABS.map((tab) => (
                  <button 
                     key={tab.category}
                     data-testid={`button-category-${tab.category}`}
                     onClick={() => setActiveCategory(tab.category)}
                     className={cn(
                        "text-sm font-bold font-serif px-5 py-2.5 transition-all border uppercase tracking-wider",
                        activeCategory === tab.category 
                           ? "bg-black text-white border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)] translate-x-[-1px] translate-y-[-1px]" 
                           : "bg-white text-black border-black hover:bg-black hover:text-white"
                     )}
                  >
                     {tab.label}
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

               {isLoading ? (
                  <div className="flex items-center justify-center h-full">
                     <div className="text-muted-foreground font-mono text-sm animate-pulse">Loading live markets from Polymarket...</div>
                  </div>
               ) : getTreemapData()[0].children.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                     <div className="text-muted-foreground font-mono text-sm">No markets found for this category</div>
                  </div>
               ) : (
               <ResponsiveContainer width="100%" height="100%">
                  <Treemap
                     data={getTreemapData()}
                     dataKey="size"
                     stroke="#fff"
                     fill="#333"
                     content={<CustomizedContent />}
                     onClick={(e: any) => {
                       if (e && e.id) {
                         onSelectMarket(e.id);
                       }
                     }}
                     isAnimationActive={false}
                  />
               </ResponsiveContainer>
               )}
            </div>
         </div>
      </div>
   );
}

function ActiveMarketView({ onBack, marketId }: { onBack: () => void; marketId: string | null }) {
   const [timeframe, setTimeframe] = useState("4H");
   const [bottomTab, setBottomTab] = useState("Trade History");
   const { data: market } = useQuery<any>({
     queryKey: ["/api/markets/" + marketId],
     enabled: !!marketId,
   });

   const { data: trades = [] } = useQuery<any[]>({
     queryKey: ["/api/trades"],
   });

   return (
      <div className="flex flex-col h-full bg-background text-foreground font-mono overflow-hidden transition-colors duration-300">
        
        {/* Top Header Bar */}
        <div className="h-12 border-b border-border flex items-center justify-between px-4 bg-background shrink-0">
           <div className="flex items-center gap-4">
              <button onClick={onBack} className="p-1 hover:bg-secondary border border-transparent hover:border-border transition-colors mr-2">
                 <ArrowLeft className="w-4 h-4 text-muted-foreground" />
              </button>
              {market?.icon && (
              <div className="w-8 h-8 bg-secondary/50 flex items-center justify-center border border-border overflow-hidden">
                 <img src={market.icon} className="w-5 h-5 object-contain" alt="market icon" />
              </div>
              )}
              <div>
                 <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-foreground font-serif">{market?.name || "Loading..."}</span>
                    <span className="bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground border border-border font-mono uppercase">{market?.category?.substring(0, 3) || "PM"}</span>
                 </div>
                 <div className="text-xs text-muted-foreground mt-0.5 font-mono">{market?.event_title || "Polymarket"} • {market?.subcategory?.split(', ').slice(0, 2).join(' • ') || ""}</div>
              </div>
              <div className="flex gap-1 ml-4 h-7">
                 <button className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 px-3 text-xs font-semibold border border-emerald-500/20 transition-colors font-mono">YES {market ? `${market.yes_price}¢` : "--"}</button>
                 <button className="bg-secondary hover:bg-secondary/80 text-muted-foreground px-3 text-xs font-medium border border-border border-l-0 transition-colors font-mono">NO {market ? `${market.no_price}¢` : "--"}</button>
              </div>
           </div>

           <div className="flex items-center gap-8 text-[11px] text-muted-foreground font-mono">
              <div className="flex flex-col">
                 <span className="text-[10px] font-medium text-muted-foreground/70 mb-0.5 uppercase">End Date</span>
                 <span className="text-foreground font-medium tabular-nums">{market?.end_date || "--"}</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[10px] font-medium text-muted-foreground/70 mb-0.5 uppercase">Total Vol</span>
                 <span className="text-foreground font-medium tabular-nums">{market ? formatVolumeDisplay(market.volume) : "--"}</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[10px] font-medium text-muted-foreground/70 mb-0.5 uppercase">Change</span>
                 <span className={cn("font-medium tabular-nums", market?.change_pct?.startsWith('+') ? "text-emerald-500" : "text-rose-500")}>{market?.change_pct || "--"}</span>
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
                       {["1H", "4H", "1D", "1W"].map((tf) => (
                          <button 
                             key={tf} 
                             data-testid={`button-timeframe-${tf}`}
                             onClick={() => setTimeframe(tf)}
                             className={cn("px-3 py-1 text-[11px] font-medium transition-all font-mono", timeframe === tf ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
                          >{tf}</button>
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
                    {["Positions", "Active Orders", "Trade History", "Fills"].map((tab) => (
                       <button 
                          key={tab} 
                          data-testid={`button-tab-${tab.toLowerCase().replace(/\s/g, '-')}`}
                          onClick={() => setBottomTab(tab)}
                          className={cn(
                             "py-3 text-xs font-medium transition-colors border-b-2 font-mono uppercase tracking-wide",
                             bottomTab === tab ? "text-foreground border-foreground" : "text-muted-foreground border-transparent hover:text-foreground"
                          )}
                       >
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
                          {trades.map((trade: any, i: number) => (
                             <tr key={i} className="hover:bg-secondary/10 border-border/50">
                                <td className="pl-4 font-medium text-foreground border-r border-border">{trade.side === "yes" ? "YES" : "NO"}</td>
                                <td className={cn("font-medium border-r border-border", trade.type === 'BUY' ? "text-emerald-600" : "text-rose-600")}>{trade.type}</td>
                                <td className="tabular-nums text-foreground border-r border-border">{trade.price.toFixed(1)}¢</td>
                                <td className="tabular-nums text-muted-foreground border-r border-border">{trade.amount}</td>
                                <td className="tabular-nums text-foreground border-r border-border">${trade.total.toFixed(2)}</td>
                                <td className="text-muted-foreground border-r border-border">--</td>
                                <td className="text-right pr-4 text-foreground hover:underline cursor-pointer font-mono text-[10px]">{trade.user_id?.slice(0, 8) || "--"}</td>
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
                     <OrderBook marketId={marketId || undefined} />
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
  const [activeMarket, setActiveMarket] = useState<string | null>(null);

  return (
    <TerminalLayout>
      {activeMarket ? (
         <ActiveMarketView onBack={() => setActiveMarket(null)} marketId={activeMarket} />
      ) : (
         <MarketDiscovery onSelectMarket={(id: string) => setActiveMarket(id)} />
      )}
    </TerminalLayout>
  );
}
