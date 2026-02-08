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

function generateChartData(currentPrice: number) {
  const points = 100;
  const data = [];
  let price = Math.max(5, Math.min(95, currentPrice - 10 + Math.random() * 5));
  
  for (let i = 0; i < points; i++) {
    const progress = i / points;
    const targetDrift = (currentPrice - price) * 0.03;
    const noise = (Math.random() - 0.5) * 3;
    const momentum = Math.sin(i / 12) * 2;
    
    price = price + targetDrift + noise + momentum;
    price = Math.max(1, Math.min(99, price));
    
    data.push({
      time: i,
      yesPrice: parseFloat(price.toFixed(1)),
      noPrice: parseFloat((100 - price).toFixed(1)),
    });
  }
  
  data[points - 1].yesPrice = currentPrice;
  data[points - 1].noPrice = 100 - currentPrice;
  return data;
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
        style={{
          fill: depth < 2 ? "transparent" : "#e0eeff",
          stroke: "#fff",
          strokeWidth: 2,
          strokeOpacity: 1,
        }}
        className="transition-colors hover:fill-[#c7dfff]"
      />
      
      {depth === 2 && width > 50 && height > 40 ? (
        <foreignObject x={x} y={y} width={width} height={height} style={{ pointerEvents: 'none' }}>
           <div className="w-full h-full p-3 flex flex-col justify-between select-none">
              <span className="text-[11px] font-serif font-bold leading-tight text-slate-800 truncate w-full tracking-wide">
                 {name}
              </span>
              <div className="flex justify-between items-end">
                 <span className="text-[10px] font-mono text-slate-600 font-medium">
                    {value >= 1000000 ? `$${(value / 1000000).toFixed(1)}M` : value >= 1000 ? `$${(value / 1000).toFixed(0)}K` : `$${value}`}
                 </span>
                 {props.yes_price != null && (
                    <span className="text-[10px] font-mono font-bold text-emerald-700">
                       {props.yes_price}¢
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
            href={`https://polymarket.com/event/${market.event_slug}`}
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

// --- TEAM NAME → TEAM CODE MAPPING ---
const TEAM_CODE_MAP: Record<string, string[]> = {
   "Arsenal": ["ARS"], "Man City": ["MCI"], "Man United": ["MUN"], "Liverpool": ["LIV"],
   "Chelsea": ["CHE"], "Tottenham": ["TOT"], "Newcastle": ["NEW"], "Barcelona": ["BAR", "BCA"],
   "Real Madrid": ["RMA", "REA"], "Bayern Munich": ["BAY"], "PSG": ["PSG"], "Inter": ["INT"],
   "AC Milan": ["ACM", "MIL"], "Juventus": ["JUV"], "Napoli": ["NAP"], "Roma": ["ROM"],
   "Dortmund": ["DOR", "BVB"], "Atletico Madrid": ["ATM"], "Hoffenheim": ["HOF"], "Como": ["COM"],
   "England": ["ENG"], "France": ["FRA"], "Brazil": ["BRA"], "Argentina": ["ARG"],
   "Spain": ["ESP", "SPA"], "Germany": ["GER"], "Portugal": ["POR"], "Netherlands": ["NED"],
   "Italy": ["ITA"], "Belgium": ["BEL"], "USA": ["USA"], "Japan": ["JPN"],
   "Colombia": ["COL"], "Morocco": ["MAR", "MOR"], "Norway": ["NOR"],
};

function getTeamCodes(name: string): string[] {
   return TEAM_CODE_MAP[name] || [name.substring(0, 3).toUpperCase()];
}

// --- SUB-PAGES ---

function MarketDiscovery({ onSelectMarket }: { onSelectMarket: (id: string) => void }) {
   const { toast } = useToast();
   const [activeCategory, setActiveCategory] = useState<string>('all');
   const [searchTerm, setSearchTerm] = useState('');
   const [nameFilter, setNameFilter] = useState<string | null>(null);
   const { data: markets = [], isLoading } = useQuery<any[]>({ queryKey: ["/api/markets"] });
   const { data: fixtures = [] } = useQuery<any[]>({ queryKey: ["/api/fixtures"] });
   const { data: players = [] } = useQuery<any[]>({ queryKey: ["/api/players"] });

   const totalVolume = markets.reduce((sum: number, m: any) => sum + (m.volume || 0), 0);
   const activeCount = markets.filter((m: any) => m.status === 'active').length;

   const teamCodes = nameFilter ? getTeamCodes(nameFilter) : [];
   const relatedMarkets = nameFilter ? markets.filter((m: any) => m.name === nameFilter) : [];
   const relatedFixtures = nameFilter ? fixtures.filter((f: any) => teamCodes.includes(f.home_team) || teamCodes.includes(f.away_team)) : [];
   const relatedPlayers = nameFilter ? players.filter((p: any) => teamCodes.includes(p.team)) : [];

   const getTreemapData = () => {
      const filtered = markets
        .filter((m: any) => activeCategory === 'all' || m.category === activeCategory)
        .filter((m: any) => !searchTerm || m.name.toLowerCase().includes(searchTerm.toLowerCase()))
        .map((m: any, idx: number) => ({
          name: m.name,
          size: m.volume || 1,
          color: getColorFromChangePct(m.change_pct || "+0%"),
          change: m.change_pct,
          id: m.id,
          event_title: m.event_title,
          yes_price: m.yes_price,
          uniqueKey: `${m.id}-${idx}`,
        }));
      return [{ name: activeCategory, children: filtered }];
   };

   const handleTreemapClick = (e: any) => {
      if (!e || !e.id) return;
      const clickedMarket = markets.find((m: any) => m.id === e.id);
      if (clickedMarket?.name) {
         setActiveCategory('all');
         setNameFilter(clickedMarket.name);
      }
   };

   return (
      <div className="flex flex-col h-full bg-background overflow-hidden">
         {/* Discovery Header */}
         <div className="h-16 border-b border-border flex items-center justify-between px-6 shrink-0 bg-background">
            <div className="flex items-center gap-6">
               <div>
                  <h1 className="text-xl font-bold font-serif text-foreground">Soccer Markets</h1>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono mt-1">
                     <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                     <span>Live Soccer Odds from Polymarket</span>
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
               <Button variant="outline" size="sm" className="h-9 rounded-none font-mono text-xs uppercase border-border hover:bg-secondary" onClick={() => { toast({ title: "Market Filters", description: "Advanced filtering by volume, category, and date range will be available in a future update." }); }}>
                  <Filter className="w-3.5 h-3.5 mr-2" /> Filters
               </Button>
            </div>
         </div>

         {/* Main Content Area */}
         <div className="flex-1 overflow-auto p-6 flex flex-col">
            
            {/* View Filters */}
            <div className="flex gap-3 mb-6 shrink-0 border-b border-border pb-4 flex-wrap">
               {CATEGORY_TABS.map((tab) => (
                  <button 
                     key={tab.category}
                     data-testid={`button-category-${tab.category}`}
                     onClick={() => { setActiveCategory(tab.category); setNameFilter(null); }}
                     className={cn(
                        "text-sm font-bold font-serif px-5 py-2.5 transition-all border uppercase tracking-wider",
                        activeCategory === tab.category && !nameFilter
                           ? "bg-black text-white border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)] translate-x-[-1px] translate-y-[-1px]" 
                           : "bg-white text-black border-black hover:bg-black hover:text-white"
                     )}
                  >
                     {tab.label}
                  </button>
               ))}
            </div>

            {nameFilter ? (
               /* ===== TEAM HUB VIEW ===== */
               <div className="flex flex-col gap-6">
                  {/* Back + Team Header */}
                  <div className="flex items-center gap-4">
                     <button 
                        data-testid="button-clear-name-filter"
                        onClick={() => setNameFilter(null)}
                        className="flex items-center gap-1.5 text-xs font-mono uppercase text-muted-foreground hover:text-foreground transition-colors border border-border px-3 py-1.5 hover:bg-secondary"
                     >
                        <ArrowLeft className="w-3 h-3" /> All Markets
                     </button>
                     <div>
                        <h2 className="text-2xl font-bold font-serif text-foreground">{nameFilter}</h2>
                        <span className="text-[10px] text-muted-foreground font-mono uppercase tracking-wider">
                           {relatedMarkets.length} market{relatedMarkets.length !== 1 ? 's' : ''} · {relatedFixtures.length} fixture{relatedFixtures.length !== 1 ? 's' : ''} · {relatedPlayers.length} player{relatedPlayers.length !== 1 ? 's' : ''}
                        </span>
                     </div>
                  </div>

                  {/* Prediction Markets Section */}
                  <div>
                     <h3 className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                        <TrendingUp className="w-3.5 h-3.5" /> Prediction Markets
                     </h3>
                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {relatedMarkets.map((m: any) => (
                           <button
                              key={m.id}
                              data-testid={`card-market-${m.id}`}
                              onClick={() => onSelectMarket(m.id)}
                              className="border border-border bg-background hover:bg-secondary/50 p-4 text-left transition-all hover:border-foreground/30 group"
                           >
                              <div className="flex items-start justify-between mb-3">
                                 <span className="text-xs font-mono uppercase text-muted-foreground tracking-wider">{(m.event_title || '').trim()}</span>
                                 <span className={cn("text-xs font-mono font-bold", parseFloat((m.change_pct || '+0%').replace('%','')) >= 0 ? "text-emerald-600" : "text-rose-600")}>
                                    {m.change_pct || '+0%'}
                                 </span>
                              </div>
                              <div className="flex items-end justify-between">
                                 <div>
                                    <div className="text-lg font-serif font-bold text-foreground group-hover:underline">{m.name}</div>
                                    <div className="text-[10px] font-mono text-muted-foreground mt-1">Vol: {formatVolumeDisplay(m.volume || 0)}</div>
                                 </div>
                                 <div className="text-right">
                                    <div className="text-2xl font-mono font-bold text-foreground">{m.yes_price}¢</div>
                                    <div className="text-[10px] font-mono text-muted-foreground">YES</div>
                                 </div>
                              </div>
                              <div className="mt-3 h-1.5 bg-secondary w-full">
                                 <div className="h-full bg-emerald-500 transition-all" style={{ width: `${m.yes_price || 50}%` }} />
                              </div>
                           </button>
                        ))}
                        {relatedMarkets.length === 0 && (
                           <div className="col-span-full text-sm text-muted-foreground font-mono py-4">No prediction markets found for {nameFilter}.</div>
                        )}
                     </div>
                  </div>

                  {/* Fixtures Section */}
                  {relatedFixtures.length > 0 && (
                     <div>
                        <h3 className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                           <Calendar className="w-3.5 h-3.5" /> Upcoming Fixtures
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                           {relatedFixtures.map((f: any) => {
                              const isHome = teamCodes.includes(f.home_team);
                              return (
                                 <div key={f.id} data-testid={`card-fixture-${f.id}`} className="border border-border bg-background p-4">
                                    <div className="flex items-center justify-between mb-2">
                                       <span className="text-[10px] font-mono uppercase text-muted-foreground tracking-wider">Gameweek {f.gameweek}</span>
                                       <span className={cn("text-[10px] font-mono px-2 py-0.5 border", isHome ? "border-emerald-500/30 text-emerald-600 bg-emerald-50" : "border-blue-500/30 text-blue-600 bg-blue-50")}>
                                          {isHome ? 'HOME' : 'AWAY'}
                                       </span>
                                    </div>
                                    <div className="flex items-center justify-center gap-4 py-2">
                                       <span className={cn("text-sm font-serif font-bold", teamCodes.includes(f.home_team) ? "text-foreground" : "text-muted-foreground")}>{f.home_team}</span>
                                       <span className="text-xs font-mono text-muted-foreground">vs</span>
                                       <span className={cn("text-sm font-serif font-bold", teamCodes.includes(f.away_team) ? "text-foreground" : "text-muted-foreground")}>{f.away_team}</span>
                                    </div>
                                    <div className="flex items-center justify-between mt-2">
                                       <span className="text-[10px] font-mono text-muted-foreground">
                                          Difficulty: <span className={cn("font-bold", (isHome ? f.home_difficulty : f.away_difficulty) <= 2 ? "text-emerald-600" : (isHome ? f.home_difficulty : f.away_difficulty) >= 4 ? "text-rose-600" : "text-amber-600")}>{isHome ? f.home_difficulty : f.away_difficulty}/5</span>
                                       </span>
                                       <span className="text-[10px] font-mono text-muted-foreground">{new Date(f.kickoff_time).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                                    </div>
                                 </div>
                              );
                           })}
                        </div>
                     </div>
                  )}

                  {/* Players Section */}
                  {relatedPlayers.length > 0 && (
                     <div>
                        <h3 className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-3 flex items-center gap-2">
                           <Activity className="w-3.5 h-3.5" /> Squad
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                           {relatedPlayers.map((p: any) => (
                              <div key={p.id} data-testid={`card-player-${p.id}`} className="border border-border bg-background p-4">
                                 <div className="flex items-start justify-between mb-2">
                                    <div>
                                       <div className="text-sm font-serif font-bold text-foreground">{p.name}</div>
                                       <div className="text-[10px] font-mono text-muted-foreground uppercase">{p.position} · £{p.price}m</div>
                                    </div>
                                    <span className="text-[10px] font-mono px-2 py-0.5 border border-border bg-secondary text-foreground">Form {p.form}</span>
                                 </div>
                                 <div className="grid grid-cols-3 gap-2 mt-3">
                                    <div className="text-center">
                                       <div className="text-sm font-mono font-bold text-foreground">{p.total_points}</div>
                                       <div className="text-[9px] font-mono text-muted-foreground uppercase">Pts</div>
                                    </div>
                                    <div className="text-center">
                                       <div className="text-sm font-mono font-bold text-foreground">{p.goals}</div>
                                       <div className="text-[9px] font-mono text-muted-foreground uppercase">Goals</div>
                                    </div>
                                    <div className="text-center">
                                       <div className="text-sm font-mono font-bold text-foreground">{p.assists}</div>
                                       <div className="text-[9px] font-mono text-muted-foreground uppercase">Assists</div>
                                    </div>
                                 </div>
                                 <div className="flex justify-between mt-3 pt-2 border-t border-border">
                                    <span className="text-[10px] font-mono text-muted-foreground">xG: {p.xG}</span>
                                    <span className="text-[10px] font-mono text-muted-foreground">Own: {p.ownership_pct}%</span>
                                 </div>
                              </div>
                           ))}
                        </div>
                     </div>
                  )}
               </div>
            ) : (
               /* ===== TREEMAP VIEW ===== */
               <div className="flex-1 border border-border bg-background relative min-h-[400px]">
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
                        fill="#e0eeff"
                        content={<CustomizedContent />}
                        onClick={handleTreemapClick}
                        isAnimationActive={false}
                     />
                  </ResponsiveContainer>
                  )}
               </div>
            )}
         </div>
      </div>
   );
}

function ActiveMarketView({ onBack, marketId }: { onBack: () => void; marketId: string | null }) {
   const { toast } = useToast();
   const [timeframe, setTimeframe] = useState("4H");
   const [bottomTab, setBottomTab] = useState("Description");
   const { data: market } = useQuery<any>({
     queryKey: ["/api/markets/" + marketId],
     enabled: !!marketId,
   });

   const chartData = React.useMemo(() => {
     if (!market) return [];
     return generateChartData(market.yes_price || 50);
   }, [market?.id, market?.yes_price]);

   const currentPrice = market?.yes_price || 0;
   const changePct = market?.change_pct || "+0%";
   const changeVal = parseFloat(changePct.replace('%', '')) || 0;
   const isPositive = changeVal >= 0;

   return (
      <div className="flex flex-col h-full bg-background text-foreground font-mono overflow-hidden transition-colors duration-300">
        
        {/* Top Header Bar */}
        <div className="h-12 border-b border-border flex items-center justify-between px-4 bg-background shrink-0">
           <div className="flex items-center gap-4">
              <button data-testid="button-back" onClick={onBack} className="p-1 hover:bg-secondary border border-transparent hover:border-border transition-colors mr-2">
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
                    <span className="bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground border border-border font-mono uppercase">{market?.category || "..."}</span>
                 </div>
                 <div className="text-xs text-muted-foreground mt-0.5 font-mono">{market?.event_title || "Loading..."}</div>
              </div>
              <div className="flex gap-1 ml-4 h-7">
                 <button className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-600 px-3 text-xs font-semibold border border-emerald-500/20 transition-colors font-mono">YES {market ? `${market.yes_price}¢` : "--"}</button>
                 <button className="bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 px-3 text-xs font-medium border border-rose-500/20 transition-colors font-mono">NO {market ? `${market.no_price}¢` : "--"}</button>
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
                 <span className={cn("font-medium tabular-nums", isPositive ? "text-emerald-500" : "text-rose-500")}>{market?.change_pct || "--"}</span>
              </div>
           </div>

           <div className="flex items-center gap-2">
              {market?.slug && (
                <a 
                  href={`https://polymarket.com/event/${market.event_slug}`}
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
                          <span className="text-3xl font-medium text-foreground tabular-nums tracking-tight font-serif">{currentPrice}¢</span>
                          <span className={cn("text-sm font-medium tabular-nums font-mono", isPositive ? "text-emerald-600" : "text-rose-600")}>{changePct}</span>
                       </div>
                       <div className="text-xs text-muted-foreground mt-1 font-mono">Yes Price (Polymarket)</div>
                    </div>

                    {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                       <LineChart data={chartData}>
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
                             formatter={(value: number, name: string) => [`${value}¢`, name]}
                          />
                          
                          <Line 
                             type="monotone" 
                             dataKey="yesPrice" 
                             stroke="hsl(var(--foreground))" 
                             strokeWidth={1.5} 
                             dot={false}
                             name="Yes"
                          />
                          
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
                    ) : (
                      <div className="flex items-center justify-center h-full text-muted-foreground text-sm font-mono">Loading chart...</div>
                    )}
                 </div>
              </div>

              {/* Bottom Panel - Market Details */}
              <div className="flex-[2] bg-background flex flex-col min-h-0">
                 {/* Tabs */}
                 <div className="flex border-b border-border px-4 gap-6">
                    {["Description", "Resolution", "Related Markets"].map((tab) => (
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
           <div className="flex shrink-0 border-l border-border w-[320px] bg-background">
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
