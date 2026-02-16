import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { useQuery, useQueries, useMutation, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import { useLocation } from "wouter";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { useToast } from "@/hooks/use-toast";
import { 
  Search, 
  Settings,
  Activity,
  ArrowLeft,
  Globe,
  Zap,
  Loader2,
  TrendingUp,
  TrendingDown,
  ExternalLink,
  ChevronUp,
  ChevronDown,
  Target,
  Trophy,
  Flame,
  Users,
  Shield,
  Crown,
  ChevronRight,
  BarChart3,
  Signal,
  Lock,
  Swords,
  Calendar,
  Terminal,
  Bot,
  ClipboardList
} from "lucide-react";
import { cn } from "@/lib/utils";
import mispricingTitleImg from "@/assets/images/mispricing-title.png";
import mispricingTop4Img from "@/assets/images/mispricing-top4.png";
import mispricingRelegationImg from "@/assets/images/mispricing-relegation.png";
import mispricingUclWinnerImg from "@/assets/images/mispricing-ucl-winner.png";
import mispricingUclR16Img from "@/assets/images/mispricing-ucl-r16.png";
import mispricingUclScorerImg from "@/assets/images/mispricing-ucl-scorer.png";
import portalMatchesImg from "@/assets/images/portal-matches.png";
import portalEventsImg from "@/assets/images/portal-events.png";
import portalTerminalImg from "@/assets/images/portal-terminal.png";
import portalScoutImg from "@/assets/images/portal-scout.png";
import portalResearchImg from "@/assets/images/portal-research.png";

const MISPRICING_IMAGES: Record<string, string> = {
  "title-race": mispricingTitleImg,
  "top4-race": mispricingTop4Img,
  "relegation": mispricingRelegationImg,
  "ucl-winner": mispricingUclWinnerImg,
  "ucl-r16": mispricingUclR16Img,
  "ucl-top-scorer": mispricingUclScorerImg,
};
import { ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Line, LineChart, AreaChart, Area } from "recharts";
import leagueEplImg from "@/assets/images/league-epl.png";
import leagueUclImg from "@/assets/images/league-ucl.png";
import leagueWcImg from "@/assets/images/league-wc.png";

function getFingerprint(): string {
  const key = "signal_fp";
  let fp = localStorage.getItem(key);
  if (!fp) {
    fp = crypto.randomUUID().replace(/-/g, "").slice(0, 32);
    localStorage.setItem(key, fp);
  }
  return fp;
}

type SignalAgg = { yes_too_low: number; yes_too_high: number; total: number };

function formatPriceHistoryLabel(timestamp: number, timeframe: string): string {
  const date = new Date(timestamp * 1000);
  if (timeframe === "1H" || timeframe === "4H" || timeframe === "1D") {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

const LEAGUES = [
  {
    id: "epl",
    name: "Premier League",
    shortName: "EPL",
    categories: ["epl"],
    icon: Shield,
    accentColor: "#a855f7",
    image: leagueEplImg,
    tagline: "The world's most watched league",
    description: "Title race, relegation battles, golden boot odds.",
  },
  {
    id: "ucl",
    name: "Champions League",
    shortName: "UCL",
    categories: ["ucl"],
    icon: Crown,
    accentColor: "#3b82f6",
    image: leagueUclImg,
    tagline: "Europe's elite club competition",
    description: "Knockout rounds, group stage, top scorer markets.",
  },
  {
    id: "worldcup",
    name: "World Cup 2026",
    shortName: "WC",
    categories: ["worldcup"],
    icon: Trophy,
    accentColor: "#f59e0b",
    image: leagueWcImg,
    tagline: "USA, Mexico & Canada",
    description: "Qualifiers, tournament winner, group predictions.",
    locked: true,
    lockedUntil: new Date("2026-06-11T00:00:00Z"),
  },
];

type SortField = "volume" | "yes_price" | "change" | "event";

const CLUB_COLORS: Record<string, string> = {
  "Arsenal": "#EF0107", "Man City": "#6CABDD", "Manchester City": "#6CABDD",
  "Aston Villa": "#95BFE5", "Liverpool": "#C8102E", "Chelsea": "#034694",
  "Man United": "#DA291C", "Manchester United": "#DA291C",
  "Tottenham": "#132257", "Newcastle": "#241F20", "Brighton": "#0057B8",
  "Bournemouth": "#DA291C", "Fulham": "#CC0000", "Crystal Palace": "#1B458F",
  "Brentford": "#e30613", "West Ham": "#7A263A", "Wolves": "#FDB913",
  "Wolverhampton": "#FDB913", "Nottm Forest": "#DD0000", "Nottingham": "#DD0000",
  "Everton": "#003399", "Leeds": "#FFCD00", "Burnley": "#6C1D45",
  "Ipswich": "#0044AA", "Sunderland": "#EB172B", "Leicester": "#003090",
  "Southampton": "#D71920",
  "Real Madrid": "#FEBE10", "Barcelona": "#A50044", "Bayern": "#DC052D",
  "Paris": "#004170", "PSG": "#004170", "Inter": "#0068A8", "Internazionale": "#0068A8",
  "Juventus": "#A0A0A0", "Atletico": "#CB3524", "Dortmund": "#FDE100", "Borussia": "#FDE100",
  "Benfica": "#FF0000", "Monaco": "#E2001A", "Club Brugge": "#0053A0",
  "Galatasaray": "#FF0000", "Atalanta": "#1E71B8", "Leverkusen": "#E32221", "Bayer": "#E32221",
  "Sporting": "#009F4D", "Feyenoord": "#ED1C24", "Lille": "#E2001A", "Stuttgart": "#E32219",
  "Milan": "#FB090B", "AC Milan": "#FB090B", "Celtic": "#138847", "Bologna": "#1A2F6E",
  "Mbappe": "#004170", "Mbappé": "#004170", "Kane": "#DC052D", "Haaland": "#6CABDD",
  "Salah": "#C8102E", "Lewandowski": "#A50044", "Vinicius": "#FEBE10",
};

function getClubColor(name: string): string {
  for (const [key, color] of Object.entries(CLUB_COLORS)) {
    if (name.toLowerCase().includes(key.toLowerCase())) return color;
  }
  const hash = Array.from(name).reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const hues = [210, 340, 160, 30, 270, 50, 190, 310];
  return `hsl(${hues[hash % hues.length]}, 70%, 55%)`;
}

interface RaceCategory {
  id: string;
  title: string;
  description: string;
  matchEventTitles: string[];
  maxItems?: number;
}

const EPL_RACE_CATEGORIES: RaceCategory[] = [
  {
    id: "title-race",
    title: "Title Race",
    description: "Who wins the Premier League?",
    matchEventTitles: ["English Premier League Winner"],
  },
  {
    id: "top4-race",
    title: "Top 4 Race",
    description: "Champions League qualification battle",
    matchEventTitles: ["English Premier League - Top 4 Finish"],
  },
  {
    id: "relegation",
    title: "Relegation Battle",
    description: "Who goes down?",
    matchEventTitles: ["EPL – Which Clubs Get Relegated?"],
  },
];

const UCL_RACE_CATEGORIES: RaceCategory[] = [
  {
    id: "ucl-winner",
    title: "UCL Winner",
    description: "Who wins the Champions League?",
    matchEventTitles: ["UEFA Champions League Winner"],
  },
  {
    id: "ucl-r16",
    title: "Round of 16",
    description: "Which teams advance?",
    matchEventTitles: ["Champions League: Which teams advance to round of 16"],
  },
  {
    id: "ucl-top-scorer",
    title: "Top Scorer",
    description: "Champions League golden boot race",
    matchEventTitles: ["Champions League Top Scorer"],
  },
];

function categorizeMarkets(markets: any[], categories: RaceCategory[]) {
  const result: { category: RaceCategory; markets: any[] }[] = [];
  const categorized = new Set<string>();

  for (const cat of categories) {
    const matched = markets.filter((m: any) => {
      const et = (m.event_title || "").trim();
      return cat.matchEventTitles.some(t => et.toLowerCase().includes(t.toLowerCase()));
    });
    matched.sort((a: any, b: any) => (b.yes_price || 0) - (a.yes_price || 0));
    const items = cat.maxItems ? matched.slice(0, cat.maxItems) : matched;
    if (items.length > 0) {
      result.push({ category: cat, markets: items });
      items.forEach((m: any) => categorized.add(m.id));
    }
  }

  const uncategorized = markets.filter((m: any) => !categorized.has(m.id));
  return { categorized: result, uncategorized };
}

let sparklineCounter = 0;

function MiniSparkline({ data, color, height = 48 }: { data: Array<{ t: number; p: number }>; color: string; height?: number }) {
  const gradId = React.useRef(`spark-${++sparklineCounter}`).current;

  if (!data || data.length < 2) {
    return (
      <div className="w-full flex items-center justify-center" style={{ height }}>
        <div className="w-full h-[1px] bg-border/30" />
      </div>
    );
  }

  const chartData = data.map((point) => ({
    price: Math.round(point.p * 100 * 10) / 10,
  }));

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={chartData} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.2} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <Area
          type="monotone"
          dataKey="price"
          stroke={color}
          strokeWidth={1.5}
          fill={`url(#${gradId})`}
          dot={false}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

function RaceBarChart({ markets, onSelectMarket, priceHistoryMap, animate }: {
  markets: any[];
  onSelectMarket?: (id: string) => void;
  priceHistoryMap?: Map<string, Array<{ t: number; p: number }>>;
  animate?: boolean;
}) {
  const top4 = useMemo(() => markets
    .filter(m => (m.yes_price || 0) <= 90)
    .sort((a: any, b: any) => (b.yes_price || 0) - (a.yes_price || 0))
    .slice(0, 6), [markets]);

  const snapshots = useMemo(() => {
    if (!animate || !priceHistoryMap) return null;
    const SNAP_COUNT = 6;
    const allTs = new Set<number>();
    const seriesMap = new Map<string, Map<number, number>>();
    for (const m of top4) {
      const history = priceHistoryMap.get(m.id);
      if (!history || history.length < 2) continue;
      const map = new Map<number, number>();
      for (const pt of history) {
        const day = Math.floor(pt.t / 86400) * 86400;
        map.set(day, pt.p);
        allTs.add(day);
      }
      seriesMap.set(m.id, map);
    }
    if (allTs.size === 0) return null;
    const sorted = Array.from(allTs).sort((a, b) => a - b);
    const step = Math.max(1, Math.floor(sorted.length / (SNAP_COUNT - 1)));
    const picks: number[] = [];
    for (let i = 0; i < sorted.length; i += step) picks.push(sorted[i]);
    if (picks[picks.length - 1] !== sorted[sorted.length - 1]) picks.push(sorted[sorted.length - 1]);

    return picks.map(ts => {
      const frame: Record<string, number> = {};
      for (const m of top4) {
        const series = seriesMap.get(m.id);
        if (!series) { frame[m.id] = 0; continue; }
        let val = series.get(ts);
        if (val === undefined) {
          const keys = Array.from(series.keys()).sort((a, b) => a - b);
          const before = keys.filter(k => k <= ts);
          if (before.length > 0) val = series.get(before[before.length - 1]);
        }
        frame[m.id] = val !== undefined ? Math.round(val * 100) : 0;
      }
      return frame;
    });
  }, [animate, priceHistoryMap, top4]);

  const [frameIdx, setFrameIdx] = useState(0);
  const [animDone, setAnimDone] = useState(!animate);

  useEffect(() => {
    if (!animate || !snapshots || snapshots.length === 0) { setAnimDone(true); return; }
    setFrameIdx(0);
    setAnimDone(false);
    let idx = 0;
    const iv = setInterval(() => {
      idx++;
      if (idx >= snapshots.length) {
        clearInterval(iv);
        setAnimDone(true);
        setFrameIdx(snapshots.length - 1);
      } else {
        setFrameIdx(idx);
      }
    }, 400);
    return () => clearInterval(iv);
  }, [animate, snapshots]);

  const currentPrices = useMemo(() => {
    if (animDone || !snapshots || snapshots.length === 0) {
      return top4.map(m => m.yes_price || 0);
    }
    const frame = snapshots[Math.min(frameIdx, snapshots.length - 1)];
    return top4.map(m => frame[m.id] || 0);
  }, [animDone, snapshots, frameIdx, top4]);

  const maxPrice = Math.max(...currentPrices, 1);

  return (
    <div className="space-y-1.5">
      {top4.map((m, idx) => {
        const barPrice = currentPrices[idx];
        const actualPrice = m.yes_price || 0;
        const pct = Math.max((barPrice / maxPrice) * 100, 3);
        const color = getClubColor(m.name);
        const changeVal = parseFloat((m.change_pct || "0").replace('%', '').replace('+', '')) || 0;
        const isPositive = changeVal >= 0;

        return (
          <div
            key={m.id}
            className="group cursor-pointer"
            onClick={() => onSelectMarket?.(m.id)}
            data-testid={`bar-race-runner-${m.id}`}
          >
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-white/60 w-20 sm:w-24 truncate shrink-0 group-hover:text-white/90 transition-colors">{m.name}</span>
              <div className="flex-1 h-5 relative bg-white/[0.02]">
                <div
                  className="absolute inset-y-0 left-0 transition-all duration-500 ease-out group-hover:brightness-130"
                  style={{
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, ${color}40 0%, ${color}80 100%)`,
                  }}
                />
              </div>
              <span className="text-[10px] font-mono font-bold tabular-nums text-white/80 w-9 text-right shrink-0">
                {actualPrice}%
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MispricingBanner({ insight, categoryId }: {
  insight: { team: string; currentPrice: number; direction: string; insight: string; reasoning: string };
  categoryId: string;
}) {
  const color = getClubColor(insight.team) || "#c084fc";
  const bgImage = MISPRICING_IMAGES[categoryId];

  return (
    <div
      data-testid="banner-mispricing"
      className="relative w-full overflow-hidden mt-3"
    >
      {bgImage && (
        <img
          src={bgImage}
          alt=""
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
      )}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to right, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.7) 50%, rgba(0,0,0,0.4) 100%)`,
        }}
      />
      <div
        className="absolute bottom-0 left-0 right-0 h-[2px]"
        style={{ background: `linear-gradient(to right, ${color}80, ${color}30, transparent)` }}
      />
      <div className="relative flex items-center justify-between p-3 gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] sm:text-xs font-mono text-white/90 leading-snug">{insight.insight}</p>
          {insight.reasoning && (
            <p className="text-[9px] font-mono text-white/35 mt-1">{insight.reasoning}</p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[9px] font-mono font-bold text-white/60 uppercase tracking-wider mb-0.5">{insight.team}</div>
          <div className="text-lg font-bold font-mono tabular-nums" style={{ color }}>
            {insight.currentPrice}%
          </div>
          <div className="text-[8px] font-mono text-white/30 uppercase tracking-wider">chance</div>
        </div>
      </div>
    </div>
  );
}

function RaceCategorySection({ category, markets, priceHistoryMap, onSelectMarket, leagueColor, mispricingInsight }: {
  category: RaceCategory;
  markets: any[];
  priceHistoryMap: Map<string, Array<{ t: number; p: number }>>;
  onSelectMarket: (id: string) => void;
  leagueColor: string;
  mispricingInsight?: { team: string; currentPrice: number; direction: string; insight: string; reasoning: string };
}) {
  const iconMap: Record<string, any> = {
    "title-race": Crown, "top4-race": Trophy, "relegation": Shield,
    "ucl-winner": Crown, "ucl-r16": Target, "ucl-top-scorer": Flame,
  };
  const CatIcon = iconMap[category.id] || Trophy;

  return (
    <div data-testid={`section-race-${category.id}`} className="bg-background flex flex-col min-h-[320px]">
      <div className="flex items-center gap-2 min-w-0 px-3 py-2.5">
        <CatIcon className="w-3 h-3 shrink-0" style={{ color: `${leagueColor}90` }} />
        <h3 className="text-[10px] font-bold font-mono text-white/80 uppercase tracking-wider">{category.title}</h3>
        <span className="text-[9px] font-mono text-white/20">{markets.length}</span>
      </div>

      <div className="px-3 pb-3 flex-1 flex flex-col">
        <p className="text-[8px] font-mono text-white/25 mb-3">{category.description}</p>
        <RaceBarChart markets={markets} onSelectMarket={onSelectMarket} priceHistoryMap={priceHistoryMap} animate />
        <div className="mt-auto">
          {mispricingInsight && <MispricingBanner insight={mispricingInsight} categoryId={category.id} />}
        </div>
      </div>
    </div>
  );
}

function MarketCard({ market, priceHistory, onClick, signalAgg, userSignal, onSignal }: { 
  market: any; 
  priceHistory?: Array<{ t: number; p: number }>; 
  onClick: () => void;
  signalAgg?: SignalAgg;
  userSignal?: string;
  onSignal: (marketId: string, signal: string) => void;
}) {
  const yesPrice = market.yes_price || 0;
  const changeVal = parseFloat((market.change_pct || "0").replace('%', '').replace('+', '')) || 0;
  const isPositive = changeVal >= 0;
  const color = getClubColor(market.name);
  const chartColor = isPositive ? "#10b981" : "#f43f5e";

  const bullishPct = signalAgg && signalAgg.total > 0 
    ? Math.round((signalAgg.yes_too_low / signalAgg.total) * 100) 
    : null;

  return (
    <div
      data-testid={`card-market-${market.id}`}
      onClick={onClick}
      className="group cursor-pointer relative bg-white/[0.015] hover:bg-white/[0.04] transition-all overflow-hidden"
    >
      <div
        className="absolute top-0 left-0 right-0 h-[2px]"
        style={{ background: `linear-gradient(to right, ${color}60, ${color}15 40%, transparent)` }}
      />

      <div className="p-4 pb-2">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0 flex-1">
            <h3 className="text-[11px] font-mono text-white/70 group-hover:text-white/95 transition-colors leading-snug line-clamp-2" data-testid={`text-market-name-${market.id}`}>
              {market.name}
            </h3>
            {market.event_title && market.event_title !== market.name && (
              <p className="text-[8px] text-white/20 font-mono mt-0.5 truncate">{market.event_title}</p>
            )}
          </div>
          <div className="shrink-0 text-right">
            <div className="text-xl font-bold font-mono tabular-nums" style={{ color }} data-testid={`text-yes-${market.id}`}>
              {yesPrice}%
            </div>
            <span className={cn(
              "text-[9px] font-mono tabular-nums",
              isPositive ? "text-emerald-500/40" : "text-rose-500/40"
            )} data-testid={`text-change-${market.id}`}>
              {market.change_pct || "+0%"}
            </span>
          </div>
        </div>

        <div className="h-[60px] -mx-1">
          <MiniSparkline data={priceHistory || []} color={color} height={60} />
        </div>
      </div>

      <div className="px-4 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <div
            onClick={(e) => { e.stopPropagation(); onSignal(market.id, "yes_too_low"); }}
            className={cn(
              "p-1 transition-all cursor-pointer rounded-sm",
              userSignal === "yes_too_low"
                ? "text-emerald-400 bg-emerald-500/10"
                : "text-white/10 hover:text-emerald-400/50"
            )}
            data-testid={`button-signal-low-${market.id}`}
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </div>
          <div
            onClick={(e) => { e.stopPropagation(); onSignal(market.id, "yes_too_high"); }}
            className={cn(
              "p-1 transition-all cursor-pointer rounded-sm",
              userSignal === "yes_too_high"
                ? "text-rose-400 bg-rose-500/10"
                : "text-white/10 hover:text-rose-400/50"
            )}
            data-testid={`button-signal-high-${market.id}`}
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </div>
          {signalAgg && signalAgg.total > 0 && (
            <span className="text-[8px] font-mono text-white/15 ml-1">
              {signalAgg.total} signal{signalAgg.total !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        <span className="text-[8px] font-mono text-white/12 tabular-nums" data-testid={`text-volume-${market.id}`}>
          {formatVolumeDisplay(market.volume || 0)}
        </span>
      </div>
    </div>
  );
}

function formatVolumeDisplay(vol: number): string {
  if (vol >= 1_000_000) return `$${(vol / 1_000_000).toFixed(1)}M`;
  if (vol >= 1_000) return `$${(vol / 1_000).toFixed(0)}K`;
  return `$${vol.toFixed(0)}`;
}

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

function TradeRedirectPanel({ market }: { market?: any }) {
  const polymarketUrl = market?.event_slug 
    ? `https://polymarket.com/event/${market.event_slug}` 
    : "https://polymarket.com";
  
  return (
    <div className="flex-1 bg-background flex flex-col h-full font-mono border-l border-border shrink-0">
      <div className="border-b border-border py-3 px-4">
         <span className="text-xs font-semibold font-mono uppercase text-foreground">Trade</span>
      </div>

      <div className="p-4 flex flex-col h-full items-center justify-center text-center">
         <div className="space-y-4 max-w-[240px]">
            <div className="w-10 h-10 mx-auto bg-secondary/50 flex items-center justify-center border border-border">
               <Globe className="w-5 h-5 text-muted-foreground" />
            </div>
            <div className="space-y-2">
               <p className="text-xs text-foreground font-medium font-mono">Trade on Polymarket</p>
               <p className="text-[10px] text-muted-foreground font-mono leading-relaxed">
                  Place bets directly on Polymarket's platform. We provide the analysis — they handle the trading.
               </p>
            </div>
            <a
               data-testid="link-trade-polymarket"
               href={polymarketUrl}
               target="_blank"
               rel="noopener noreferrer"
               className="flex items-center justify-center gap-2 w-full bg-foreground text-background hover:bg-foreground/90 font-bold h-10 text-sm font-mono uppercase transition-colors"
            >
               <Globe className="w-4 h-4" />
               Open Polymarket
            </a>
            <p className="text-[9px] text-muted-foreground font-mono">
               Opens in a new tab
            </p>
         </div>
      </div>
    </div>
  );
}

// --- SUB-PAGES ---

const VISIBLE_CHART_LIMIT = 24;

function useCountdown(target: Date) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const diff = Math.max(0, target.getTime() - now);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);
  return { days, hours, minutes, seconds, isOver: diff === 0 };
}

function LeaguePortalCard({ league, marketCount, totalVolume, topMover, signalCount, onClick }: {
  league: typeof LEAGUES[0];
  marketCount: number;
  totalVolume: number;
  topMover?: { name: string; change: string; isPositive: boolean };
  signalCount: number;
  onClick: () => void;
}) {
  const color = league.accentColor;
  const isLocked = !!(league as any).locked && !!(league as any).lockedUntil;
  const countdown = useCountdown(isLocked ? (league as any).lockedUntil : new Date());

  return (
    <div
      data-testid={`card-league-${league.id}`}
      onClick={isLocked ? undefined : onClick}
      role={isLocked ? undefined : "button"}
      tabIndex={isLocked ? undefined : 0}
      onKeyDown={isLocked ? undefined : (e) => { if (e.key === 'Enter') onClick(); }}
      className={cn(
        "group relative w-full overflow-hidden transition-all duration-500",
        isLocked ? "cursor-default" : "cursor-pointer"
      )}
      style={{ aspectRatio: "3/1" }}
    >
      <img
        src={league.image}
        alt={league.name}
        className={cn(
          "absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out",
          isLocked ? "grayscale brightness-50" : "group-hover:scale-[1.03]"
        )}
      />
      <div
        className="absolute inset-0"
        style={{
          background: isLocked
            ? `linear-gradient(to right, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.75) 50%, rgba(0,0,0,0.5) 100%)`
            : `linear-gradient(to right, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,0.25) 100%)`,
        }}
      />
      {!isLocked && (
        <div
          className="absolute bottom-0 left-0 right-0 h-[2px] transition-all duration-300 group-hover:h-1"
          style={{ background: `linear-gradient(to right, ${color}, ${color}60, transparent)` }}
        />
      )}

      <div className="relative h-full flex flex-col justify-between p-4 sm:p-5">
        <div className="flex items-start justify-between">
          <div>
            <h2 className={cn("text-lg sm:text-xl font-bold font-mono leading-tight", isLocked ? "text-white/50" : "text-white")} data-testid={`text-league-name-${league.id}`}>
              {league.name}
            </h2>
            <p className={cn("text-[10px] font-mono mt-0.5", isLocked ? "text-white/25" : "text-white/40")}>{league.tagline}</p>
          </div>
          {isLocked && (
            <Lock className="w-4 h-4 text-white/30 shrink-0" />
          )}
        </div>

        {isLocked ? (
          <div className="flex items-end justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-5">
              {[
                { value: countdown.days, label: "days" },
                { value: countdown.hours, label: "hrs" },
                { value: countdown.minutes, label: "min" },
                { value: countdown.seconds, label: "sec" },
              ].map((unit) => (
                <div key={unit.label} className="text-center">
                  <div className="text-lg sm:text-xl font-bold font-mono tabular-nums" style={{ color: `${color}90` }}>
                    {String(unit.value).padStart(2, "0")}
                  </div>
                  <div className="text-[8px] font-mono uppercase tracking-wider text-white/30">{unit.label}</div>
                </div>
              ))}
            </div>
            <span className="text-[10px] font-mono text-white/30 uppercase tracking-wider" data-testid={`button-enter-league-${league.id}`}>
              Coming Soon
            </span>
          </div>
        ) : (
          <div className="flex items-end justify-between gap-4">
            <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
              <span className="text-[10px] font-mono text-white/50">
                <span className="text-sm font-bold text-white tabular-nums" data-testid={`text-league-markets-${league.id}`}>{marketCount}</span> markets
              </span>
              <span className="text-[10px] font-mono text-white/50">
                <span className="text-sm font-bold text-white tabular-nums" data-testid={`text-league-volume-${league.id}`}>{formatVolumeDisplay(totalVolume)}</span> vol
              </span>
              <span className="text-[10px] font-mono text-white/50 flex items-center gap-1">
                <Signal className="w-3 h-3" style={{ color }} />
                <span className="text-sm font-bold text-white tabular-nums" data-testid={`text-league-signals-${league.id}`}>{signalCount}</span>
              </span>
              {topMover && (
                <span className="text-[10px] font-mono text-white/50 items-center gap-1 hidden sm:flex" data-testid={`text-league-topmover-${league.id}`}>
                  <Zap className="w-3 h-3 text-amber-400" />
                  <span className="text-white/70 truncate max-w-[120px]">{topMover.name}</span>
                  <span className={cn("font-bold tabular-nums", topMover.isPositive ? "text-emerald-400" : "text-rose-400")}>
                    {topMover.change}
                  </span>
                </span>
              )}
            </div>

            <span
              className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider shrink-0 transition-all group-hover:gap-2"
              style={{ color }}
              data-testid={`button-enter-league-${league.id}`}
            >
              Enter
              <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

const TEAM_ID_KEY = "bespoke-fpl-team-id";

function FeaturePortalCard({
  title,
  tagline,
  image,
  accentColor,
  icon: Icon,
  onClick,
  stats,
  actionLabel = "Enter",
}: {
  title: string;
  tagline: string;
  image: string;
  accentColor: string;
  icon: React.ElementType;
  onClick: () => void;
  stats?: React.ReactNode;
  actionLabel?: string;
}) {
  return (
    <div
      data-testid={`card-feature-${title.toLowerCase().replace(/\s/g, '-')}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter') onClick(); }}
      className="group relative w-full overflow-hidden transition-all duration-500 cursor-pointer"
      style={{ aspectRatio: "3/1" }}
    >
      <img
        src={image}
        alt={title}
        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to right, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,0.25) 100%)`,
        }}
      />
      <div
        className="absolute bottom-0 left-0 right-0 h-[2px] transition-all duration-300 group-hover:h-1"
        style={{ background: `linear-gradient(to right, ${accentColor}, ${accentColor}60, transparent)` }}
      />

      <div className="relative h-full flex flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-2">
            <Icon className="w-4 h-4" style={{ color: accentColor }} />
            <h2 className="text-lg sm:text-xl font-bold font-mono leading-tight text-white" data-testid={`text-feature-name-${title.toLowerCase().replace(/\s/g, '-')}`}>
              {title}
            </h2>
          </div>
          <p className="text-[10px] font-mono mt-0.5 text-white/40">{tagline}</p>
        </div>

        <div className="flex items-end justify-between gap-4">
          {stats && <div className="flex items-center gap-3 sm:gap-4 flex-wrap">{stats}</div>}
          <span
            className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider shrink-0 transition-all group-hover:gap-2"
            style={{ color: accentColor }}
          >
            {actionLabel}
            <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </div>
  );
}

function ResearchPortalCard({ accentColor }: { accentColor: string }) {
  const [, navigate] = useLocation();
  const [teamIdInput, setTeamIdInput] = useState("");
  const [expanded, setExpanded] = useState(false);
  const savedTeamId = localStorage.getItem(TEAM_ID_KEY);

  const handleLogin = () => {
    const id = parseInt(teamIdInput.trim());
    if (!isNaN(id) && id > 0) {
      localStorage.setItem(TEAM_ID_KEY, String(id));
      navigate("/research");
    }
  };

  if (savedTeamId) {
    return (
      <FeaturePortalCard
        title="Analysis"
        tagline="Squad intelligence & research feed"
        image={portalResearchImg}
        accentColor={accentColor}
        icon={ClipboardList}
        onClick={() => navigate("/research")}
        actionLabel="Enter"
        stats={
          <>
            <span className="text-[10px] font-mono text-white/50">
              Team <span className="text-sm font-bold text-white tabular-nums">{savedTeamId}</span>
            </span>
            <button
              onClick={(e) => { e.stopPropagation(); localStorage.removeItem(TEAM_ID_KEY); window.location.reload(); }}
              className="text-[9px] font-mono text-white/30 hover:text-white/60 uppercase tracking-wider transition-colors"
            >
              Switch
            </button>
          </>
        }
      />
    );
  }

  return (
    <div
      data-testid="card-feature-analysis"
      className="group relative w-full overflow-hidden transition-all duration-500"
      style={{ aspectRatio: expanded ? undefined : "3/1" }}
    >
      <img
        src={portalResearchImg}
        alt="Analysis"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(to right, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.7) 50%, rgba(0,0,0,0.35) 100%)`,
        }}
      />
      <div
        className="absolute bottom-0 left-0 right-0 h-[2px]"
        style={{ background: `linear-gradient(to right, ${accentColor}, ${accentColor}60, transparent)` }}
      />

      <div className="relative flex flex-col justify-between p-4 sm:p-5 min-h-0" style={expanded ? undefined : { height: '100%' }}>
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4" style={{ color: accentColor }} />
            <h2 className="text-lg sm:text-xl font-bold font-mono leading-tight text-white">
              Analysis
            </h2>
          </div>
          <p className="text-[10px] font-mono mt-0.5 text-white/40">Squad intelligence & research feed</p>
        </div>

        {!expanded ? (
          <div className="flex items-end justify-between gap-4">
            <span className="text-[10px] font-mono text-white/40">Enter your FPL Team ID to access</span>
            <button
              onClick={() => setExpanded(true)}
              className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider shrink-0 transition-all hover:gap-2"
              style={{ color: accentColor }}
            >
              Login
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <div className="text-[10px] font-mono text-white/50 uppercase tracking-wider">FPL Team ID</div>
            <div className="flex gap-2">
              <input
                data-testid="input-team-id"
                type="text"
                value={teamIdInput}
                onChange={(e) => setTeamIdInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleLogin(); }}
                placeholder="e.g. 1234567"
                className="flex-1 bg-white/[0.05] border border-white/[0.1] text-white font-mono text-xs px-3 py-2 placeholder:text-white/20 focus:outline-none focus:border-white/20"
                autoFocus
              />
              <button
                data-testid="button-login"
                onClick={handleLogin}
                disabled={!teamIdInput.trim()}
                className="px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider transition-all disabled:opacity-30"
                style={{ background: `${accentColor}20`, color: accentColor, border: `1px solid ${accentColor}40` }}
              >
                Enter
              </button>
            </div>
            <div className="text-[9px] font-mono text-white/25">
              Find your Team ID at fantasy.premierleague.com → Points → URL
            </div>
            <button
              onClick={() => setExpanded(false)}
              className="text-[9px] font-mono text-white/30 hover:text-white/50 uppercase tracking-wider transition-colors"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function PortalLanding({ markets, onSelectLeague }: { markets: any[]; onSelectLeague: (id: string) => void }) {
  const fp = useMemo(() => getFingerprint(), []);

  const { data: myData } = useQuery({
    queryKey: ["/api/signals/me", fp],
    queryFn: async () => {
      const res = await fetch(`/api/signals/me?fingerprint=${fp}`);
      if (!res.ok) return { user: null, votes: [] };
      return res.json();
    },
    staleTime: 10000,
  });

  const leagueMarketIds = useMemo(() => {
    const result: Record<string, string[]> = {};
    for (const league of LEAGUES) {
      result[league.id] = markets
        .filter((m: any) => league.categories.includes(m.category))
        .map((m: any) => m.id as string);
    }
    return result;
  }, [markets]);

  const signalQueries = useQueries({
    queries: LEAGUES.map((league) => ({
      queryKey: ["/api/signals/agg", league.id],
      queryFn: async () => {
        const ids = leagueMarketIds[league.id] || [];
        if (ids.length === 0) return {};
        const batchSize = 40;
        const merged: Record<string, SignalAgg> = {};
        for (let i = 0; i < ids.length; i += batchSize) {
          const batch = ids.slice(i, i + batchSize);
          const res = await fetch(`/api/signals/agg?marketIds=${batch.join(",")}`);
          if (res.ok) {
            const data = await res.json();
            Object.assign(merged, data);
          }
        }
        return merged;
      },
      staleTime: 15000,
      enabled: (leagueMarketIds[league.id] || []).length > 0,
    })),
  });

  const signalAggs = useMemo(() => {
    const merged: Record<string, SignalAgg> = {};
    signalQueries.forEach((q) => {
      if (q.data) Object.assign(merged, q.data);
    });
    return merged;
  }, [signalQueries]);

  const { data: leaders = [] } = useQuery<any[]>({
    queryKey: ["/api/signals/leaderboard"],
    queryFn: async () => {
      const res = await fetch("/api/signals/leaderboard?limit=5");
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 30000,
  });

  const leagueStats = useMemo(() => {
    const stats: Record<string, { count: number; volume: number; topMover?: { name: string; change: string; isPositive: boolean }; signalCount: number }> = {};
    for (const league of LEAGUES) {
      const leagueMarkets = markets.filter((m: any) => league.categories.includes(m.category));
      let topMover: { name: string; change: string; isPositive: boolean } | undefined;
      let maxAbsChange = 0;
      let totalSignals = 0;

      for (const m of leagueMarkets) {
        const changeStr = (m.change_pct || "0").replace('%', '').replace('+', '');
        const absChange = Math.abs(parseFloat(changeStr) || 0);
        if (absChange > maxAbsChange) {
          maxAbsChange = absChange;
          const isPos = parseFloat(changeStr) >= 0;
          topMover = { name: m.name, change: m.change_pct || "+0%", isPositive: isPos };
        }
        const agg = signalAggs[m.id];
        if (agg) totalSignals += agg.total;
      }

      stats[league.id] = {
        count: leagueMarkets.length,
        volume: leagueMarkets.reduce((s: number, m: any) => s + (m.volume || 0), 0),
        topMover,
        signalCount: totalSignals,
      };
    }
    return stats;
  }, [markets, signalAggs]);

  const [, navigate] = useLocation();

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-4 sm:px-6 pt-4 pb-2 shrink-0 flex items-center justify-between" data-testid="section-intel-hero">
        <div className="flex items-center gap-3">
          <h1 className="text-base font-bold font-mono text-white/90" data-testid="text-markets-title">
            Markets
          </h1>
          <div className="flex items-center gap-1.5 text-[9px] font-mono text-white/30">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>{markets.length} live</span>
          </div>
        </div>
        {myData?.user && (
          <div className="flex items-center gap-3 text-[10px] font-mono text-white/30">
            <span data-testid="text-my-signals"><span className="text-white/90 font-bold tabular-nums">{myData.user.totalSignals || 0}</span> signals</span>
            <span className="flex items-center gap-1" data-testid="text-my-streak">
              <Flame className="w-3 h-3 text-amber-500" />
              <span className="text-white/90 font-bold tabular-nums">{myData.user.streak || 0}</span>
            </span>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-auto p-4 sm:p-6">
        <div className="max-w-5xl mx-auto space-y-8">
          <div className="space-y-4">
            {LEAGUES.map((league) => {
              const stats = leagueStats[league.id] || { count: 0, volume: 0, signalCount: 0 };
              return (
                <LeaguePortalCard
                  key={league.id}
                  league={league}
                  marketCount={stats.count}
                  totalVolume={stats.volume}
                  topMover={stats.topMover}
                  signalCount={stats.signalCount}
                  onClick={() => onSelectLeague(league.id)}
                />
              );
            })}
          </div>

          <div className="space-y-4">
            <div className="flex items-center gap-2 px-1">
              <div className="h-px flex-1 bg-white/[0.06]" />
              <span className="text-[9px] font-mono uppercase tracking-widest text-white/20">Intelligence</span>
              <div className="h-px flex-1 bg-white/[0.06]" />
            </div>

            <FeaturePortalCard
              title="Terminal"
              tagline="Live FPL dashboard — rankings, projections, edge signals"
              image={portalTerminalImg}
              accentColor="#00d4aa"
              icon={Terminal}
              onClick={() => navigate("/")}
              actionLabel="Open"
              stats={
                <span className="text-[10px] font-mono text-white/50">
                  Widgets, live scores, mini-league tracker
                </span>
              }
            />

            <FeaturePortalCard
              title="Scout AI"
              tagline="AI-powered match analysis & transfer recommendations"
              image={portalScoutImg}
              accentColor="#818cf8"
              icon={Bot}
              onClick={() => navigate("/scout")}
              actionLabel="Open"
              stats={
                <span className="text-[10px] font-mono text-white/50">
                  Claude Opus 4.6 — war room commander
                </span>
              }
            />

            <ResearchPortalCard accentColor="#f59e0b" />
          </div>
        </div>
      </div>
    </div>
  );
}

function LeagueView({ leagueId, markets, onSelectMarket, onBack }: {
  leagueId: string;
  markets: any[];
  onSelectMarket: (id: string) => void;
  onBack: () => void;
}) {
  const queryClient = useQueryClient();
  const fp = useMemo(() => getFingerprint(), []);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortField>('event');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [matchesExpanded, setMatchesExpanded] = useState(false);
  const [eventsExpanded, setEventsExpanded] = useState(false);

  const league = LEAGUES.find(l => l.id === leagueId)!;
  const Icon = league.icon;

  const leagueMarkets = useMemo(() =>
    markets.filter((m: any) => league.categories.includes(m.category)),
    [markets, league]
  );

  const { data: myData } = useQuery({
    queryKey: ["/api/signals/me", fp],
    queryFn: async () => {
      const res = await fetch(`/api/signals/me?fingerprint=${fp}`);
      if (!res.ok) return { user: null, votes: [] };
      return res.json();
    },
    staleTime: 10000,
  });

  const userVoteMap = useMemo(() => {
    const map = new Map<string, string>();
    if (myData?.votes) {
      for (const v of myData.votes) map.set(v.marketId, v.signal);
    }
    return map;
  }, [myData]);

  const filteredAndSorted = useMemo(() => {
    let filtered = leagueMarkets.filter((m: any) => {
      if (!searchTerm) return true;
      const term = searchTerm.toLowerCase();
      return (m.name || '').toLowerCase().includes(term) || (m.event_title || '').toLowerCase().includes(term);
    });
    filtered.sort((a: any, b: any) => {
      if (sortBy === 'event') {
        const cmp = (a.event_title || '').toLowerCase().localeCompare((b.event_title || '').toLowerCase());
        if (cmp !== 0) return sortDir === 'desc' ? -cmp : cmp;
        return (b.yes_price || 0) - (a.yes_price || 0);
      }
      let aVal: number, bVal: number;
      if (sortBy === 'volume') { aVal = a.volume || 0; bVal = b.volume || 0; }
      else if (sortBy === 'yes_price') { aVal = a.yes_price || 0; bVal = b.yes_price || 0; }
      else { aVal = parseFloat((a.change_pct || '0').replace('%', '').replace('+', '')) || 0; bVal = parseFloat((b.change_pct || '0').replace('%', '').replace('+', '')) || 0; }
      return sortDir === 'desc' ? bVal - aVal : aVal - bVal;
    });
    return filtered;
  }, [leagueMarkets, searchTerm, sortBy, sortDir]);

  const raceCategories = leagueId === "epl" ? EPL_RACE_CATEGORIES : leagueId === "ucl" ? UCL_RACE_CATEGORIES : [];
  const { categorized, uncategorized } = useMemo(
    () => categorizeMarkets(leagueMarkets, raceCategories),
    [leagueMarkets, raceCategories]
  );

  const categorizedMarketIds = useMemo(() => {
    const ids = new Set<string>();
    for (const { markets: catM } of categorized) {
      for (const m of catM.slice(0, 10)) ids.add(m.id);
    }
    return ids;
  }, [categorized]);

  const chartMarketIds = useMemo(() => {
    const ids = Array.from(categorizedMarketIds);
    for (const m of filteredAndSorted) {
      if (ids.length >= VISIBLE_CHART_LIMIT + categorizedMarketIds.size) break;
      if (!categorizedMarketIds.has(m.id)) ids.push(m.id);
    }
    return ids;
  }, [filteredAndSorted, categorizedMarketIds]);

  const priceHistoryQueries = useQueries({
    queries: chartMarketIds.map((id: string) => ({
      queryKey: [`/api/markets/${id}/price-history`, { interval: "ALL" }],
      queryFn: async () => {
        const res = await fetch(`/api/markets/${id}/price-history?interval=ALL`);
        if (!res.ok) return [];
        return res.json();
      },
      staleTime: 5 * 60 * 1000,
      retry: 1,
    })),
  });

  const priceHistoryMap = useMemo(() => {
    const map = new Map<string, Array<{ t: number; p: number }>>();
    chartMarketIds.forEach((id: string, idx: number) => {
      const query = priceHistoryQueries[idx];
      if (query?.data && Array.isArray(query.data)) map.set(id, query.data);
    });
    return map;
  }, [chartMarketIds, priceHistoryQueries]);

  const mispricingPayload = useMemo(() => {
    if (categorized.length === 0) return null;
    return categorized.map(({ category, markets: catMarkets }) => ({
      id: category.id,
      title: category.title,
      markets: catMarkets.map((m: any) => ({ name: m.name, yes_price: m.yes_price || 0 })),
    }));
  }, [categorized]);

  const { data: mispricingData } = useQuery<{ insights: Array<{ categoryId: string; team: string; currentPrice: number; direction: string; insight: string; reasoning: string }> }>({
    queryKey: ["/api/markets/mispricing-insights", mispricingPayload],
    queryFn: async () => {
      if (!mispricingPayload) return { insights: [] };
      const res = await fetch("/api/markets/mispricing-insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categories: mispricingPayload }),
      });
      if (!res.ok) return { insights: [] };
      return res.json();
    },
    enabled: !!mispricingPayload && mispricingPayload.length > 0,
    staleTime: 10 * 60 * 1000,
    retry: 1,
  });

  const mispricingInsights = useMemo(() => {
    const map = new Map<string, { team: string; currentPrice: number; direction: string; insight: string; reasoning: string }>();
    if (mispricingData?.insights) {
      for (const ins of mispricingData.insights) {
        map.set(ins.categoryId, ins);
      }
    }
    return map;
  }, [mispricingData]);

  const visibleMarketIds = useMemo(() => filteredAndSorted.map((m: any) => m.id as string), [filteredAndSorted]);

  const { data: signalAggs = {} } = useQuery<Record<string, SignalAgg>>({
    queryKey: ["/api/signals/agg", visibleMarketIds.join(",")],
    queryFn: async () => {
      if (visibleMarketIds.length === 0) return {};
      const res = await fetch(`/api/signals/agg?marketIds=${visibleMarketIds.join(",")}`);
      if (!res.ok) return {};
      return res.json();
    },
    staleTime: 15000,
    enabled: visibleMarketIds.length > 0,
  });

  const signalMutation = useMutation({
    mutationFn: async ({ marketId, signal }: { marketId: string; signal: string }) => {
      const res = await fetch("/api/signals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ marketId, fingerprint: fp, signal }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/signals/me"] });
      queryClient.invalidateQueries({ queryKey: ["/api/signals/agg"] });
      queryClient.invalidateQueries({ queryKey: ["/api/signals/leaderboard"] });
    },
  });

  const handleSignal = useCallback((marketId: string, signal: string) => {
    signalMutation.mutate({ marketId, signal });
  }, [signalMutation]);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) setSortDir(prev => prev === 'desc' ? 'asc' : 'desc');
    else { setSortBy(field); setSortDir('desc'); }
  };

  const renderMarketCard = useCallback((market: any) => (
    <MarketCard
      key={market.id}
      market={market}
      priceHistory={priceHistoryMap.get(market.id)}
      signalAgg={signalAggs[market.id]}
      userSignal={userVoteMap.get(market.id)}
      onSignal={handleSignal}
      onClick={() => onSelectMarket(market.id)}
    />
  ), [priceHistoryMap, signalAggs, userVoteMap, handleSignal, onSelectMarket]);

  const filteredUncategorized = useMemo(() => {
    const allMarkets = leagueMarkets;
    if (!searchTerm) return allMarkets;
    const term = searchTerm.toLowerCase();
    return allMarkets.filter((m: any) =>
      (m.name || '').toLowerCase().includes(term) || (m.event_title || '').toLowerCase().includes(term)
    );
  }, [leagueMarkets, searchTerm]);

  return (
    <div className="flex flex-col h-full bg-background overflow-hidden">
      <div className="px-5 sm:px-6 py-3 shrink-0 flex items-center gap-3">
        <button
          data-testid="button-back-to-portal"
          onClick={onBack}
          className="p-1 hover:bg-white/[0.05] transition-colors shrink-0"
        >
          <ArrowLeft className="w-4 h-4 text-white/40" />
        </button>
        <h1 className="text-sm font-bold font-mono text-white/90 uppercase tracking-wider">
          {league.name}
        </h1>
        <span className="text-[9px] font-mono text-white/25">
          {leagueMarkets.length} markets
        </span>
        <div className="ml-auto flex items-center gap-1.5 text-[9px] font-mono text-white/25">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Live
        </div>
      </div>

      <div className="flex-1 overflow-auto pb-6">
        {categorized.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-px bg-white/[0.04] mx-5 sm:mx-6 mt-4" style={{ gridAutoRows: "minmax(320px, auto)" }}>
            {categorized.map(({ category, markets: catMarkets }) => (
              <RaceCategorySection
                key={category.id}
                category={category}
                markets={catMarkets}
                priceHistoryMap={priceHistoryMap}
                onSelectMarket={onSelectMarket}
                leagueColor={league.accentColor}
                mispricingInsight={mispricingInsights.get(category.id)}
              />
            ))}
          </div>
        )}

        {filteredUncategorized.length > 0 && (() => {
          const isMatchFn = (m: any) => {
            const evt = (m.event_title || "").toLowerCase();
            const name = (m.name || "").toLowerCase();
            return evt.includes(" vs") || evt.includes(" v ") || name.includes(" vs") || name.includes(" v ");
          };
          const matches = filteredUncategorized.filter(isMatchFn);
          const events = filteredUncategorized.filter((m: any) => !isMatchFn(m));

          const groups = new Map<string, any[]>();
          for (const m of matches) {
            const raw = m.event_title || m.name;
            const key = raw.replace(/\s*[-–—]\s*(more markets|match winner|draw no bet|total|handicap).*$/i, "").trim();
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key)!.push(m);
          }
          const matchFixtures = Array.from(groups.entries()).map(([fixture, mkts]) => {
            const sorted = [...mkts].sort((a: any, b: any) => (b.volume || 0) - (a.volume || 0));
            return { fixture, markets: sorted, topMarket: sorted[0] };
          });

          return (
            <div className="px-5 sm:px-6 pt-5 space-y-6">
              <div className="flex items-center justify-end">
                <div className="relative">
                  <Search className="w-3 h-3 absolute left-2.5 top-2 text-white/20" />
                  <input
                    data-testid="input-search-markets"
                    className="bg-white/[0.03] border-0 py-1.5 pl-7 pr-3 text-[10px] w-44 transition-all outline-none placeholder:text-white/20 text-white/60 font-mono focus:bg-white/[0.05]"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>

              {matches.length > 0 && (
                <div>
                  {!matchesExpanded ? (
                    <div
                      data-testid="card-matches-portal"
                      onClick={() => setMatchesExpanded(true)}
                      className="group cursor-pointer relative w-full overflow-hidden transition-all duration-500"
                      style={{ aspectRatio: "3/1" }}
                    >
                      <img
                        src={portalMatchesImg}
                        alt="Matches"
                        className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                      />
                      <div
                        className="absolute inset-0"
                        style={{
                          background: "linear-gradient(to right, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,0.25) 100%)",
                        }}
                      />
                      <div
                        className="absolute bottom-0 left-0 right-0 h-[2px] transition-all duration-300 group-hover:h-1"
                        style={{ background: "linear-gradient(to right, #f59e0b, #f59e0b60, transparent)" }}
                      />
                      <div className="relative h-full flex flex-col justify-between p-4 sm:p-5">
                        <div>
                          <h2 className="text-lg sm:text-xl font-bold font-mono text-white leading-tight">Matches</h2>
                          <p className="text-[10px] font-mono text-white/40 mt-0.5">Live fixtures & match markets</p>
                        </div>
                        <div className="flex items-end justify-between gap-4">
                          <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                            <span className="text-[10px] font-mono text-white/50">
                              <span className="text-sm font-bold text-white tabular-nums">{matchFixtures.length}</span> fixture{matchFixtures.length !== 1 ? "s" : ""}
                            </span>
                            <span className="text-[10px] font-mono text-white/50">
                              <span className="text-sm font-bold text-white tabular-nums">{matches.length}</span> market{matches.length !== 1 ? "s" : ""}
                            </span>
                            {matchFixtures.length > 0 && (
                              <span className="text-[10px] font-mono text-white/50 items-center gap-1 hidden sm:flex">
                                <Swords className="w-3 h-3 text-amber-400" />
                                <span className="text-white/70 truncate max-w-[120px]">
                                  {(() => {
                                    const parts = matchFixtures[0].fixture.split(/\s+vs\.?\s+/i);
                                    return `${parts[0]?.split(" ").pop()} v ${parts[1]?.split(" ")[0]}`;
                                  })()}
                                </span>
                              </span>
                            )}
                          </div>
                          <span
                            className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider shrink-0 transition-all group-hover:gap-2 text-amber-500"
                          >
                            Enter
                            <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <button
                          onClick={() => setMatchesExpanded(false)}
                          className="flex items-center gap-2 text-[10px] font-mono text-white/40 hover:text-white/70 transition-colors"
                        >
                          <ArrowLeft className="w-3 h-3" />
                          <Swords className="w-3 h-3 text-amber-500/50" />
                          <span className="font-bold uppercase tracking-widest">Matches</span>
                          <span className="text-white/15">{matchFixtures.length}</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {matchFixtures.map(({ fixture, markets: mkts, topMarket }) => {
                          const cleanFixture = fixture.replace(/\s*[-–—]\s*(more markets|match winner|draw no bet|total|handicap).*$/i, "").trim();
                          const parts = cleanFixture.split(/\s+vs\.?\s+/i);
                          const homeTeam = parts[0]?.trim() || cleanFixture;
                          const awayTeam = parts[1]?.trim() || "";
                          const homeColor = getClubColor(homeTeam);
                          const awayColor = awayTeam ? getClubColor(awayTeam) : homeColor;
                          const mainMarket = mkts.find((m: any) => !m.name.includes("O/U") && !m.name.includes("Both Teams")) || topMarket;
                          const marketCount = mkts.length;

                          return (
                            <div
                              key={fixture}
                              data-testid={`card-match-${mainMarket.id}`}
                              className="group cursor-pointer relative overflow-hidden transition-all duration-500"
                              style={{ aspectRatio: "16/9" }}
                              onClick={() => onSelectMarket(mainMarket.id)}
                            >
                              <div className="absolute inset-0" style={{
                                background: `linear-gradient(135deg, ${homeColor}30 0%, ${homeColor}10 45%, ${awayColor}10 55%, ${awayColor}30 100%)`,
                              }} />
                              <div className="absolute inset-0" style={{
                                background: "radial-gradient(ellipse at center, rgba(255,255,255,0.03) 0%, transparent 70%)",
                              }} />
                              <div className="absolute top-0 left-0 bottom-0 w-[3px]" style={{ background: homeColor }} />
                              <div className="absolute top-0 right-0 bottom-0 w-[3px]" style={{ background: awayColor }} />
                              <div className="absolute inset-0 flex items-center justify-center p-4 z-10">
                                <div className="flex items-center gap-3">
                                  <p className="text-sm sm:text-base font-bold font-mono text-white leading-tight truncate text-right">{homeTeam}</p>
                                  <span className="text-[10px] font-mono text-white/30 uppercase tracking-wider shrink-0">vs</span>
                                  <p className="text-sm sm:text-base font-bold font-mono text-white leading-tight truncate text-left">{awayTeam}</p>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {events.length > 0 && (() => {
                const eventGroups = new Map<string, any[]>();
                for (const m of events) {
                  const key = m.event_title || m.name;
                  if (!eventGroups.has(key)) eventGroups.set(key, []);
                  eventGroups.get(key)!.push(m);
                }
                const groupedEvents = Array.from(eventGroups.entries()).map(([title, mkts]) => {
                  const sorted = [...mkts].sort((a: any, b: any) => (b.volume || 0) - (a.volume || 0));
                  return { title, markets: sorted, topMarket: sorted[0] };
                });

                return (
                  <div>
                    {!eventsExpanded ? (
                      <div
                        data-testid="card-events-portal"
                        onClick={() => setEventsExpanded(true)}
                        className="group cursor-pointer relative w-full overflow-hidden transition-all duration-500"
                        style={{ aspectRatio: "3/1" }}
                      >
                        <img
                          src={portalEventsImg}
                          alt="Events"
                          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            background: "linear-gradient(to right, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,0.25) 100%)",
                          }}
                        />
                        <div
                          className="absolute bottom-0 left-0 right-0 h-[2px] transition-all duration-300 group-hover:h-1"
                          style={{ background: "linear-gradient(to right, #a855f7, #a855f760, transparent)" }}
                        />
                        <div className="relative h-full flex flex-col justify-between p-4 sm:p-5">
                          <div>
                            <h2 className="text-lg sm:text-xl font-bold font-mono text-white leading-tight">Punts</h2>
                            <p className="text-[10px] font-mono text-white/40 mt-0.5">Season outcomes & specials</p>
                          </div>
                          <div className="flex items-end justify-between gap-4">
                            <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                              <span className="text-[10px] font-mono text-white/50">
                                <span className="text-sm font-bold text-white tabular-nums">{groupedEvents.length}</span> event{groupedEvents.length !== 1 ? "s" : ""}
                              </span>
                              <span className="text-[10px] font-mono text-white/50">
                                <span className="text-sm font-bold text-white tabular-nums">{events.length}</span> market{events.length !== 1 ? "s" : ""}
                              </span>
                              {groupedEvents.length > 0 && (
                                <span className="text-[10px] font-mono text-white/50 items-center gap-1 hidden sm:flex">
                                  <Calendar className="w-3 h-3 text-purple-400" />
                                  <span className="text-white/70 truncate max-w-[140px]">{groupedEvents[0].topMarket.name}</span>
                                </span>
                              )}
                            </div>
                            <span
                              className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider shrink-0 transition-all group-hover:gap-2 text-purple-500"
                            >
                              Enter
                              <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center justify-between mb-4">
                          <button
                            onClick={() => setEventsExpanded(false)}
                            className="flex items-center gap-2 text-[10px] font-mono text-white/40 hover:text-white/70 transition-colors"
                          >
                            <ArrowLeft className="w-3 h-3" />
                            <Calendar className="w-3 h-3 text-purple-500/50" />
                            <span className="font-bold uppercase tracking-widest">Punts</span>
                            <span className="text-white/15">{groupedEvents.length}</span>
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {groupedEvents.map(({ title, markets: mkts, topMarket }) => {
                            const color = getClubColor(topMarket.name);
                            const marketCount = mkts.length;

                            return (
                              <div
                                key={title}
                                data-testid={`card-punt-${topMarket.id}`}
                                className="group cursor-pointer relative overflow-hidden transition-all duration-500"
                                style={{ aspectRatio: "16/9" }}
                                onClick={() => onSelectMarket(topMarket.id)}
                              >
                                <img
                                  src={portalEventsImg}
                                  alt={title}
                                  className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.05]"
                                />
                                <div
                                  className="absolute inset-0"
                                  style={{
                                    background: "linear-gradient(180deg, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.75) 60%, rgba(0,0,0,0.92) 100%)",
                                  }}
                                />
                                <div className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: `linear-gradient(to right, ${color}, ${color}40, transparent)` }} />
                                <div className="absolute inset-0 flex flex-col justify-end p-4 z-10">
                                  <p className="text-sm sm:text-base font-bold font-mono text-white leading-tight mb-1 line-clamp-2">{topMarket.name}</p>
                                  {title !== topMarket.name && (
                                    <p className="text-[9px] font-mono text-white/30 truncate mb-2">{title}</p>
                                  )}
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                      <span className="text-[9px] font-mono text-white/35">{marketCount} market{marketCount !== 1 ? "s" : ""}</span>
                                      {topMarket.yes_price && (
                                        <span className="text-[9px] font-mono text-white/60 font-bold">{topMarket.yes_price}%</span>
                                      )}
                                    </div>
                                    <ChevronRight className="w-3.5 h-3.5 text-white/20 group-hover:text-white/50 transition-colors" />
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          );
        })()}
      </div>
    </div>
  );
}

function ActiveMarketView({ onBack, marketId, allMarkets = [] }: { onBack: () => void; marketId: string | null; allMarkets?: any[] }) {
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
       const controller = new AbortController();
       const timeout = setTimeout(() => controller.abort(), 120000);

       const res = await fetch(`/api/markets/${marketId}/analysis`, { 
         method: "POST",
         signal: controller.signal,
       });
       
       if (!res.ok) {
         clearTimeout(timeout);
         throw new Error("Server error");
       }

       const reader = res.body?.getReader();
       if (!reader) {
         clearTimeout(timeout);
         throw new Error("No response stream");
       }

       const decoder = new TextDecoder();
       let buffer = "";
       let receivedData = false;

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
               receivedData = true;
               setAnalysis(prev => prev + event.text);
               if (analysisRef.current) {
                 analysisRef.current.scrollTop = analysisRef.current.scrollHeight;
               }
             } else if (event.type === "done") {
               setAnalysisGenerated(true);
             } else if (event.type === "error") {
               if (!receivedData) {
                 setAnalysis("Analysis temporarily unavailable. Please try again.");
               } else {
                 setAnalysis(prev => prev + "\n\n[Analysis interrupted]");
               }
               setAnalysisGenerated(true);
             }
           } catch {}
         }
       }

       clearTimeout(timeout);

       if (receivedData) {
         setAnalysis(prev => {
           const verdictIdx = prev.indexOf("**VERDICT");
           if (verdictIdx > 0) return prev.slice(verdictIdx);
           return prev;
         });
         setAnalysisGenerated(true);
       }
     } catch (err: any) {
       const msg = err?.name === "AbortError" 
         ? "Analysis timed out. Please try again." 
         : "Failed to generate analysis. Please try again.";
       setAnalysis(msg);
       setAnalysisGenerated(true);
     } finally {
       setAnalysisLoading(false);
     }
   }, [marketId, analysisLoading]);

   const { data: market } = useQuery<any>({
     queryKey: ["/api/markets/" + marketId],
     enabled: !!marketId,
   });

   const isMatchMarket = useMemo(() => {
     if (!market) return false;
     const evt = (market.event_title || "").toLowerCase();
     const name = (market.name || "").toLowerCase();
     return evt.includes(" vs") || evt.includes(" v ") || name.includes(" vs") || name.includes(" v ");
   }, [market]);

   const siblingMarkets = useMemo(() => {
     if (!market || !isMatchMarket || !allMarkets.length) return [];
     const eventTitle = market.event_title || "";
     if (!eventTitle) return [];
     return allMarkets.filter((m: any) =>
       m.id !== marketId &&
       m.event_title === eventTitle &&
       !m.name.toLowerCase().includes("o/u") &&
       !m.name.toLowerCase().includes("over") &&
       !m.name.toLowerCase().includes("under") &&
       !m.name.toLowerCase().includes("both teams") &&
       !m.name.toLowerCase().includes("total")
     ).slice(0, 5);
   }, [market, isMatchMarket, allMarkets, marketId]);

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

   const siblingIds = useMemo(() => siblingMarkets.map((m: any) => m.id).join(","), [siblingMarkets]);
   const { data: siblingPriceHistories = {} } = useQuery<Record<string, Array<{ t: number; p: number }>>>({
     queryKey: [`sibling-price-histories`, siblingIds, timeframe],
     queryFn: async () => {
       const results: Record<string, Array<{ t: number; p: number }>> = {};
       await Promise.all(siblingMarkets.map(async (m: any) => {
         try {
           const res = await fetch(`/api/markets/${m.id}/price-history?interval=${timeframe}`);
           if (res.ok) results[m.id] = await res.json();
         } catch {}
       }));
       return results;
     },
     enabled: siblingMarkets.length > 0,
     staleTime: 2 * 60 * 1000,
   });

   const chartData = React.useMemo(() => {
     if (!rawPriceHistory.length) return [];
     return rawPriceHistory.map((point, i) => {
       const entry: any = {
         time: i,
         label: formatPriceHistoryLabel(point.t, timeframe),
         price: chartMode === "YES"
           ? Math.round(point.p * 100 * 10) / 10
           : Math.round((1 - point.p) * 100 * 10) / 10,
       };
       for (const sib of siblingMarkets) {
         const sibHistory = siblingPriceHistories[sib.id];
         if (sibHistory && sibHistory[i]) {
           entry[`sib_${sib.id}`] = chartMode === "YES"
             ? Math.round(sibHistory[i].p * 100 * 10) / 10
             : Math.round((1 - sibHistory[i].p) * 100 * 10) / 10;
         }
       }
       return entry;
     });
   }, [rawPriceHistory, chartMode, timeframe, siblingMarkets, siblingPriceHistories]);

   const siblingColors = ["#ff6b6b", "#fbbf24", "#818cf8", "#34d399", "#f472b6"];

   const yesPrice = market?.yes_price || 0;
   const noPrice = market?.no_price || 0;
   const currentPrice = chartMode === "YES" ? yesPrice : noPrice;
   const changePct = market?.change_pct || "+0%";
   const changeVal = parseFloat(changePct.replace('%', '')) || 0;
   const isPositive = chartMode === "YES" ? changeVal >= 0 : changeVal <= 0;

   return (
      <div className="flex flex-col h-full font-mono overflow-hidden transition-colors duration-300">
        
        {/* Top Header Bar */}
        <div className="border-b border-white/[0.06] shrink-0 px-3 sm:px-4 py-2 sm:py-0 sm:h-12 sm:flex sm:items-center sm:justify-between">
           <div className="flex items-center gap-2 sm:gap-4 min-w-0">
              <button data-testid="button-back" onClick={onBack} className="p-1 hover:bg-white/[0.05] border border-transparent hover:border-white/[0.06] transition-colors shrink-0">
                 <ArrowLeft className="w-4 h-4 text-white/30" />
              </button>
              {market?.icon && (
              <div className="w-7 h-7 sm:w-8 sm:h-8 bg-white/[0.03] flex items-center justify-center border border-white/[0.06] overflow-hidden shrink-0">
                 <img src={market.icon} className="w-4 h-4 sm:w-5 sm:h-5 object-contain" alt="market icon" />
              </div>
              )}
              <div className="min-w-0 flex-1">
                 <div className="flex items-center gap-2">
                    <span className="font-medium text-xs sm:text-sm text-white/90 font-mono truncate">{market?.event_title || market?.name || "Loading..."}</span>
                    <span className="bg-white/[0.05] px-1 sm:px-1.5 py-0.5 text-[9px] sm:text-[10px] text-white/40 border border-white/[0.06] font-mono uppercase shrink-0">{market?.category || "..."}</span>
                 </div>
                 {market?.event_title && market.event_title !== market.name && (
                   <div className="text-[10px] sm:text-xs text-white/30 mt-0.5 font-mono truncate">{market.name}</div>
                 )}
              </div>
              <div className="flex gap-1 shrink-0 h-7">
                 <span className="bg-emerald-500/10 text-emerald-600 px-2 sm:px-3 text-[10px] sm:text-xs font-semibold border border-emerald-500/20 font-mono flex items-center" data-testid="text-yes-price">YES {market ? `${market.yes_price}%` : "--"}</span>
                 <span className="bg-rose-500/10 text-rose-500 px-2 sm:px-3 text-[10px] sm:text-xs font-medium border border-rose-500/20 font-mono flex items-center" data-testid="text-no-price">NO {market ? `${market.no_price}%` : "--"}</span>
              </div>
           </div>

           <div className="hidden lg:flex items-center gap-8 text-[11px] text-white/30 font-mono">
              <div className="flex flex-col">
                 <span className="text-[9px] font-medium text-white/25 mb-0.5 uppercase tracking-widest">End Date</span>
                 <span className="text-white/80 font-bold tabular-nums">{market?.end_date || "--"}</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[9px] font-medium text-white/25 mb-0.5 uppercase tracking-widest">Total Vol</span>
                 <span className="text-white/80 font-bold tabular-nums">{market ? formatVolumeDisplay(market.volume) : "--"}</span>
              </div>
              <div className="flex flex-col">
                 <span className="text-[9px] font-medium text-white/25 mb-0.5 uppercase tracking-widest">Change</span>
                 <span className={cn("font-bold tabular-nums", isPositive ? "text-emerald-500" : "text-rose-500")}>{market?.change_pct || "--"}</span>
              </div>
           </div>

           <div className="hidden sm:flex items-center gap-2">
              {market?.slug && (
                <a 
                  href={`https://polymarket.com/event/${market.event_slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-white/[0.06] text-xs text-white/30 hover:text-white/90 hover:bg-white/[0.03] transition-colors font-mono uppercase"
                >
                  <Globe className="w-3.5 h-3.5" />
                  Polymarket
                </a>
              )}
              <button className="p-1.5 hover:bg-white/[0.05] text-white/30 hover:text-white/90 transition-colors" onClick={() => { toast({ title: "Display Settings", description: "Market display settings including chart type and color themes will be available in a future update." }); }}><Settings className="w-4 h-4" /></button>
           </div>
        </div>

        {/* Main Workspace */}
        <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-auto lg:overflow-hidden">
           {/* Left Section (Chart + Bottom Panel) */}
           <div className="flex flex-col flex-1 min-w-0">
              {/* Chart Section */}
              <div className="flex-[3] border-b border-white/[0.06] relative flex flex-col">
                 {/* Chart Toolbar */}
                 <div className="h-10 border-b border-white/[0.06] flex items-center px-2 sm:px-4 gap-2 sm:gap-4 bg-white/[0.02] overflow-x-auto no-scrollbar">
                    <div className="flex items-center p-0.5 border border-white/[0.06] shrink-0">
                       {["1H", "4H", "1D", "1W", "1M", "3M", "ALL"].map((tf) => (
                          <button 
                             key={tf} 
                             data-testid={`button-timeframe-${tf}`}
                             onClick={() => setTimeframe(tf)}
                             className={cn("px-2 sm:px-3 py-1 text-[10px] sm:text-[11px] font-medium transition-all font-mono", timeframe === tf ? "bg-white/10 text-white" : "text-white/30 hover:text-white/90")}
                          >{tf}</button>
                       ))}
                    </div>
                    <div className="w-px h-4 bg-white/[0.06] shrink-0" />
                    <div className="flex items-center p-0.5 border border-white/[0.06] shrink-0">
                       <button 
                          data-testid="button-chart-yes"
                          onClick={() => setChartMode("YES")}
                          className={cn("px-2 sm:px-3 py-1 text-[10px] sm:text-[11px] font-medium transition-all font-mono", chartMode === "YES" ? "bg-emerald-500/20 text-emerald-600 border border-emerald-500/30" : "text-white/30 hover:text-white/90 border border-transparent")}
                       >YES</button>
                       <button 
                          data-testid="button-chart-no"
                          onClick={() => setChartMode("NO")}
                          className={cn("px-2 sm:px-3 py-1 text-[10px] sm:text-[11px] font-medium transition-all font-mono", chartMode === "NO" ? "bg-rose-500/20 text-rose-500 border border-rose-500/30" : "text-white/30 hover:text-white/90 border border-transparent")}
                       >NO</button>
                    </div>
                    <div className="w-px h-4 bg-white/[0.06] shrink-0 hidden sm:block" />
                    <div className="hidden sm:flex items-center gap-1 shrink-0">
                       <button className="flex items-center gap-1.5 px-2 py-1 hover:bg-white/[0.05] text-white/30 hover:text-white/90 text-xs font-medium transition-colors font-mono uppercase" onClick={() => { toast({ title: "Chart Indicators", description: "Technical indicators such as SMA, VWAP, and Bollinger Bands are not yet available." }); }}>
                          <Activity className="w-3.5 h-3.5" />
                          <span>Indicators</span>
                       </button>
                    </div>
                 </div>

                 <div className="flex-1 relative p-2">
                    {/* Price Info Overlay */}
                    <div className="absolute top-4 left-4 z-10">
                       <div className="flex items-baseline gap-3">
                          <span className="text-3xl font-bold text-white/90 tabular-nums tracking-tight font-mono">{currentPrice}%</span>
                          <span className={cn("text-sm font-medium tabular-nums font-mono", isPositive ? "text-emerald-600" : "text-rose-600")}>{changePct}</span>
                       </div>
                       <div className="text-xs text-white/30 mt-1 font-mono">{market?.name || chartMode} — {chartMode} Price</div>
                       {siblingMarkets.length > 0 && (
                         <div className="flex flex-wrap items-center gap-3 mt-2">
                           <span className="flex items-center gap-1.5 text-[9px] font-mono">
                             <span className="w-3 h-[2px] shrink-0" style={{ background: chartMode === "YES" ? "#00d4aa" : "#ff6b6b" }} />
                             <span className="text-white/60 truncate max-w-[100px]">{market?.name}</span>
                           </span>
                           {siblingMarkets.map((sib: any, idx: number) => (
                             <span key={sib.id} className="flex items-center gap-1.5 text-[9px] font-mono">
                               <span className="w-3 h-[2px] shrink-0" style={{ background: siblingColors[idx % siblingColors.length] }} />
                               <span className="text-white/60 truncate max-w-[100px]">{sib.name}</span>
                               <span className="text-white/30 tabular-nums">{sib.yes_price}%</span>
                             </span>
                           ))}
                         </div>
                       )}
                    </div>

                    {isChartLoading ? (
                      <div className="flex items-center justify-center h-full text-white/30 text-sm font-mono animate-pulse">Loading price history from Polymarket...</div>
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
                             strokeWidth={1.5} 
                             dot={false}
                             activeDot={{ r: 2.5, strokeWidth: 0, fill: chartMode === "YES" ? "#00d4aa" : "#ff6b6b" }}
                             name={market?.name || "Yes"}
                          />
                          {siblingMarkets.map((sib: any, idx: number) => (
                            <Line
                              key={sib.id}
                              type="linear"
                              dataKey={`sib_${sib.id}`}
                              stroke={siblingColors[idx % siblingColors.length]}
                              strokeWidth={1.2}
                              strokeDasharray={idx === 0 ? undefined : "4 2"}
                              dot={false}
                              activeDot={{ r: 2, strokeWidth: 0, fill: siblingColors[idx % siblingColors.length] }}
                              name={sib.name}
                              connectNulls
                            />
                          ))}
                       </LineChart>
                    </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center h-full text-white/30 text-sm font-mono">No price history available for this market</div>
                    )}
                 </div>
              </div>

              {/* Bottom Panel - Market Details */}
              <div className="flex-[2] flex flex-col min-h-0">
                 {/* Tabs */}
                 <div className="flex border-b border-white/[0.06] px-4 gap-6">
                    {["Description", "Analysis", "Resolution", "Related Markets"].map((tab) => (
                       <button 
                          key={tab} 
                          data-testid={`button-tab-${tab.toLowerCase().replace(/\s/g, '-')}`}
                          onClick={() => setBottomTab(tab)}
                          className={cn(
                             "py-3 text-xs font-medium transition-colors border-b-2 font-mono uppercase tracking-wide",
                             bottomTab === tab ? "text-white/90 border-white/60" : "text-white/30 border-transparent hover:text-white/60"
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
                        <div className="flex items-center gap-4 text-xs text-white/30 font-mono border-b border-white/[0.06] pb-3">
                           <span>Volume: <span className="text-white/80 font-bold tabular-nums">{market ? formatVolumeDisplay(market.volume) : "--"}</span></span>
                           <span>End: <span className="text-white/80 font-bold tabular-nums">{market?.end_date || "--"}</span></span>
                           <span>Event: <span className="text-white/80 font-bold">{market?.event_title || "--"}</span></span>
                        </div>
                        <p className="text-xs text-white/50 leading-relaxed font-mono whitespace-pre-wrap">
                          {market?.description || "No description available."}
                        </p>
                      </div>
                    )}
                    {bottomTab === "Analysis" && (
                      <div className="space-y-3">
                        {!analysisGenerated && !analysisLoading && (
                          <div className="flex flex-col items-center justify-center py-8 gap-4">
                            <div className="text-center space-y-2">
                              <p className="text-xs text-white/50 font-mono">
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
                            <span className="text-xs text-white/30 font-mono">Analyzing market data...</span>
                          </div>
                        )}
                        {analysis && (
                          <div ref={analysisRef} className="space-y-2">
                            <div className="text-xs text-white/50 leading-relaxed font-mono prose prose-invert prose-xs max-w-none [&_h2]:text-[11px] [&_h2]:text-white/90 [&_h2]:uppercase [&_h2]:tracking-wider [&_h2]:font-bold [&_h2]:mt-4 [&_h2]:mb-2 [&_h3]:text-[11px] [&_h3]:text-white/90 [&_h3]:font-bold [&_h3]:mt-3 [&_h3]:mb-1 [&_p]:text-xs [&_p]:text-white/50 [&_p]:leading-relaxed [&_p]:mb-2 [&_ul]:text-xs [&_ul]:text-white/50 [&_li]:text-xs [&_strong]:text-white/90 [&_hr]:border-white/[0.06] [&_hr]:my-3">
                              <ReactMarkdown>{analysis}</ReactMarkdown>
                            </div>
                            {(analysisGenerated || (!analysisLoading && analysis)) && (
                              <div className="flex items-center justify-between pt-3 border-t border-white/[0.06]">
                                <span className="text-[9px] text-white/15 font-mono">{analysisGenerated ? "Based on live FPL + Polymarket data" : ""}</span>
                                <button
                                  data-testid="button-regenerate-analysis"
                                  onClick={generateAnalysis}
                                  className="flex items-center gap-1.5 px-2 py-1 text-[10px] text-white/30 hover:text-white/90 border border-white/[0.06] hover:bg-white/[0.03] font-mono uppercase transition-colors"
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
                        <p className="text-xs text-white/50 leading-relaxed font-mono">
                          This market resolves based on official results. Resolution details are included in the market description above.
                        </p>
                        <div className="grid grid-cols-2 gap-3 mt-4">
                          <div className="border border-white/[0.06] p-3">
                            <div className="text-[10px] text-white/25 uppercase mb-1 tracking-widest font-mono">Outcomes</div>
                            <div className="flex gap-2">
                              {market?.outcomes?.map((o: string, i: number) => (
                                <span key={i} className={cn("text-xs font-medium px-2 py-1 border", i === 0 ? "border-emerald-500/30 text-emerald-500" : "border-rose-500/30 text-rose-500")}>{o}</span>
                              )) || <span className="text-xs text-white/30">--</span>}
                            </div>
                          </div>
                          <div className="border border-white/[0.06] p-3">
                            <div className="text-[10px] text-white/25 uppercase mb-1 tracking-widest font-mono">Source</div>
                            <span className="text-xs text-white/80 font-bold">Polymarket</span>
                          </div>
                        </div>
                      </div>
                    )}
                    {bottomTab === "Related Markets" && (
                      <div className="text-xs text-white/50 font-mono">
                        <p>Other markets in: <span className="text-white/80 font-bold">{market?.event_title || "--"}</span></p>
                      </div>
                    )}
                 </div>
              </div>
           </div>

           {/* Right Section (Market Info + Trade Ticket) */}
           <div className="flex shrink-0 border-t lg:border-t-0 lg:border-l border-white/[0.06] w-full lg:w-[320px]">
               <div className="flex flex-col w-full h-full">
                  <div className="h-1/2 flex flex-col border-b border-white/[0.06] min-h-0">
                     <MarketInfoPanel market={market} />
                  </div>
                  <div className="h-1/2 flex flex-col min-h-0">
                     <TradeRedirectPanel market={market} />
                  </div>
               </div>
           </div>
        </div>
        
        {/* Status Bar */}
        <div className="h-7 border-t border-white/[0.06] flex items-center justify-between px-4 text-[10px] text-white/25 select-none font-mono">
           <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
              <span className="font-medium text-emerald-600">Live</span>
              <span className="text-white/15">•</span>
              <span>Polymarket Data</span>
           </div>
           <div className="flex items-center gap-4 tabular-nums">
              <span>{market ? `${market.outcomes?.length || 2} outcomes` : "--"}</span>
              <span className="text-white/15">v2.4.0</span>
           </div>
        </div>
      </div>
   );
}

export default function Markets() {
  const [activeMarket, setActiveMarket] = useState<string | null>(null);
  const [activeLeague, setActiveLeague] = useState<string | null>(null);
  const { data: markets = [], isLoading } = useQuery<any[]>({ queryKey: ["/api/markets"] });

  if (isLoading) {
    return (
      <TerminalLayout>
        <div className="flex-1 flex items-center justify-center">
          <div className="flex items-center gap-3">
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            <span className="text-muted-foreground font-mono text-sm">Loading live markets...</span>
          </div>
        </div>
      </TerminalLayout>
    );
  }

  return (
    <TerminalLayout>
      {activeMarket ? (
        <ActiveMarketView onBack={() => setActiveMarket(null)} marketId={activeMarket} allMarkets={markets} />
      ) : activeLeague ? (
        <LeagueView
          leagueId={activeLeague}
          markets={markets}
          onSelectMarket={(id: string) => setActiveMarket(id)}
          onBack={() => setActiveLeague(null)}
        />
      ) : (
        <PortalLanding
          markets={markets}
          onSelectLeague={(id: string) => setActiveLeague(id)}
        />
      )}
    </TerminalLayout>
  );
}
