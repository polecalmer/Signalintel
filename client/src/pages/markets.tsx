import React, { useState, useRef, useCallback } from "react";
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
  Globe,
  Zap,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Line, LineChart, ReferenceLine, Treemap } from "recharts";

function formatPriceHistoryLabel(timestamp: number, timeframe: string): string {
  const date = new Date(timestamp * 1000);
  if (timeframe === "1H" || timeframe === "4H" || timeframe === "1D") {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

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
  { label: "EPL", category: "epl" },
  { label: "UCL", category: "ucl" },
  { label: "La Liga", category: "laliga" },
  { label: "Serie A", category: "seriea" },
  { label: "Bundesliga", category: "bundesliga" },
  { label: "World Cup", category: "worldcup" },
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
        className="transition-colors fill-secondary/60 hover:fill-secondary stroke-border dark:fill-secondary/40 dark:hover:fill-secondary/70"
        style={{
          ...(depth < 2 ? { fill: "transparent" } : {}),
          strokeWidth: 1.5,
          strokeOpacity: 1,
        }}
      />
      
      {depth === 2 && width > 50 && height > 40 ? (
        <foreignObject x={x} y={y} width={width} height={height} style={{ pointerEvents: 'none' }}>
           <div className="w-full h-full p-3 flex flex-col justify-between select-none">
              <span className="text-[11px] font-serif font-bold leading-tight text-foreground w-full tracking-wide break-words line-clamp-3">
                 {props.displayName || name}
              </span>
              <div className="flex justify-between items-end">
                 <span className="text-[10px] font-mono text-muted-foreground font-medium">
                    {value > 1 ? (value >= 1000000 ? `$${(value / 1000000).toFixed(1)}M` : value >= 1000 ? `$${(value / 1000).toFixed(0)}K` : `$${value}`) : ''}
                 </span>
                 {props.yes_price != null && (
                    <span className="text-[10px] font-mono font-bold text-emerald-500">
                       {props.yes_price}% YES
                    </span>
                 )}
              </div>
           </div>
        </foreignObject>
      ) : null}
    </g>
  );
};


function MarketInfoPanel({ market }: { market: any }) {
  if (!market) return null;

  const yesPercent = market.yes_price || 50;
  const noPercent = market.no_price || 50;

  return (
    <div className="flex flex-col h-full bg-background border-b border-border w-full shrink-0 font-mono text-[10px] overflow-y-auto">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <span className="text-muted-foreground font-semibold font-mono uppercase tracking-wider">Market Info</span>
      </div>

      <div className="flex px-3 py-3 gap-1 mb-1">
         <div className="h-2 flex-1 bg-secondary rounded-none overflow-hidden border border-border">
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${yesPercent}%` }} />
         </div>
         <div className="h-2 flex-1 bg-secondary rounded-none overflow-hidden flex justify-end border border-border">
            <div className="h-full bg-rose-500 transition-all" style={{ width: `${noPercent}%` }} />
         </div>
      </div>
      <div className="flex justify-between px-3 text-[9px] text-muted-foreground font-medium mb-3 font-mono">
         <span className="text-emerald-500">Yes {yesPercent}%</span>
         <span className="text-rose-500">{noPercent}% No</span>
      </div>

      <div className="px-3 space-y-3">
        <div className="flex justify-between items-center py-1.5 border-b border-border/50">
          <span className="text-muted-foreground uppercase text-[9px]">Volume</span>
          <span className="text-foreground font-medium">{formatVolumeDisplay(market.volume || 0)}</span>
        </div>
        <div className="flex justify-between items-center py-1.5 border-b border-border/50">
          <span className="text-muted-foreground uppercase text-[9px]">24h Change</span>
          <span className={cn("font-medium", market.change_pct?.startsWith('+') ? "text-emerald-500" : "text-rose-500")}>{market.change_pct || "--"}</span>
        </div>
        <div className="flex justify-between items-center py-1.5 border-b border-border/50">
          <span className="text-muted-foreground uppercase text-[9px]">End Date</span>
          <span className="text-foreground font-medium">{market.end_date || "--"}</span>
        </div>
        <div className="flex justify-between items-center py-1.5 border-b border-border/50">
          <span className="text-muted-foreground uppercase text-[9px]">Category</span>
          <span className="text-foreground font-medium uppercase">{market.category || "--"}</span>
        </div>
        <div className="flex justify-between items-center py-1.5 border-b border-border/50">
          <span className="text-muted-foreground uppercase text-[9px]">Event</span>
          <span className="text-foreground font-medium text-right max-w-[60%] truncate">{market.event_title || "--"}</span>
        </div>

        {market.slug && (
          <a 
            data-testid="link-polymarket"
            href={`https://polymarket.com/event/${market.event_slug}/${market.slug}`}
            target="_blank"
            rel="noopener noreferrer"
            className="block w-full text-center py-2 mt-2 border border-border text-[10px] text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors uppercase tracking-wider"
          >
            View on Polymarket
          </a>
        )}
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
               <button className="text-[10px] bg-secondary hover:bg-secondary/80 px-2 py-1 text-foreground border border-border transition-colors font-mono uppercase" onClick={() => { toast({ title: "Take Profit / Stop Loss", description: "Automated exit conditions require a connected trading account." }); }}>+ Add</button>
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
   const { toast } = useToast();
   const [activeCategory, setActiveCategory] = useState<string>('all');
   const [searchTerm, setSearchTerm] = useState('');
   const [nameFilter, setNameFilter] = useState<string | null>(null);
   const { data: markets = [], isLoading } = useQuery<any[]>({ queryKey: ["/api/markets"] });

   const totalVolume = markets.reduce((sum: number, m: any) => sum + (m.volume || 0), 0);
   const activeCount = markets.filter((m: any) => m.status === 'active').length;

   const relatedMarkets = nameFilter ? markets.filter((m: any) => {
      const nf = nameFilter.toLowerCase();
      const name = (m.name || '').toLowerCase();
      const eventTitle = (m.event_title || '').toLowerCase();
      const desc = (m.description || '').toLowerCase();
      return name === nf || name.includes(nf) || eventTitle.includes(nf) || desc.includes(nf);
   }) : [];

   const getTreemapData = () => {
      const filtered = markets
        .filter((m: any) => activeCategory === 'all' || m.category === activeCategory)
        .filter((m: any) => !searchTerm || m.name.toLowerCase().includes(searchTerm.toLowerCase()));

      const genericNames = new Set(["o/u 0.5", "o/u 1.5", "o/u 2.5", "o/u 3.5", "o/u 4.5", "o/u 5.5", "both teams to score", "draw", "yes", "no"]);

      const grouped = new Map<string, { name: string; size: number; change: string; id: string; event_title: string; yes_price: number }>();
      for (const m of filtered) {
        const nameLower = (m.name || '').toLowerCase();
        const isGeneric = genericNames.has(nameLower);
        const key = isGeneric ? `${nameLower}::${(m.event_title || '').toLowerCase()}` : nameLower;
        const displayName = isGeneric ? `${m.event_title}: ${m.name}` : m.name;

        const existing = grouped.get(key);
        if (existing) {
          existing.size += (m.volume || 1);
          if ((m.volume || 0) > existing.size / 2) {
            existing.id = m.id;
            existing.change = m.change_pct || "+0%";
            existing.yes_price = m.yes_price;
          }
        } else {
          grouped.set(key, {
            name: displayName,
            size: m.volume || 1,
            change: m.change_pct || "+0%",
            id: m.id,
            event_title: m.event_title,
            yes_price: m.yes_price,
          });
        }
      }

      const children = Array.from(grouped.values()).map((g, idx) => ({
        name: `${g.id}_${idx}`,
        displayName: g.name,
        size: g.size,
        color: getColorFromChangePct(g.change),
        change: g.change,
        id: g.id,
        event_title: g.event_title,
        yes_price: g.yes_price,
      }));

      return [{ name: activeCategory, children }];
   };

   const getDrilledTreemapData = () => {
      const filtered = relatedMarkets.map((m: any, idx: number) => {
         const nf = (nameFilter || '').toLowerCase();
         const nameLower = (m.name || '').toLowerCase();
         const nameContainsFilter = nameLower.includes(nf) || nameLower.includes(nf.replace(/ /g, ''));
         const eventTitle = (m.event_title || '').trim();
         let displayName = m.name;
         if (nameContainsFilter && eventTitle) {
            displayName = `${eventTitle}: ${m.name}`;
         }
         return {
            name: `${m.id}_${idx}`,
            displayName: displayName,
            size: 1,
            color: getColorFromChangePct(m.change_pct || "+0%"),
            change: m.change_pct,
            id: m.id,
            event_title: m.event_title,
            yes_price: m.yes_price,
         };
      });
      return [{ name: nameFilter || 'filtered', children: filtered }];
   };

   const handleTreemapClick = (e: any) => {
      if (!e || !e.id) return;
      const clickedMarket = markets.find((m: any) => m.id === e.id);
      if (clickedMarket?.name) {
         setActiveCategory('all');
         setNameFilter(clickedMarket.name);
      }
   };

   const handleDrilledClick = (e: any) => {
      if (!e || !e.id) return;
      onSelectMarket(e.id);
   };

   return (
      <div className="flex flex-col h-full bg-background overflow-hidden">
         {/* Discovery Header */}
         <div className="border-b border-border shrink-0 bg-background px-3 sm:px-6 py-3 sm:py-0 sm:h-16 sm:flex sm:items-center sm:justify-between space-y-2 sm:space-y-0">
            <div className="flex items-center gap-4 sm:gap-6">
               <div>
                  <h1 className="text-lg sm:text-xl font-bold font-serif text-foreground">Soccer Markets</h1>
                  <div className="flex items-center gap-2 text-[10px] sm:text-xs text-muted-foreground font-mono mt-0.5 sm:mt-1 flex-wrap">
                     <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                     <span>Live from Polymarket</span>
                     <span className="text-foreground">•</span>
                     <span>Vol: {formatVolumeDisplay(totalVolume)}</span>
                     <span className="text-foreground">•</span>
                     <span>{activeCount} Active</span>
                  </div>
               </div>
            </div>
            
            <div className="flex items-center gap-2 sm:gap-3">
               <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-muted-foreground" />
                  <input 
                     data-testid="input-search-markets"
                     className="bg-background border border-border py-2 pl-9 pr-4 text-xs w-full sm:w-64 sm:focus:w-80 transition-all outline-none placeholder:text-muted-foreground font-mono h-9" 
                     placeholder="Search markets..." 
                     value={searchTerm}
                     onChange={(e) => setSearchTerm(e.target.value)}
                  />
               </div>
               <Button variant="outline" size="sm" className="h-9 rounded-none font-mono text-xs uppercase border-border hover:bg-secondary shrink-0" onClick={() => { toast({ title: "Market Filters", description: "Advanced filtering by volume, category, and date range will be available in a future update." }); }}>
                  <Filter className="w-3.5 h-3.5 sm:mr-2" /> <span className="hidden sm:inline">Filters</span>
               </Button>
            </div>
         </div>

         {/* Main Content Area */}
         <div className="flex-1 overflow-auto p-3 sm:p-6 flex flex-col">
            
            {/* View Filters */}
            <div className="flex gap-2 sm:gap-3 mb-4 sm:mb-6 shrink-0 border-b border-border pb-3 sm:pb-4 overflow-x-auto no-scrollbar">
               {CATEGORY_TABS.map((tab) => (
                  <button 
                     key={tab.category}
                     data-testid={`button-category-${tab.category}`}
                     onClick={() => { setActiveCategory(tab.category); setNameFilter(null); }}
                     className={cn(
                        "text-xs sm:text-sm font-bold font-serif px-3 sm:px-5 py-2 sm:py-2.5 transition-all border uppercase tracking-wider whitespace-nowrap shrink-0",
                        activeCategory === tab.category && !nameFilter
                           ? "bg-black text-white border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)] translate-x-[-1px] translate-y-[-1px]" 
                           : "bg-white text-black border-black hover:bg-black hover:text-white"
                     )}
                  >
                     {tab.label}
                  </button>
               ))}
            </div>

            {/* Drilled-down breadcrumb */}
            {nameFilter && (
               <div className="flex items-center gap-4 mb-4 shrink-0">
                  <button 
                     data-testid="button-clear-name-filter"
                     onClick={() => setNameFilter(null)}
                     className="flex items-center gap-1.5 text-xs font-mono uppercase text-muted-foreground hover:text-foreground transition-colors border border-border px-3 py-1.5 hover:bg-secondary"
                  >
                     <ArrowLeft className="w-3 h-3" /> All Markets
                  </button>
                  <div>
                     <span className="text-lg font-bold font-serif text-foreground">{nameFilter}</span>
                     <span className="text-[10px] text-muted-foreground font-mono ml-3">
                        {relatedMarkets.length} prop market{relatedMarkets.length !== 1 ? 's' : ''} · Click to trade
                     </span>
                  </div>
               </div>
            )}

            {/* Treemap */}
            <div className="flex-1 border border-border bg-background relative min-h-[250px] sm:min-h-[400px]">

               {isLoading ? (
                  <div className="flex items-center justify-center h-full">
                     <div className="text-muted-foreground font-mono text-sm animate-pulse">Loading live markets from Polymarket...</div>
                  </div>
               ) : (nameFilter ? getDrilledTreemapData() : getTreemapData())[0].children.length === 0 ? (
                  <div className="flex items-center justify-center h-full">
                     <div className="text-muted-foreground font-mono text-sm">No markets found{nameFilter ? ` for ${nameFilter}` : ' for this category'}</div>
                  </div>
               ) : (
               <ResponsiveContainer width="100%" height="100%">
                  <Treemap
                     data={nameFilter ? getDrilledTreemapData() : getTreemapData()}
                     dataKey="size"
                     stroke="none"
                     fill="none"
                     content={<CustomizedContent />}
                     onClick={nameFilter ? handleDrilledClick : handleTreemapClick}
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
   const { toast } = useToast();
   const [timeframe, setTimeframe] = useState("1W");
   const [chartMode, setChartMode] = useState<"YES" | "NO">("YES");
   const [bottomTab, setBottomTab] = useState("Description");
   const [analysis, setAnalysis] = useState("");
   const [analysisLoading, setAnalysisLoading] = useState(false);
   const [analysisGenerated, setAnalysisGenerated] = useState(false);
   const analysisRef = useRef<HTMLDivElement>(null);

   const generateAnalysis = useCallback(async () => {
     if (!marketId || analysisLoading) return;
     setAnalysis("");
     setAnalysisLoading(true);
     setAnalysisGenerated(false);

     try {
       const res = await fetch(`/api/markets/${marketId}/analysis`, { method: "POST" });
       if (!res.ok) throw new Error("Failed to generate analysis");

       const reader = res.body?.getReader();
       if (!reader) throw new Error("No response stream");

       const decoder = new TextDecoder();
       let buffer = "";

       while (true) {
         const { done, value } = await reader.read();
         if (done) break;
         buffer += decoder.decode(value, { stream: true });

         const lines = buffer.split("\n");
         buffer = lines.pop() || "";

         for (const line of lines) {
           if (!line.startsWith("data: ")) continue;
           try {
             const event = JSON.parse(line.slice(6));
             if (event.type === "chunk") {
               setAnalysis(prev => prev + event.text);
               if (analysisRef.current) {
                 analysisRef.current.scrollTop = analysisRef.current.scrollHeight;
               }
             } else if (event.type === "done") {
               setAnalysisGenerated(true);
             } else if (event.type === "error") {
               setAnalysis(prev => prev + "\n\n[Error: " + event.error + "]");
             }
           } catch {}
         }
       }
     } catch (err: any) {
       setAnalysis("Failed to generate analysis. Please try again.");
     } finally {
       setAnalysisLoading(false);
     }
   }, [marketId, analysisLoading]);

   const { data: market } = useQuery<any>({
     queryKey: ["/api/markets/" + marketId],
     enabled: !!marketId,
   });

   const { data: rawPriceHistory = [], isLoading: isChartLoading } = useQuery<Array<{ t: number; p: number }>>({
     queryKey: [`/api/markets/${marketId}/price-history`, { interval: timeframe }],
     queryFn: async () => {
       const res = await fetch(`/api/markets/${marketId}/price-history?interval=${timeframe}`);
       if (!res.ok) return [];
       return res.json();
     },
     enabled: !!marketId,
     staleTime: 2 * 60 * 1000,
   });

   const chartData = React.useMemo(() => {
     if (!rawPriceHistory.length) return [];
     return rawPriceHistory.map((point, i) => {
       const price = chartMode === "YES" 
         ? Math.round(point.p * 100 * 10) / 10
         : Math.round((1 - point.p) * 100 * 10) / 10;
       return {
         time: i,
         label: formatPriceHistoryLabel(point.t, timeframe),
         price,
       };
     });
   }, [rawPriceHistory, chartMode, timeframe]);

   const yesPrice = market?.yes_price || 0;
   const noPrice = market?.no_price || 0;
   const currentPrice = chartMode === "YES" ? yesPrice : noPrice;
   const changePct = market?.change_pct || "+0%";
   const changeVal = parseFloat(changePct.replace('%', '')) || 0;
   const isPositive = chartMode === "YES" ? changeVal >= 0 : changeVal <= 0;

   return (
      <div className="flex flex-col h-full bg-background text-foreground font-mono overflow-hidden transition-colors duration-300">
        
        {/* Top Header Bar */}
        <div className="border-b border-border bg-background shrink-0 px-3 sm:px-4 py-2 sm:py-0 sm:h-12 sm:flex sm:items-center sm:justify-between">
           <div className="flex items-center gap-2 sm:gap-4 min-w-0">
              <button data-testid="button-back" onClick={onBack} className="p-1 hover:bg-secondary border border-transparent hover:border-border transition-colors shrink-0">
                 <ArrowLeft className="w-4 h-4 text-muted-foreground" />
              </button>
              {market?.icon && (
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-secondary/50 flex items-center justify-center border border-border overflow-hidden shrink-0">
                 <img src={market.icon} className="w-4 h-4 sm:w-5 sm:h-5 object-contain" alt="market icon" />
              </div>
              )}
              <div className="min-w-0 flex-1">
                 <div className="flex items-center gap-2">
                    <span className="font-medium text-xs sm:text-sm text-foreground font-serif truncate">{market?.name || "Loading..."}</span>
                    <span className="bg-secondary px-1 sm:px-1.5 py-0.5 text-[9px] sm:text-[10px] text-muted-foreground border border-border font-mono uppercase shrink-0">{market?.category || "..."}</span>
                 </div>
                 <div className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 font-mono truncate">{market?.event_title || "Loading..."}</div>
              </div>
              <div className="flex gap-1 shrink-0 h-7">
                 <button className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 px-2 sm:px-3 text-[10px] sm:text-xs font-semibold border border-emerald-500/20 transition-colors font-mono">YES {market ? `${market.yes_price}%` : "--"}</button>
                 <button className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 px-2 sm:px-3 text-[10px] sm:text-xs font-medium border border-rose-500/20 transition-colors font-mono">NO {market ? `${market.no_price}%` : "--"}</button>
              </div>
           </div>

           <div className="hidden lg:flex items-center gap-8 text-[11px] text-muted-foreground font-mono">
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
                 <span className={cn("font-medium tabular-nums", isPositive ? "text-emerald-500" : "text-rose-500")}>{market?.change_pct || "--"}</span>
              </div>
           </div>

           <div className="hidden sm:flex items-center gap-2">
              {market?.slug && (
                <a 
                  href={`https://polymarket.com/event/${market.event_slug}/${market.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-border text-xs text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-colors font-mono uppercase"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Polymarket
                </a>
              )}
              <button className="p-1.5 hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors" onClick={() => { toast({ title: "Display Settings", description: "Market display settings including chart type and color themes will be available in a future update." }); }}><Settings className="w-4 h-4" /></button>
           </div>
        </div>

        {/* Main Workspace */}
        <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-auto lg:overflow-hidden">
           {/* Left Section (Chart + Bottom Panel) */}
           <div className="flex flex-col flex-1 min-w-0">
              {/* Chart Section */}
              <div className="flex-[3] border-b border-border relative bg-background flex flex-col">
                 {/* Chart Toolbar */}
                 <div className="h-10 border-b border-border flex items-center px-2 sm:px-4 gap-2 sm:gap-4 bg-background overflow-x-auto no-scrollbar">
                    <div className="flex items-center bg-background p-0.5 border border-border shrink-0">
                       {["1H", "4H", "1D", "1W", "1M", "ALL"].map((tf) => (
                          <button 
                             key={tf} 
                             data-testid={`button-timeframe-${tf}`}
                             onClick={() => setTimeframe(tf)}
                             className={cn("px-2 sm:px-3 py-1 text-[10px] sm:text-[11px] font-medium transition-all font-mono", timeframe === tf ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
                          >{tf}</button>
                       ))}
                    </div>
                    <div className="w-px h-4 bg-border shrink-0" />
                    <div className="flex items-center bg-background p-0.5 border border-border shrink-0">
                       <button 
                          data-testid="button-chart-yes"
                          onClick={() => setChartMode("YES")}
                          className={cn("px-2 sm:px-3 py-1 text-[10px] sm:text-[11px] font-medium transition-all font-mono", chartMode === "YES" ? "bg-emerald-500/20 text-emerald-600 border border-emerald-500/30" : "text-muted-foreground hover:text-foreground border border-transparent")}
                       >YES</button>
                       <button 
                          data-testid="button-chart-no"
                          onClick={() => setChartMode("NO")}
                          className={cn("px-2 sm:px-3 py-1 text-[10px] sm:text-[11px] font-medium transition-all font-mono", chartMode === "NO" ? "bg-rose-500/20 text-rose-500 border border-rose-500/30" : "text-muted-foreground hover:text-foreground border border-transparent")}
                       >NO</button>
                    </div>
                    <div className="w-px h-4 bg-border shrink-0 hidden sm:block" />
                    <div className="hidden sm:flex items-center gap-1 shrink-0">
                       <button className="flex items-center gap-1.5 px-2 py-1 hover:bg-secondary text-muted-foreground hover:text-foreground text-xs font-medium transition-colors font-mono uppercase" onClick={() => { toast({ title: "Chart Indicators", description: "Technical indicators such as SMA, VWAP, and Bollinger Bands are not yet available." }); }}>
                          <Activity className="w-3.5 h-3.5" />
                          <span>Indicators</span>
                       </button>
                    </div>
                 </div>

                 <div className="flex-1 relative p-2">
                    {/* Price Info Overlay */}
                    <div className="absolute top-4 left-4 z-10">
                       <div className="flex items-baseline gap-3">
                          <span className="text-3xl font-medium text-foreground tabular-nums tracking-tight font-serif">{currentPrice}%</span>
                          <span className={cn("text-sm font-medium tabular-nums font-mono", isPositive ? "text-emerald-600" : "text-rose-600")}>{changePct}</span>
                       </div>
                       <div className="text-xs text-muted-foreground mt-1 font-mono">{chartMode} Price (Polymarket)</div>
                    </div>

                    {isChartLoading ? (
                      <div className="flex items-center justify-center h-full text-muted-foreground text-sm font-mono animate-pulse">Loading price history from Polymarket...</div>
                    ) : chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                       <LineChart data={chartData} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                          <CartesianGrid stroke="rgba(255,255,255,0.04)" vertical={true} horizontal={true} strokeDasharray="" />
                          <XAxis 
                             dataKey="label" 
                             tick={{fontSize: 9, fill: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-mono)'}} 
                             axisLine={{stroke: 'rgba(255,255,255,0.08)'}} 
                             tickLine={false}
                             interval={Math.floor(chartData.length / 6)}
                             height={25}
                          />
                          <YAxis 
                             domain={['auto', 'auto']} 
                             orientation="right" 
                             tick={{fontSize: 9, fill: 'rgba(255,255,255,0.3)', fontFamily: 'var(--font-mono)'}} 
                             axisLine={{stroke: 'rgba(255,255,255,0.08)'}} 
                             tickLine={false}
                             width={40}
                             tickFormatter={(value) => `${value}%`}
                          />
                          <Tooltip 
                             contentStyle={{
                                background: 'rgba(0,0,0,0.92)', 
                                border: '1px solid rgba(255,255,255,0.12)', 
                                borderRadius: '0px',
                                fontSize: '10px',
                                fontFamily: 'var(--font-mono)',
                                padding: '6px 8px',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                             }}
                             labelStyle={{ display: 'none' }}
                             itemStyle={{ color: 'rgba(255,255,255,0.8)' }}
                             formatter={(value: number, name: string) => [`${value}%`, name]}
                          />
                          
                          <Line 
                             type="linear" 
                             dataKey="price" 
                             stroke={chartMode === "YES" ? "#00d4aa" : "#ff6b6b"}
                             strokeWidth={1.2} 
                             dot={false}
                             activeDot={{ r: 2.5, strokeWidth: 0, fill: chartMode === "YES" ? "#00d4aa" : "#ff6b6b" }}
                             name={chartMode === "YES" ? "Yes" : "No"}
                          />
                       </LineChart>
                    </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted-foreground text-sm font-mono">No price history available for this market</div>
                    )}
                 </div>
              </div>

              {/* Bottom Panel - Market Details */}
              <div className="flex-[2] bg-background flex flex-col min-h-0">
                 {/* Tabs */}
                 <div className="flex border-b border-border px-4 gap-6">
                    {["Description", "Analysis", "Resolution", "Related Markets"].map((tab) => (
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
                 
                 {/* Content */}
                 <div className="flex-1 overflow-auto p-4">
                    {bottomTab === "Description" && (
                      <div className="space-y-4">
                        <div className="flex items-center gap-4 text-xs text-muted-foreground font-mono border-b border-border pb-3">
                           <span>Volume: <span className="text-foreground font-medium tabular-nums">{market ? formatVolumeDisplay(market.volume) : "--"}</span></span>
                           <span>End: <span className="text-foreground font-medium tabular-nums">{market?.end_date || "--"}</span></span>
                           <span>Event: <span className="text-foreground font-medium">{market?.event_title || "--"}</span></span>
                        </div>
                        <p className="text-xs text-muted-foreground leading-relaxed font-mono whitespace-pre-wrap">
                          {market?.description || "No description available."}
                        </p>
                      </div>
                    )}
                    {bottomTab === "Analysis" && (
                      <div className="space-y-3">
                        {!analysisGenerated && !analysisLoading && (
                          <div className="flex flex-col items-center justify-center py-8 gap-4">
                            <div className="text-center space-y-2">
                              <p className="text-xs text-muted-foreground font-mono">
                                Generate a neutral pricing analysis using live FPL stats, league standings, and team data.
                              </p>
                            </div>
                            <button
                              data-testid="button-generate-analysis"
                              onClick={generateAnalysis}
                              className="flex items-center gap-2 px-4 py-2 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 text-xs font-medium font-mono uppercase tracking-wide transition-colors"
                            >
                              <Zap className="w-3.5 h-3.5" />
                              Generate Analysis
                            </button>
                          </div>
                        )}
                        {analysisLoading && !analysis && (
                          <div className="flex items-center gap-2 py-6 justify-center">
                            <Loader2 className="w-4 h-4 text-emerald-500 animate-spin" />
                            <span className="text-xs text-muted-foreground font-mono">Analyzing market data...</span>
                          </div>
                        )}
                        {analysis && (
                          <div ref={analysisRef} className="space-y-2">
                            <div className="text-xs text-muted-foreground leading-relaxed font-mono whitespace-pre-wrap">
                              {analysis}
                            </div>
                            {(analysisGenerated || (!analysisLoading && analysis)) && (
                              <div className="flex items-center justify-between pt-3 border-t border-border">
                                <span className="text-[9px] text-muted-foreground/50 font-mono">{analysisGenerated ? "Based on live FPL + Polymarket data" : ""}</span>
                                <button
                                  data-testid="button-regenerate-analysis"
                                  onClick={generateAnalysis}
                                  className="flex items-center gap-1.5 px-2 py-1 text-[10px] text-muted-foreground hover:text-foreground border border-border hover:bg-secondary/50 font-mono uppercase transition-colors"
                                >
                                  <Zap className="w-3 h-3" />
                                  Regenerate
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                    {bottomTab === "Resolution" && (
                      <div className="space-y-3">
                        <p className="text-xs text-muted-foreground leading-relaxed font-mono">
                          This market resolves based on official results. Resolution details are included in the market description above.
                        </p>
                        <div className="grid grid-cols-2 gap-3 mt-4">
                          <div className="border border-border p-3">
                            <div className="text-[10px] text-muted-foreground uppercase mb-1">Outcomes</div>
                            <div className="flex gap-2">
                              {market?.outcomes?.map((o: string, i: number) => (
                                <span key={i} className={cn("text-xs font-medium px-2 py-1 border", i === 0 ? "border-emerald-500/30 text-emerald-500" : "border-rose-500/30 text-rose-500")}>{o}</span>
                              )) || <span className="text-xs text-muted-foreground">--</span>}
                            </div>
                          </div>
                          <div className="border border-border p-3">
                            <div className="text-[10px] text-muted-foreground uppercase mb-1">Source</div>
                            <span className="text-xs text-foreground font-medium">Polymarket</span>
                          </div>
                        </div>
                      </div>
                    )}
                    {bottomTab === "Related Markets" && (
                      <div className="text-xs text-muted-foreground font-mono">
                        <p>Other markets in: <span className="text-foreground font-medium">{market?.event_title || "--"}</span></p>
                      </div>
                    )}
                 </div>
              </div>
           </div>

           {/* Right Section (Market Info + Trade Ticket) */}
           <div className="flex shrink-0 border-t lg:border-t-0 lg:border-l border-border w-full lg:w-[320px] bg-background">
               <div className="flex flex-col w-full h-full">
                  <div className="h-1/2 flex flex-col border-b border-border min-h-0">
                     <MarketInfoPanel market={market} />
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
              <span className="font-medium text-emerald-600">Live</span>
              <span className="text-muted-foreground/50">•</span>
              <span>Polymarket Data</span>
           </div>
           <div className="flex items-center gap-4 tabular-nums">
              <span>{market ? `${market.outcomes?.length || 2} outcomes` : "--"}</span>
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
