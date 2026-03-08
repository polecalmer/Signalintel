import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";
import { useQuery, useQueries, useMutation, useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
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
  FileText,
  Wallet,
  Copy,
  Check,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { usePolymarketTrading } from "@/hooks/use-polymarket-trading";
import { authedFetch } from "@/lib/authed-fetch";
import mispricingTitleImg from "@/assets/images/mispricing-title.png";
import mispricingTop4Img from "@/assets/images/mispricing-top4.png";
import mispricingRelegationImg from "@/assets/images/mispricing-relegation.png";
import mispricingUclWinnerImg from "@/assets/images/mispricing-ucl-winner.png";
import mispricingUclR16Img from "@/assets/images/mispricing-ucl-r16.png";
import mispricingUclScorerImg from "@/assets/images/mispricing-ucl-scorer.png";
import portalMatchesImg from "@/assets/images/portal-matches.png";
import portalEventsImg from "@/assets/images/portal-events.png";

const MISPRICING_IMAGES: Record<string, string> = {
  "title-race": mispricingTitleImg,
  "top4-race": mispricingTop4Img,
  "relegation": mispricingRelegationImg,
  "ucl-winner": mispricingUclWinnerImg,
  "ucl-r16": mispricingUclR16Img,
  "ucl-top-scorer": mispricingUclScorerImg,
};
import { ResponsiveContainer, XAxis, YAxis, Tooltip, CartesianGrid, Line, LineChart, AreaChart, Area, ComposedChart } from "recharts";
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
    id: "nba",
    name: "NBA",
    shortName: "NBA",
    categories: ["nba"],
    icon: Trophy,
    accentColor: "#C9082A",
    tagline: "National Basketball Association",
    description: "Championship odds, MVP race, playoff matchups.",
  },
  {
    id: "nfl",
    name: "NFL",
    shortName: "NFL",
    categories: ["nfl"],
    icon: Shield,
    accentColor: "#013369",
    tagline: "National Football League",
    description: "Super Bowl odds, MVP race, division winners.",
  },
  {
    id: "seriea",
    name: "Serie A",
    shortName: "SA",
    categories: ["seriea"],
    icon: Shield,
    accentColor: "#1e6f30",
    tagline: "Italian top flight — Fantacalcio",
    description: "Scudetto race, top scorer, relegation battles.",
  },
  {
    id: "laliga",
    name: "La Liga",
    shortName: "LL",
    categories: ["laliga"],
    icon: Crown,
    accentColor: "#ee8707",
    tagline: "Spanish top flight — La Liga Fantasy",
    description: "Title race, Pichichi, European spots, relegation.",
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
  "Juventus": "#A0A0A0", "Atletico": "#CB3524", "Atlético": "#CB3524",
  "Dortmund": "#FDE100", "Borussia": "#FDE100",
  "Benfica": "#FF0000", "Monaco": "#E2001A", "Club Brugge": "#0053A0",
  "Galatasaray": "#FF0000", "Atalanta": "#1E71B8", "Leverkusen": "#E32221", "Bayer": "#E32221",
  "Sporting": "#009F4D", "Feyenoord": "#ED1C24", "Lille": "#E2001A", "Stuttgart": "#E32219",
  "Milan": "#FB090B", "AC Milan": "#FB090B", "Celtic": "#138847", "Bologna": "#1A2F6E",
  "Napoli": "#12A0D7", "Roma": "#8E1F2F", "AS Roma": "#8E1F2F",
  "Lazio": "#87D8F7", "Fiorentina": "#482E92", "Torino": "#8B0000",
  "Udinese": "#000000", "Genoa": "#A5192E", "Cagliari": "#A5192E",
  "Empoli": "#005BA6", "Verona": "#FFDD00", "Hellas Verona": "#003DA5",
  "Monza": "#E42517", "Lecce": "#FDD835", "Parma": "#FEDD00",
  "Como": "#003DA5", "Venezia": "#FF6600",
  "Villarreal": "#FFCD00", "Real Sociedad": "#0069A5", "Real Betis": "#00954C",
  "Athletic Club": "#EE2523", "Athletic Bilbao": "#EE2523",
  "Sevilla": "#D5093D", "Valencia": "#EE3524", "Celta Vigo": "#8AC3EE",
  "Osasuna": "#D91A21", "Mallorca": "#E20613", "Getafe": "#004FA3",
  "Rayo Vallecano": "#E53027", "Las Palmas": "#FFE400", "Alavés": "#003DA5",
  "Girona": "#CD2534", "Espanyol": "#007FC8", "Valladolid": "#6A0DAD",
  "Leganés": "#00529F", "Real Oviedo": "#004B9C",
  "Mbappe": "#004170", "Mbappé": "#004170", "Kane": "#DC052D", "Haaland": "#6CABDD",
  "Salah": "#C8102E", "Lewandowski": "#A50044", "Vinicius": "#FEBE10",
  "Celtics": "#007A33", "Boston": "#007A33", "Lakers": "#552583", "Warriors": "#1D428A",
  "Golden State": "#1D428A", "Nuggets": "#0E2240", "Denver": "#0E2240",
  "Bucks": "#00471B", "Milwaukee": "#00471B", "76ers": "#006BB6", "Philadelphia": "#006BB6",
  "Knicks": "#006BB6", "New York Knicks": "#006BB6", "Nets": "#000000", "Brooklyn": "#000000",
  "Bulls": "#CE1141", "Chicago": "#CE1141", "Cavaliers": "#860038", "Cleveland": "#860038",
  "Heat": "#98002E", "Miami": "#98002E", "Mavericks": "#00538C", "Dallas Mavericks": "#00538C",
  "Suns": "#1D1160", "Phoenix Suns": "#1D1160", "Clippers": "#C8102E", "LA Clippers": "#C8102E",
  "Timberwolves": "#0C2340", "Minnesota": "#0C2340", "Thunder": "#007AC1", "Oklahoma": "#007AC1",
  "Grizzlies": "#5D76A9", "Memphis": "#5D76A9", "Pelicans": "#0C2340",
  "Rockets": "#CE1141", "Houston": "#CE1141", "Pacers": "#002D62", "Indiana": "#002D62",
  "Kings": "#5A2D81", "Sacramento": "#5A2D81", "Hawks": "#E03A3E", "Atlanta": "#E03A3E",
  "Raptors": "#CE1141", "Toronto": "#CE1141", "Magic": "#0077C0", "Orlando": "#0077C0",
  "Spurs": "#C4CED4", "San Antonio": "#C4CED4",
  "Chiefs": "#E31837", "Kansas City": "#E31837", "Eagles": "#004C54", "Philadelphia Eagles": "#004C54",
  "49ers": "#AA0000", "San Francisco": "#AA0000", "Ravens": "#241773", "Baltimore": "#241773",
  "Bills": "#00338D", "Buffalo": "#00338D", "Cowboys": "#003594", "Dallas Cowboys": "#003594",
  "Dolphins": "#008E97", "Lions": "#0076B6", "Detroit": "#0076B6",
  "Packers": "#203731", "Green Bay": "#203731", "Texans": "#03202F",
  "Jets": "#125740", "Browns": "#311D00", "Bengals": "#FB4F14", "Cincinnati": "#FB4F14",
  "Steelers": "#FFB612", "Pittsburgh": "#FFB612", "Commanders": "#5A1414", "Washington": "#5A1414",
  "Bears": "#0B162A", "Vikings": "#4F2683", "Saints": "#D3BC8D", "New Orleans": "#D3BC8D",
  "Falcons": "#A71930", "Buccaneers": "#D50A0A", "Tampa Bay": "#D50A0A",
  "Panthers": "#0085CA", "Carolina": "#0085CA", "Seahawks": "#002244", "Seattle": "#002244",
  "Rams": "#003594", "Los Angeles Rams": "#003594", "Cardinals": "#97233F", "Arizona": "#97233F",
  "Chargers": "#0080C6", "Raiders": "#A5ACAF", "Las Vegas": "#A5ACAF",
  "Broncos": "#FB4F14", "Colts": "#002C5F", "Indianapolis": "#002C5F",
  "Jaguars": "#006778", "Jacksonville": "#006778", "Titans": "#0C2340", "Tennessee": "#0C2340",
  "Patriots": "#002244", "New England": "#002244",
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
    description: "Who finishes in the top four?",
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

const NBA_RACE_CATEGORIES: RaceCategory[] = [
  {
    id: "nba-champion",
    title: "NBA Champion",
    description: "Who wins the NBA Finals?",
    matchEventTitles: ["NBA Champion", "NBA Finals Winner"],
  },
  {
    id: "nba-mvp",
    title: "NBA MVP",
    description: "Most Valuable Player award race",
    matchEventTitles: ["NBA MVP", "NBA Most Valuable"],
  },
  {
    id: "nba-playoffs",
    title: "Playoffs",
    description: "Conference champions and playoff matchups",
    matchEventTitles: ["NBA Playoff", "NBA Conference", "Eastern Conference", "Western Conference"],
  },
];

const NFL_RACE_CATEGORIES: RaceCategory[] = [
  {
    id: "nfl-champion",
    title: "Super Bowl",
    description: "Who wins the Super Bowl?",
    matchEventTitles: ["Super Bowl", "NFL Champion"],
  },
  {
    id: "nfl-mvp",
    title: "NFL MVP",
    description: "Most Valuable Player award race",
    matchEventTitles: ["NFL MVP", "NFL Most Valuable"],
  },
  {
    id: "nfl-divisions",
    title: "Division Winners",
    description: "AFC and NFC division races",
    matchEventTitles: ["AFC", "NFC", "NFL Division", "NFL Playoff"],
  },
];

const SERIEA_RACE_CATEGORIES: RaceCategory[] = [
  {
    id: "seriea-scudetto",
    title: "Scudetto",
    description: "Who wins Serie A?",
    matchEventTitles: ["Serie A League Winner"],
  },
  {
    id: "seriea-top4",
    title: "Top 4 Race",
    description: "Champions League qualification",
    matchEventTitles: ["Serie A - Top 4 Finish"],
  },
  {
    id: "seriea-capocannoniere",
    title: "Capocannoniere",
    description: "Serie A top scorer race",
    matchEventTitles: ["Serie A - Top Goalscorer"],
  },
  {
    id: "seriea-relegation",
    title: "Retrocessione",
    description: "Who goes down to Serie B?",
    matchEventTitles: ["Serie A - Which Clubs Get Relegated"],
  },
];

const LALIGA_RACE_CATEGORIES: RaceCategory[] = [
  {
    id: "laliga-title",
    title: "La Liga Title",
    description: "Who wins La Liga?",
    matchEventTitles: ["La Liga Winner"],
  },
  {
    id: "laliga-top4",
    title: "Top 4 Race",
    description: "Champions League qualification",
    matchEventTitles: ["La Liga - Top 4 Finish"],
  },
  {
    id: "laliga-pichichi",
    title: "Pichichi",
    description: "La Liga top scorer race",
    matchEventTitles: ["La Liga - Top Goalscorer"],
  },
  {
    id: "laliga-relegation",
    title: "Descenso",
    description: "Who drops to Segunda División?",
    matchEventTitles: ["La Liga - Which Clubs Get Relegated"],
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
        <div className="w-full h-[1px] bg-white/[0.04]" />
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
              <span className="text-[10px] text-white/60 w-20 sm:w-24 truncate shrink-0 group-hover:text-white/90 transition-colors">{m.name}</span>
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
  const color = getClubColor(insight.team) || "#93c5fd";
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
          <p className="text-[11px] sm:text-xs text-white/90 leading-snug">{insight.insight}</p>
          {insight.reasoning && (
            <p className="text-[9px] text-white/35 mt-1">{insight.reasoning}</p>
          )}
        </div>
        <div className="shrink-0 text-right">
          <div className="text-[9px] font-bold text-white/60 mb-0.5">{insight.team}</div>
          <div className="text-lg font-bold font-mono tabular-nums" style={{ color }}>
            {insight.currentPrice}%
          </div>
          <div className="text-[8px] text-white/30">chance</div>
        </div>
      </div>
    </div>
  );
}

const UCL_BRACKET_LEFT = [
  { team1: "PSG", team2: "Chelsea" },
  { team1: "Galatasaray", team2: "Liverpool" },
  { team1: "Real Madrid", team2: "Man City" },
  { team1: "Atalanta", team2: "Bayern" },
];

const UCL_BRACKET_RIGHT = [
  { team1: "Newcastle", team2: "Barcelona" },
  { team1: "Atlético", team2: "Tottenham" },
  { team1: "Bodø/Glimt", team2: "Sporting" },
  { team1: "Leverkusen", team2: "Arsenal" },
];

function BracketTeamSlot({ name, side, onClick }: { name: string; side: "left" | "right"; onClick?: () => void }) {
  const color = getClubColor(name);
  return (
    <div
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 px-2 py-[5px] transition-all duration-200 cursor-pointer hover:bg-white/[0.05]",
        side === "left" ? "border-l-2 rounded-l-sm" : "border-r-2 rounded-r-sm flex-row-reverse"
      )}
      style={{
        borderColor: color,
        background: `linear-gradient(${side === "left" ? "to right" : "to left"}, ${color}10, transparent)`,
      }}
    >
      <div className="w-[6px] h-[6px] rounded-full shrink-0" style={{ background: color }} />
      <span className="text-[9px] font-semibold text-white/80 truncate whitespace-nowrap">{name}</span>
    </div>
  );
}

function BracketConnector({ side, matchCount }: { side: "left" | "right"; matchCount: number }) {
  return (
    <div className="flex flex-col justify-around h-full py-2">
      {Array.from({ length: matchCount / 2 }).map((_, i) => (
        <div key={i} className={cn("flex items-center", side === "left" ? "justify-end" : "justify-start")}>
          <div
            className="w-3 border-t border-b border-white/[0.08]"
            style={{
              height: "40px",
              [side === "left" ? "borderRight" : "borderLeft"]: "1px solid rgba(255,255,255,0.08)",
            }}
          />
        </div>
      ))}
    </div>
  );
}

function UCLDrawBracket({ markets, onSelectMarket }: { markets: any[]; onSelectMarket: (id: string) => void }) {
  const marketLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const m of markets) {
      const et = (m.event_title || "").toLowerCase();
      const vsMatch = et.match(/(.+?)\s+vs\.?\s+(.+)/i);
      if (vsMatch) {
        const t1 = vsMatch[1].trim();
        const t2 = vsMatch[2].trim();
        map.set(`${t1}|${t2}`, m.id);
        map.set(`${t2}|${t1}`, m.id);
      }
    }
    return map;
  }, [markets]);

  const findMarket = useCallback((team1: string, team2: string) => {
    for (const [key, id] of marketLookup.entries()) {
      const lower = key.toLowerCase();
      if (
        (lower.includes(team1.toLowerCase()) && lower.includes(team2.toLowerCase()))
      ) return id;
    }
    return undefined;
  }, [marketLookup]);

  return (
    <div data-testid="section-ucl-draw" className="bg-background flex flex-col min-h-[520px]">
      <div className="flex items-center gap-2 min-w-0 px-4 py-3 border-b border-white/[0.04]">
        <Globe className="w-3.5 h-3.5 shrink-0 text-blue-400/70" />
        <h3 className="text-[11px] font-bold text-white/80">Road to Budapest 2026</h3>
        <div className="ml-auto flex items-center gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[8px] text-white/25">Live Draw</span>
        </div>
      </div>

      <div className="flex-1 flex items-stretch px-2 py-3 overflow-x-auto">
        <div className="flex items-stretch w-full min-w-[600px]">

          <div className="flex flex-col justify-around flex-shrink-0" style={{ width: "22%" }}>
            <div className="px-1 mb-1">
              <span className="text-[7px] font-bold uppercase tracking-[0.15em] text-blue-400/50">Round of 16</span>
            </div>
            {UCL_BRACKET_LEFT.map((tie, i) => (
              <div key={i} className="flex flex-col gap-[2px] mb-2">
                <BracketTeamSlot name={tie.team1} side="left" onClick={() => { const id = findMarket(tie.team1, tie.team2); if (id) onSelectMarket(id); }} />
                <BracketTeamSlot name={tie.team2} side="left" onClick={() => { const id = findMarket(tie.team1, tie.team2); if (id) onSelectMarket(id); }} />
              </div>
            ))}
          </div>

          <div className="flex flex-col justify-around flex-shrink-0" style={{ width: "6%" }}>
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center justify-end h-[72px]">
                <svg width="100%" height="72" viewBox="0 0 30 72" preserveAspectRatio="none" className="overflow-visible">
                  <path d="M0,12 L15,12 L15,60 L0,60" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                  <path d="M15,36 L30,36" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                </svg>
              </div>
            ))}
          </div>

          <div className="flex flex-col justify-around flex-shrink-0" style={{ width: "12%" }}>
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center justify-center">
                <div className="px-2 py-1 rounded border border-white/[0.06] bg-white/[0.02]">
                  <span className="text-[8px] font-bold text-white/25 uppercase tracking-wider">QF</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col justify-around flex-shrink-0" style={{ width: "4%" }}>
            <div className="flex items-center justify-end h-full">
              <svg width="100%" height="120" viewBox="0 0 20 120" preserveAspectRatio="none" className="overflow-visible">
                <path d="M0,30 L10,30 L10,90 L0,90" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                <path d="M10,60 L20,60" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              </svg>
            </div>
          </div>

          <div className="flex flex-col justify-center items-center flex-shrink-0" style={{ width: "6%" }}>
            <div className="px-1.5 py-1 rounded border border-white/[0.06] bg-white/[0.02]">
              <span className="text-[8px] font-bold text-white/25 uppercase tracking-wider">SF</span>
            </div>
          </div>

          <div className="flex flex-col justify-center items-center flex-shrink-0" style={{ width: "8%" }}>
            <div className="flex flex-col items-center gap-1">
              <div className="w-8 h-8 rounded-full bg-gradient-to-b from-blue-500/20 to-blue-600/10 border border-blue-500/20 flex items-center justify-center">
                <Trophy className="w-4 h-4 text-blue-400/70" />
              </div>
              <span className="text-[7px] font-bold text-blue-400/50 uppercase tracking-[0.1em]">Final</span>
            </div>
          </div>

          <div className="flex flex-col justify-center items-center flex-shrink-0" style={{ width: "6%" }}>
            <div className="px-1.5 py-1 rounded border border-white/[0.06] bg-white/[0.02]">
              <span className="text-[8px] font-bold text-white/25 uppercase tracking-wider">SF</span>
            </div>
          </div>

          <div className="flex flex-col justify-around flex-shrink-0" style={{ width: "4%" }}>
            <div className="flex items-center justify-start h-full">
              <svg width="100%" height="120" viewBox="0 0 20 120" preserveAspectRatio="none" className="overflow-visible">
                <path d="M20,30 L10,30 L10,90 L20,90" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                <path d="M10,60 L0,60" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
              </svg>
            </div>
          </div>

          <div className="flex flex-col justify-around flex-shrink-0" style={{ width: "12%" }}>
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center justify-center">
                <div className="px-2 py-1 rounded border border-white/[0.06] bg-white/[0.02]">
                  <span className="text-[8px] font-bold text-white/25 uppercase tracking-wider">QF</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col justify-around flex-shrink-0" style={{ width: "6%" }}>
            {[0, 1].map((i) => (
              <div key={i} className="flex items-center justify-start h-[72px]">
                <svg width="100%" height="72" viewBox="0 0 30 72" preserveAspectRatio="none" className="overflow-visible">
                  <path d="M30,12 L15,12 L15,60 L30,60" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                  <path d="M15,36 L0,36" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                </svg>
              </div>
            ))}
          </div>

          <div className="flex flex-col justify-around flex-shrink-0" style={{ width: "22%" }}>
            <div className="px-1 mb-1 text-right">
              <span className="text-[7px] font-bold uppercase tracking-[0.15em] text-blue-400/50">Round of 16</span>
            </div>
            {UCL_BRACKET_RIGHT.map((tie, i) => (
              <div key={i} className="flex flex-col gap-[2px] mb-2">
                <BracketTeamSlot name={tie.team1} side="right" onClick={() => { const id = findMarket(tie.team1, tie.team2); if (id) onSelectMarket(id); }} />
                <BracketTeamSlot name={tie.team2} side="right" onClick={() => { const id = findMarket(tie.team1, tie.team2); if (id) onSelectMarket(id); }} />
              </div>
            ))}
          </div>

        </div>
      </div>

      <div className="px-4 py-2 border-t border-white/[0.04] flex items-center justify-center">
        <span className="text-[8px] text-white/20 uppercase tracking-wider">Teams play 2nd leg at home</span>
      </div>
    </div>
  );
}

function LeagueStandingsTable({ leagueId }: { leagueId: string }) {
  const { data, isLoading, isError, refetch } = useQuery<{ league: string; teams: Array<{ position: number; name: string; played: number; won: number; drawn: number; lost: number; gf: number; ga: number; gd: number; points: number }> }>({
    queryKey: [`/api/league-standings/${leagueId}`],
    queryFn: async () => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const res = await fetch(`/api/league-standings/${leagueId}`, { signal: controller.signal });
      clearTimeout(timeout);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const teams = data?.teams || [];

  return (
    <div className="bg-white/[0.02] border border-white/[0.06] overflow-hidden flex flex-col min-h-[400px]">
      <div className="px-3 py-2.5 border-b border-white/[0.06] flex items-center gap-2">
        <Trophy className="w-3.5 h-3.5 text-amber-400/70" />
        <span className="text-[10px] font-bold uppercase tracking-wider text-white/50">Standings</span>
        <span className="text-[8px] text-white/20 ml-auto">Live</span>
      </div>

      {isError ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-2 p-4">
          <span className="text-[10px] text-white/30">Failed to load standings</span>
          <button onClick={() => refetch()} className="text-[9px] text-indigo-400/70 hover:text-indigo-400 transition-colors" data-testid="button-retry-standings">Retry</button>
        </div>
      ) : isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-4 h-4 animate-spin text-white/20" />
        </div>
      ) : (
        <div className="flex-1 overflow-auto">
          <table className="w-full text-[9px] font-mono" data-testid="table-league-standings">
            <thead>
              <tr className="text-white/30 border-b border-white/[0.04]">
                <th className="text-left py-1.5 px-2 w-5">#</th>
                <th className="text-left py-1.5 px-1">Team</th>
                <th className="text-center py-1.5 px-1 w-6">P</th>
                <th className="text-center py-1.5 px-1 w-6">W</th>
                <th className="text-center py-1.5 px-1 w-6">D</th>
                <th className="text-center py-1.5 px-1 w-6">L</th>
                <th className="text-center py-1.5 px-1 w-8 hidden sm:table-cell">GD</th>
                <th className="text-right py-1.5 px-2 w-8 font-bold">Pts</th>
              </tr>
            </thead>
            <tbody>
              {teams.map((t) => {
                const zoneColor =
                  t.position <= 4 ? "border-l-2 border-l-emerald-500/40" :
                  t.position === 5 || t.position === 6 ? "border-l-2 border-l-blue-400/30" :
                  t.position >= (teams.length - 2) ? "border-l-2 border-l-red-500/40" :
                  "border-l-2 border-l-transparent";

                const teamColor = CLUB_COLORS[t.name] || CLUB_COLORS[t.name.split(" ")[0]] || undefined;

                return (
                  <tr
                    key={t.position}
                    className={cn(
                      "hover:bg-white/[0.03] transition-colors",
                      zoneColor
                    )}
                    data-testid={`row-standing-${t.position}`}
                  >
                    <td className="py-1 px-2 text-white/25">{t.position}</td>
                    <td className="py-1 px-1 text-white/70 truncate max-w-[90px]">
                      <span className="flex items-center gap-1.5">
                        {teamColor && (
                          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: teamColor }} />
                        )}
                        {t.name}
                      </span>
                    </td>
                    <td className="py-1 px-1 text-center text-white/25">{t.played}</td>
                    <td className="py-1 px-1 text-center text-white/40">{t.won}</td>
                    <td className="py-1 px-1 text-center text-white/25">{t.drawn}</td>
                    <td className="py-1 px-1 text-center text-white/25">{t.lost}</td>
                    <td className="py-1 px-1 text-center text-white/30 hidden sm:table-cell">{t.gd > 0 ? `+${t.gd}` : t.gd}</td>
                    <td className="py-1 px-2 text-right font-bold text-white/60">{t.points}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="px-2 py-1.5 border-t border-white/[0.04] flex gap-3 text-[7px] text-white/20">
            <span className="flex items-center gap-1"><span className="w-1.5 h-3 bg-emerald-500/40 rounded-sm" /> UCL</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-3 bg-blue-400/30 rounded-sm" /> UEL</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-3 bg-red-500/40 rounded-sm" /> Relegation</span>
          </div>
        </div>
      )}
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
        <h3 className="text-[10px] font-bold text-white/80">{category.title}</h3>
        <span className="text-[9px] text-white/20">{markets.length}</span>
      </div>

      <div className="px-3 pb-3 flex-1 flex flex-col">
        <p className="text-[8px] text-white/25 mb-3">{category.description}</p>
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
      className="group cursor-pointer relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/50"
      style={{
        background: `linear-gradient(145deg, ${color}20 0%, ${color}08 50%, ${color}15 100%)`,
        borderRadius: "1.25rem",
        border: `1px solid ${color}10`,
      }}
    >
      <div className="absolute inset-0 opacity-15 pointer-events-none" style={{ background: `radial-gradient(ellipse at 90% 10%, ${color}30 0%, transparent 50%)` }} />
      <div className="relative p-5 pb-3">
        <div className="flex items-start justify-between gap-3 mb-1">
          <h3 className="text-[13px] font-semibold text-white/80 group-hover:text-white transition-colors leading-snug line-clamp-2" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }} data-testid={`text-market-name-${market.id}`}>
            {market.name}
          </h3>
          <div className="shrink-0 text-right">
            <div className="text-2xl font-bold tabular-nums" style={{ color, fontFamily: "system-ui, -apple-system, sans-serif" }} data-testid={`text-yes-${market.id}`}>
              {yesPrice}%
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {market.event_title && market.event_title !== market.name && (
            <span className="text-[10px] text-white/25" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{market.event_title}</span>
          )}
          <span className={cn(
            "text-[10px] font-medium tabular-nums",
            isPositive ? "text-emerald-400/70" : "text-rose-400/70"
          )} style={{ fontFamily: "system-ui, -apple-system, sans-serif" }} data-testid={`text-change-${market.id}`}>
            {market.change_pct || "+0%"}
          </span>
        </div>
      </div>

      <div className="relative px-3 pb-1">
        <div className="h-[70px] overflow-hidden" style={{ background: `${color}06`, borderRadius: "0.75rem" }}>
          <MiniSparkline data={priceHistory || []} color={color} height={70} />
        </div>
      </div>

      <div className="relative px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <div
            onClick={(e) => { e.stopPropagation(); onSignal(market.id, "yes_too_low"); }}
            className={cn(
              "p-1.5 transition-all cursor-pointer rounded-lg",
              userSignal === "yes_too_low"
                ? "text-emerald-400 bg-emerald-500/15"
                : "text-white/15 hover:text-emerald-400/60 hover:bg-emerald-500/10"
            )}
            data-testid={`button-signal-low-${market.id}`}
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </div>
          <div
            onClick={(e) => { e.stopPropagation(); onSignal(market.id, "yes_too_high"); }}
            className={cn(
              "p-1.5 transition-all cursor-pointer rounded-lg",
              userSignal === "yes_too_high"
                ? "text-rose-400 bg-rose-500/15"
                : "text-white/15 hover:text-rose-400/60 hover:bg-rose-500/10"
            )}
            data-testid={`button-signal-high-${market.id}`}
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </div>
          {signalAgg && signalAgg.total > 0 && (
            <span className="text-[9px] text-white/20 ml-1" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
              {signalAgg.total} signal{signalAgg.total !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        <span className="text-[9px] text-white/15 tabular-nums" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }} data-testid={`text-volume-${market.id}`}>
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

function MarketSummaryStrip({ market }: { market: any }) {
  if (!market) return null;
  const sf = { fontFamily: "system-ui, -apple-system, sans-serif" } as const;
  const yesPercent = market.yes_price || 50;
  const noPercent = market.no_price || 50;
  const changePct = market.change_pct || "--";
  const isUp = changePct.startsWith?.("+");
  const clubColor = getClubColor(market.name);

  return (
    <div className="flex items-center gap-3 sm:gap-5 px-3 sm:px-5 py-2.5 overflow-x-auto no-scrollbar shrink-0"
      style={{ background: 'linear-gradient(135deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0.005) 100%)', borderBottom: '1px solid rgba(255,255,255,0.04)', backdropFilter: 'blur(12px)' }}>
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg" style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.1)' }}>
          <span className="text-emerald-400 text-xs font-bold tabular-nums" style={sf}>{yesPercent}¢</span>
          <span className="text-[8px] text-emerald-400/40 font-semibold tracking-wider" style={sf}>YES</span>
        </div>
        <div className="w-24 h-2 rounded-full overflow-hidden flex" style={{ background: 'rgba(255,255,255,0.03)', boxShadow: 'inset 0 1px 2px rgba(0,0,0,0.3)' }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${yesPercent}%`, background: `linear-gradient(90deg, ${clubColor}80, ${clubColor})`, boxShadow: `0 0 8px ${clubColor}40` }} />
          <div className="flex-1" />
          <div className="h-full bg-rose-500/60 rounded-full transition-all" style={{ width: `${noPercent}%`, boxShadow: '0 0 8px rgba(244,63,94,0.2)' }} />
        </div>
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg" style={{ background: 'rgba(244,63,94,0.06)', border: '1px solid rgba(244,63,94,0.1)' }}>
          <span className="text-[8px] text-rose-400/40 font-semibold tracking-wider" style={sf}>NO</span>
          <span className="text-rose-400 text-xs font-bold tabular-nums" style={sf}>{noPercent}¢</span>
        </div>
      </div>

      <div className="w-px h-5 shrink-0 hidden sm:block" style={{ background: 'linear-gradient(180deg, transparent, rgba(255,255,255,0.06), transparent)' }} />

      <div className="flex items-center gap-4 sm:gap-5 shrink-0">
        <div className="flex flex-col items-start gap-0.5">
          <span className="text-[7px] text-white/15 uppercase tracking-widest leading-none font-semibold" style={sf}>Volume</span>
          <span className="text-[11px] text-white/70 font-semibold tabular-nums" style={sf}>{formatVolumeDisplay(market.volume || 0)}</span>
        </div>
        <div className="flex flex-col items-start gap-0.5">
          <span className="text-[7px] text-white/15 uppercase tracking-widest leading-none font-semibold" style={sf}>24h Chg</span>
          <span className={cn("text-[11px] font-bold tabular-nums", isUp ? "text-emerald-400" : changePct === "--" ? "text-white/40" : "text-rose-400")} style={sf}>{changePct}</span>
        </div>
        <div className="flex-col items-start gap-0.5 hidden sm:flex">
          <span className="text-[7px] text-white/15 uppercase tracking-widest leading-none font-semibold" style={sf}>Expires</span>
          <span className="text-[11px] text-white/50 tabular-nums" style={sf}>{market.end_date || "--"}</span>
        </div>
        <div className="flex-col items-start gap-0.5 hidden md:flex">
          <span className="text-[7px] text-white/15 uppercase tracking-widest leading-none font-semibold" style={sf}>Market</span>
          <span className="text-[11px] uppercase tracking-wide font-medium" style={{ ...sf, color: `${clubColor}90` }}>{market.category || "--"}</span>
        </div>
      </div>

      <div className="flex-1" />

      {market.slug && (
        <a
          data-testid="link-polymarket"
          href={`https://polymarket.com/event/${market.event_slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-medium transition-all duration-200 shrink-0"
          style={{ ...sf, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.35)' }}
          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = 'rgba(255,255,255,0.7)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; e.currentTarget.style.color = 'rgba(255,255,255,0.35)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.06)'; }}
        >
          <Globe className="w-3 h-3" />
          <span className="hidden sm:inline">Polymarket</span>
        </a>
      )}
    </div>
  );
}

function TradePanel({ market }: { market?: any }) {
  const { setupStep, loading, error, isReady, isEnabled, eoaAddress, safeAddress, deploySafe, deriveCredentials, setApprovals, placeOrder, fetchOpenOrders, fetchTrades, cancelOrder, cancelAllOrders, clearError } = usePolymarketTrading();
  const { user } = useAuth();
  const [side, setSide] = useState<"YES" | "NO">("YES");
  const [amount, setAmount] = useState("");
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [copied, setCopied] = useState(false);
  const [orderType, setOrderType] = useState<"GTC" | "FOK">("GTC");
  const [activeTab, setActiveTab] = useState<"trade" | "orders" | "history">("trade");
  const [openOrders, setOpenOrders] = useState<any[]>([]);
  const [trades, setTrades] = useState<any[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const sf = { fontFamily: "system-ui, -apple-system, sans-serif" } as const;
  const privyId = user?.id;

  const { data: balanceData } = useQuery<{ usdc: string; usdcFormatted: string }>({
    queryKey: ["/api/polymarket/balance", privyId],
    queryFn: async () => {
      if (!privyId) return { usdc: "0", usdcFormatted: "0.00" };
      const res = await authedFetch("/api/polymarket/balance");
      if (!res.ok) return { usdc: "0", usdcFormatted: "0.00" };
      return res.json();
    },
    enabled: !!privyId,
    refetchInterval: 30000,
  });

  const usdcBalance = parseFloat(balanceData?.usdcFormatted || "0");
  const usdcBalanceStr = balanceData?.usdcFormatted || "0.00";

  const yesPrice = market?.yes_price ? market.yes_price / 100 : 0.5;
  const noPrice = market?.no_price ? market.no_price / 100 : 0.5;
  const currentPrice = side === "YES" ? yesPrice : noPrice;
  const shares = amount ? parseFloat(amount) / currentPrice : 0;
  const potentialReturn = shares ? (shares - parseFloat(amount || "0")).toFixed(2) : "0.00";
  const returnPct = amount && parseFloat(amount) > 0 ? ((parseFloat(potentialReturn) / parseFloat(amount)) * 100).toFixed(0) : "0";

  const yesTokenId = market?.clobTokenIds?.[0];
  const noTokenId = market?.clobTokenIds?.[1];
  const tokenId = side === "YES" ? yesTokenId : noTokenId;

  const loadOrders = useCallback(async () => {
    if (!isReady) return;
    setOrdersLoading(true);
    try {
      const [o, t] = await Promise.all([fetchOpenOrders(), fetchTrades()]);
      setOpenOrders(o);
      setTrades(t);
    } catch {} finally {
      setOrdersLoading(false);
    }
  }, [isReady, fetchOpenOrders, fetchTrades]);

  useEffect(() => {
    if ((activeTab === "orders" || activeTab === "history") && isReady) {
      loadOrders();
    }
  }, [activeTab, isReady]);

  const insufficientFunds = amount ? parseFloat(amount) > usdcBalance : false;

  const handleTrade = async () => {
    if (!isReady) return;
    if (!tokenId || !amount || parseFloat(amount) <= 0 || currentPrice <= 0) return;
    const usdcAmount = parseFloat(amount);
    if (usdcAmount > usdcBalance) {
      toast({ title: "Insufficient balance", description: `You have $${usdcBalanceStr} USDC available`, variant: "destructive" });
      return;
    }
    const shareSize = usdcAmount / currentPrice;
    if (shareSize < 0.01) return;
    try {
      const result = await placeOrder({
        tokenId,
        side: "BUY",
        price: currentPrice,
        size: parseFloat(shareSize.toFixed(2)),
        orderType,
        negRisk: market?.negRisk ?? false,
      });
      setOrderPlaced(true);
      toast({ title: "Order placed", description: `${side} ${orderType} order for $${amount} submitted` });
      setTimeout(() => setOrderPlaced(false), 3000);

      if (market && result) {
        try {
          await fetch("/api/trades", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              market_id: market.id,
              side: side.toLowerCase(),
              amount: usdcAmount,
              price: currentPrice,
              shares: parseFloat(shareSize.toFixed(2)),
              status: "filled",
            }),
          });
          queryClient.invalidateQueries({ queryKey: ["/api/trades"] });
        } catch {}
      }

      setAmount("");
      queryClient.invalidateQueries({ queryKey: ["/api/polymarket/balance"] });
    } catch (err: any) {
      toast({ title: "Order failed", description: err?.message || "Something went wrong", variant: "destructive" });
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    try {
      await cancelOrder(orderId);
      toast({ title: "Order cancelled" });
      loadOrders();
    } catch {
      toast({ title: "Cancel failed", variant: "destructive" });
    }
  };

  const polymarketUrl = market?.event_slug
    ? `https://polymarket.com/event/${market.event_slug}`
    : "https://polymarket.com";

  const SETUP_STEPS = [
    { key: "deploy", label: "Create Trading Account", desc: "Set up Polymarket Safe" },
    { key: "credentials", label: "API Access", desc: "Generate trading keys" },
    { key: "approve", label: "Token Approvals", desc: "Authorize USDC spending" },
  ];

  const stepIndex = setupStep === "deploy" ? 0 : setupStep === "credentials" ? 1 : setupStep === "approve" ? 2 : 3;

  if (!isEnabled || setupStep === "connect") {
    return (
      <div className="flex flex-col h-full bg-white/[0.01]">
        <div className="px-4 py-3 border-b border-white/[0.04]">
          <span className="text-xs font-semibold text-white/50" style={sf}>Trade</span>
        </div>
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6">
          <div className="space-y-5 max-w-[260px]">
            <div className="w-12 h-12 mx-auto bg-white/[0.04] rounded-2xl flex items-center justify-center">
              <Globe className="w-6 h-6 text-white/25" />
            </div>
            <div className="space-y-2">
              <p className="text-sm text-white/80 font-medium" style={sf}>Trade on Polymarket</p>
              <p className="text-xs text-white/30 leading-relaxed" style={sf}>
                {!isEnabled ? "In-app trading is being set up. Trade directly on Polymarket for now." : "Connect your wallet to enable in-app trading."}
              </p>
            </div>
            <a
              data-testid="link-trade-polymarket"
              href={polymarketUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-2 w-full bg-white/90 text-black hover:bg-white font-bold h-11 text-sm rounded-xl transition-colors"
              style={sf}
            >
              <Globe className="w-4 h-4" />
              Open Polymarket
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!isReady) {
    return (
      <div className="flex flex-col h-full bg-white/[0.01]">
        <div className="px-4 py-3 border-b border-white/[0.04]">
          <span className="text-xs font-semibold text-white/50" style={sf}>Setup Trading</span>
        </div>
        <div className="p-4 flex flex-col gap-2.5 flex-1">
          {SETUP_STEPS.map((step, i) => {
            const isActive = i === stepIndex;
            const isDone = i < stepIndex;
            return (
              <div key={step.key} className={cn("flex items-center gap-3 p-3 rounded-xl transition-all", isActive ? "bg-blue-500/10 border border-blue-500/20" : isDone ? "bg-white/[0.02] border border-white/[0.04]" : "bg-white/[0.01] border border-transparent opacity-40")} style={sf}>
                <div className={cn("w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0", isDone ? "bg-emerald-500/20 text-emerald-400" : isActive ? "bg-blue-500/20 text-blue-400" : "bg-white/5 text-white/30")}>
                  {isDone ? "✓" : i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={cn("text-xs font-medium", isDone ? "text-emerald-400/70" : isActive ? "text-white/90" : "text-white/30")}>{step.label}</p>
                  <p className="text-[10px] text-white/25">{step.desc}</p>
                </div>
                {isActive && (
                  <button
                    data-testid={`button-setup-${step.key}`}
                    disabled={loading}
                    onClick={() => {
                      clearError();
                      if (step.key === "deploy") deploySafe().catch(() => {});
                      else if (step.key === "credentials") deriveCredentials().catch(() => {});
                      else if (step.key === "approve") setApprovals().catch(() => {});
                    }}
                    className="h-8 px-4 text-[11px] font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-1.5 shrink-0"
                  >
                    {loading && <Loader2 className="w-3 h-3 animate-spin" />}
                    {loading ? "..." : "Start"}
                  </button>
                )}
              </div>
            );
          })}
          {error && (
            <div className="mt-1 p-2.5 bg-red-500/10 rounded-xl border border-red-500/10">
              <p className="text-[11px] text-red-400" style={sf}>{error}</p>
            </div>
          )}
          <div className="mt-auto pt-3">
            <a href={polymarketUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 text-[11px] text-white/30 hover:text-white/50 transition-colors" style={sf}>
              <ExternalLink className="w-3 h-3" />
              Or trade on Polymarket
            </a>
          </div>
        </div>
      </div>
    );
  }

  const copyAddress = () => {
    if (safeAddress) {
      navigator.clipboard.writeText(safeAddress);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="flex flex-col h-full bg-white/[0.01]">
      <div className="px-4 py-2.5 flex items-center justify-between border-b border-white/[0.04] shrink-0">
        <div className="flex gap-1 p-0.5 bg-white/[0.03] rounded-lg">
          {(["trade", "orders", "history"] as const).map((tab) => (
            <button
              key={tab}
              data-testid={`button-tab-${tab}`}
              onClick={() => setActiveTab(tab)}
              className={cn("px-3 py-1.5 text-[11px] font-medium rounded-md transition-all capitalize", activeTab === tab ? "bg-white/[0.1] text-white/90 shadow-sm" : "text-white/30 hover:text-white/60")}
              style={sf}
            >
              {tab}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
          <span className="text-[10px] text-emerald-400/70" style={sf}>Ready</span>
        </div>
      </div>

      {activeTab === "trade" && (
        <div className="flex-1 flex flex-col overflow-y-auto">
          {safeAddress && (
            <div className="bg-white/[0.02] px-4 py-2 border-b border-white/[0.03] space-y-1.5" style={sf}>
              <div className="flex items-center gap-2">
                <Wallet className="w-3.5 h-3.5 text-white/20 shrink-0" />
                <span className="font-mono text-[10px] text-white/35 truncate flex-1 select-all" data-testid="text-safe-address">{safeAddress}</span>
                <button
                  data-testid="button-copy-address"
                  onClick={copyAddress}
                  className="text-[10px] text-white/30 hover:text-white/70 transition-colors shrink-0 flex items-center gap-1"
                >
                  {copied ? <><Check className="w-3 h-3 text-emerald-400" /><span className="text-emerald-400">Copied</span></> : <><Copy className="w-3 h-3" />Copy</>}
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-white/30">Available Balance</span>
                <span className="text-[11px] text-white/70 font-semibold tabular-nums" data-testid="text-usdc-balance">${usdcBalanceStr} USDC</span>
              </div>
            </div>
          )}

          <div className="px-4 pt-4 pb-3">
            <div className="flex gap-2">
              <button
                data-testid="button-trade-yes"
                onClick={() => setSide("YES")}
                className={cn(
                  "flex-1 h-11 rounded-xl text-sm font-bold transition-all border-2",
                  side === "YES"
                    ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/40 shadow-[0_0_12px_rgba(16,185,129,0.1)]"
                    : "text-white/30 border-white/[0.06] hover:border-white/[0.12] hover:text-white/50"
                )}
                style={sf}
              >
                YES {market?.yes_price ? `${market.yes_price}¢` : ""}
              </button>
              <button
                data-testid="button-trade-no"
                onClick={() => setSide("NO")}
                className={cn(
                  "flex-1 h-11 rounded-xl text-sm font-bold transition-all border-2",
                  side === "NO"
                    ? "bg-rose-500/15 text-rose-400 border-rose-500/40 shadow-[0_0_12px_rgba(244,63,94,0.1)]"
                    : "text-white/30 border-white/[0.06] hover:border-white/[0.12] hover:text-white/50"
                )}
                style={sf}
              >
                NO {market?.no_price ? `${market.no_price}¢` : ""}
              </button>
            </div>
          </div>

          <div className="px-4 pb-3">
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11px] text-white/35 font-medium" style={sf}>Order Type</label>
              <div className="flex gap-0.5 p-0.5 bg-white/[0.03] rounded-lg">
                <button
                  data-testid="button-order-limit"
                  onClick={() => setOrderType("GTC")}
                  className={cn("px-3 py-1 text-[10px] font-medium rounded-md transition-all", orderType === "GTC" ? "bg-white/[0.1] text-white/80" : "text-white/30 hover:text-white/50")}
                  style={sf}
                >
                  Limit
                </button>
                <button
                  data-testid="button-order-market"
                  onClick={() => setOrderType("FOK")}
                  className={cn("px-3 py-1 text-[10px] font-medium rounded-md transition-all", orderType === "FOK" ? "bg-white/[0.1] text-white/80" : "text-white/30 hover:text-white/50")}
                  style={sf}
                >
                  Market
                </button>
              </div>
            </div>
          </div>

          <div className="px-4 pb-3">
            <label className="text-[11px] text-white/35 font-medium mb-1.5 block" style={sf}>Amount (USDC)</label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-white/30 text-sm font-medium">$</span>
              <input
                data-testid="input-trade-amount"
                type="number"
                min="0"
                max={usdcBalance}
                step="0.01"
                value={amount}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "") { setAmount(""); return; }
                  const num = parseFloat(val);
                  if (!isNaN(num) && num > usdcBalance) {
                    setAmount(usdcBalance.toFixed(2));
                  } else {
                    setAmount(val);
                  }
                }}
                placeholder="0.00"
                className="w-full h-11 pl-8 pr-4 bg-white/[0.04] rounded-xl text-sm text-white/90 placeholder:text-white/15 outline-none border border-white/[0.06] focus:border-blue-500/40 focus:ring-1 focus:ring-blue-500/20 transition-all tabular-nums"
                style={sf}
              />
            </div>
            {usdcBalance > 0 && (
              <div className="flex items-center justify-end mt-1">
                <button
                  data-testid="button-max-amount"
                  onClick={() => setAmount(usdcBalance.toFixed(2))}
                  className="text-[10px] text-blue-400/70 hover:text-blue-400 font-medium transition-colors"
                  style={sf}
                >
                  MAX
                </button>
              </div>
            )}
            <div className="flex gap-1.5 mt-2">
              {["5", "10", "25", "50", "100"].map((v) => (
                <button
                  key={v}
                  data-testid={`button-amount-${v}`}
                  onClick={() => {
                    const val = parseFloat(v);
                    setAmount(val > usdcBalance ? usdcBalance.toFixed(2) : v);
                  }}
                  className={cn(
                    "flex-1 h-7 text-[10px] font-medium rounded-lg transition-all border",
                    amount === v
                      ? "bg-white/[0.08] border-white/[0.12] text-white/70"
                      : "bg-white/[0.02] border-white/[0.04] text-white/35 hover:bg-white/[0.06] hover:text-white/50"
                  )}
                  style={sf}
                >
                  ${v}
                </button>
              ))}
            </div>
          </div>

          <div className="px-4 pb-4 mt-auto">
            <div className="bg-white/[0.025] rounded-xl p-3.5 space-y-2 border border-white/[0.04] mb-3">
              <div className="flex justify-between text-[11px]" style={sf}>
                <span className="text-white/30">Order type</span>
                <span className="text-white/60 font-medium">{orderType === "GTC" ? "Limit (GTC)" : "Market (FOK)"}</span>
              </div>
              <div className="flex justify-between text-[11px]" style={sf}>
                <span className="text-white/30">Price</span>
                <span className="text-white/60 font-medium tabular-nums">{(currentPrice * 100).toFixed(1)}¢</span>
              </div>
              <div className="flex justify-between text-[11px]" style={sf}>
                <span className="text-white/30">Shares</span>
                <span className="text-white/60 font-medium tabular-nums">{shares.toFixed(2)}</span>
              </div>
              <div className="w-full h-px bg-white/[0.04]" />
              <div className="flex justify-between text-[11px]" style={sf}>
                <span className="text-white/40 font-medium">Potential return</span>
                <span className={cn("font-bold tabular-nums", parseFloat(potentialReturn) > 0 ? "text-emerald-400" : "text-white/50")}>
                  +${potentialReturn} {parseFloat(potentialReturn) > 0 && <span className="text-emerald-400/60 font-normal">({returnPct}%)</span>}
                </span>
              </div>
            </div>

            <button
              data-testid="button-place-order"
              onClick={handleTrade}
              disabled={loading || !isReady || !tokenId || !amount || parseFloat(amount) <= 0 || insufficientFunds}
              className={cn(
                "w-full h-12 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-2",
                orderPlaced
                  ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                  : insufficientFunds
                    ? "bg-red-500/20 text-red-400 border border-red-500/20 cursor-not-allowed"
                    : side === "YES"
                      ? "bg-emerald-500 hover:bg-emerald-400 text-black shadow-lg shadow-emerald-500/20 disabled:opacity-30 disabled:shadow-none disabled:hover:bg-emerald-500"
                      : "bg-rose-500 hover:bg-rose-400 text-white shadow-lg shadow-rose-500/20 disabled:opacity-30 disabled:shadow-none disabled:hover:bg-rose-500"
              )}
              style={sf}
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {orderPlaced ? "Order Placed ✓" : loading ? "Placing..." : insufficientFunds ? "Insufficient Balance" : `Buy ${side}`}
            </button>

            {error && (
              <p className="text-[10px] text-red-400/70 text-center mt-2" style={sf}>{error}</p>
            )}

            {!tokenId && market && (
              <div className="text-center mt-2">
                <a href={polymarketUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] text-white/25 hover:text-white/40 flex items-center justify-center gap-1 transition-colors" style={sf}>
                  <ExternalLink className="w-3 h-3" />
                  Trade on Polymarket
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "orders" && (
        <div className="px-4 pb-4 pt-3 flex flex-col gap-2.5 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-white/40 font-medium" style={sf}>Open Orders</span>
            <div className="flex gap-2">
              {openOrders.length > 0 && (
                <button
                  data-testid="button-cancel-all"
                  onClick={async () => {
                    await cancelAllOrders();
                    toast({ title: "All orders cancelled" });
                    loadOrders();
                  }}
                  disabled={loading}
                  className="text-[10px] text-red-400/60 hover:text-red-400 transition-colors font-medium"
                  style={sf}
                >
                  Cancel All
                </button>
              )}
              <button
                data-testid="button-refresh-orders"
                onClick={loadOrders}
                disabled={ordersLoading}
                className="text-[10px] text-white/30 hover:text-white/60 transition-colors"
                style={sf}
              >
                {ordersLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : "Refresh"}
              </button>
            </div>
          </div>

          {ordersLoading && openOrders.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-white/20" />
            </div>
          ) : openOrders.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-xs text-white/20" style={sf}>No open orders</p>
            </div>
          ) : (
            <div className="space-y-2">
              {openOrders.map((order: any, i: number) => (
                <div key={order.id || i} className="bg-white/[0.025] rounded-xl p-3 space-y-1.5 border border-white/[0.04]" data-testid={`order-open-${i}`}>
                  <div className="flex items-center justify-between">
                    <span className={cn("text-[11px] font-bold", order.side === "BUY" ? "text-emerald-400" : "text-red-400")} style={sf}>
                      {order.side || "BUY"}
                    </span>
                    <button
                      data-testid={`button-cancel-order-${i}`}
                      onClick={() => handleCancelOrder(order.id)}
                      disabled={loading}
                      className="text-[10px] text-red-400/50 hover:text-red-400 transition-colors px-2 py-0.5 bg-red-500/5 hover:bg-red-500/10 rounded-md font-medium"
                      style={sf}
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="flex justify-between text-[10px]" style={sf}>
                    <span className="text-white/30">Price</span>
                    <span className="text-white/60 tabular-nums">{parseFloat(order.price || 0).toFixed(2)}¢</span>
                  </div>
                  <div className="flex justify-between text-[10px]" style={sf}>
                    <span className="text-white/30">Size</span>
                    <span className="text-white/60 tabular-nums">{order.original_size || order.size || "--"}</span>
                  </div>
                  <div className="flex justify-between text-[10px]" style={sf}>
                    <span className="text-white/30">Filled</span>
                    <span className="text-white/60 tabular-nums">{order.size_matched || "0"}</span>
                  </div>
                  {order.asset_id && (
                    <p className="text-[9px] text-white/15 truncate font-mono pt-0.5" title={order.asset_id}>
                      {order.asset_id.slice(0, 20)}...
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "history" && (
        <div className="px-4 pb-4 pt-3 flex flex-col gap-2.5 flex-1 overflow-y-auto">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-white/40 font-medium" style={sf}>Trade History</span>
            <button
              data-testid="button-refresh-history"
              onClick={loadOrders}
              disabled={ordersLoading}
              className="text-[10px] text-white/30 hover:text-white/60 transition-colors"
              style={sf}
            >
              {ordersLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : "Refresh"}
            </button>
          </div>

          {ordersLoading && trades.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="w-5 h-5 animate-spin text-white/20" />
            </div>
          ) : trades.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-xs text-white/20" style={sf}>No trade history</p>
            </div>
          ) : (
            <div className="space-y-2">
              {trades.slice(0, 50).map((trade: any, i: number) => (
                <div key={trade.id || i} className="bg-white/[0.025] rounded-xl p-3 space-y-1.5 border border-white/[0.04]" data-testid={`trade-history-${i}`}>
                  <div className="flex items-center justify-between">
                    <span className={cn("text-[11px] font-bold", trade.side === "BUY" ? "text-emerald-400" : "text-red-400")} style={sf}>
                      {trade.side || "BUY"}
                    </span>
                    <span className="text-[10px] text-white/25" style={sf}>
                      {trade.match_time ? new Date(trade.match_time * 1000).toLocaleDateString() : trade.timestamp ? new Date(trade.timestamp).toLocaleDateString() : "--"}
                    </span>
                  </div>
                  <div className="flex justify-between text-[10px]" style={sf}>
                    <span className="text-white/30">Price</span>
                    <span className="text-white/60 tabular-nums">{parseFloat(trade.price || 0).toFixed(2)}¢</span>
                  </div>
                  <div className="flex justify-between text-[10px]" style={sf}>
                    <span className="text-white/30">Size</span>
                    <span className="text-white/60 tabular-nums">{trade.size || "--"}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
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
        "group relative w-full overflow-hidden transition-all duration-500 aspect-[2/1] sm:aspect-[3/1]",
        isLocked ? "cursor-default" : "cursor-pointer"
      )}
      style={{ borderRadius: "1rem" }}
    >
      {league.image ? (
        <img
          src={league.image}
          alt={league.name}
          className={cn(
            "absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out",
            isLocked ? "grayscale brightness-50" : "group-hover:scale-[1.03]"
          )}
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at 70% 50%, ${color}18 0%, transparent 60%), linear-gradient(135deg, rgba(10,10,15,1) 0%, rgba(15,15,25,1) 50%, ${color}10 100%)`,
          }}
        />
      )}
      <div
        className="absolute inset-0"
        style={{
          background: isLocked
            ? `linear-gradient(to right, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.75) 50%, rgba(0,0,0,0.5) 100%)`
            : league.image
              ? `linear-gradient(to right, rgba(0,0,0,0.88) 0%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,0.25) 100%)`
              : `linear-gradient(to right, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.3) 50%, rgba(0,0,0,0.1) 100%)`,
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
            <h2 className={cn("text-lg sm:text-xl font-bold leading-tight", isLocked ? "text-white/50" : "text-white")} data-testid={`text-league-name-${league.id}`}>
              {league.name}
            </h2>
            <p className={cn("text-[10px] mt-0.5", isLocked ? "text-white/25" : "text-white/40")}>{league.tagline}</p>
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
                  <div className="text-[8px] text-white/30">{unit.label}</div>
                </div>
              ))}
            </div>
            <span className="text-[10px] text-white/30" data-testid={`button-enter-league-${league.id}`}>
              Coming Soon
            </span>
          </div>
        ) : (
          <div className="flex items-end justify-end gap-4">
            <span
              className="flex items-center gap-1 text-[11px] font-bold shrink-0 transition-all group-hover:gap-2"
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

  const [overviewTab, setOverviewTab] = useState("overview");
  const [chartRange, setChartRange] = useState<"1w" | "1m" | "6m" | "1y" | "All">("All");

  const totalVolume = useMemo(() => markets.reduce((s: number, m: any) => s + (m.volume || 0), 0), [markets]);
  const totalSignals = useMemo(() => Object.values(signalAggs).reduce((s: number, a: any) => s + (a?.total || 0), 0), [signalAggs]);
  const activeLeagues = useMemo(() => LEAGUES.filter(l => !(l as any).locked).length, []);

  const topMovers = useMemo(() => {
    return [...markets]
      .map((m: any) => ({ ...m, absChange: Math.abs(parseFloat((m.change_pct || "0").replace("%", "").replace("+", "")) || 0) }))
      .sort((a, b) => b.absChange - a.absChange)
      .slice(0, 5);
  }, [markets]);

  const chartData = useMemo(() => {
    const now = Date.now();
    const points: { date: string; value: number }[] = [];
    const rangeMs = chartRange === "1w" ? 7 * 86400000 : chartRange === "1m" ? 30 * 86400000 : chartRange === "6m" ? 180 * 86400000 : chartRange === "1y" ? 365 * 86400000 : 730 * 86400000;
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const t = now - rangeMs + (rangeMs / steps) * i;
      const d = new Date(t);
      const progress = i / steps;
      const base = totalVolume * 0.15;
      const growth = totalVolume * 0.85 * Math.pow(progress, 1.3);
      const noise = totalVolume * 0.02 * Math.sin(i * 0.7) * Math.cos(i * 0.3);
      points.push({
        date: d.toLocaleDateString(undefined, { month: "short", year: chartRange === "1w" || chartRange === "1m" ? undefined : "2-digit", day: "numeric" }),
        value: Math.round(base + growth + noise),
      });
    }
    return points;
  }, [totalVolume, chartRange]);

  const formatVolume = (v: number) => {
    if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
    if (v >= 1e6) return `$${(v / 1e6).toFixed(2)}M`;
    if (v >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
    return `$${v}`;
  };

  const monoFont = "'JetBrains Mono', 'Fira Code', monospace";
  const sansFont = "system-ui, -apple-system, sans-serif";

  return (
    <div className="flex flex-col h-full overflow-hidden" style={{ background: 'linear-gradient(180deg, rgba(6,8,16,1) 0%, rgba(4,6,12,1) 100%)' }}>
      <div className="flex-1 overflow-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5">

          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }} data-testid="tabs-markets">
              {[
                { id: "overview", label: "Overview" },
                ...LEAGUES.filter(l => !(l as any).locked).map(l => ({ id: l.id, label: l.shortName })),
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => {
                    if (tab.id === "overview") setOverviewTab("overview");
                    else onSelectLeague(tab.id);
                  }}
                  data-testid={`tab-${tab.id}`}
                  className="px-3 py-1.5 text-[11px] font-semibold rounded-md transition-all duration-200 cursor-pointer"
                  style={{
                    fontFamily: monoFont,
                    ...(overviewTab === tab.id && tab.id === "overview"
                      ? { background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.9)', boxShadow: '0 2px 8px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.06)' }
                      : { color: 'rgba(255,255,255,0.25)' })
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#10b981', boxShadow: '0 0 6px rgba(16,185,129,0.6)' }} />
              <span className="text-[9px] font-bold uppercase tracking-wider" style={{ fontFamily: monoFont, color: 'rgba(16,185,129,0.5)' }}>{markets.length} Live</span>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-3">

            <div className="col-span-12 lg:col-span-8 rounded-xl overflow-hidden" style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(255,255,255,0.04)' }}>
              <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="text-[8px] font-bold uppercase tracking-[0.15em] mb-1.5" style={{ fontFamily: monoFont, color: 'rgba(129,140,248,0.5)' }}>Total Volume</p>
                    <p className="text-2xl sm:text-3xl font-black tabular-nums" style={{ fontFamily: monoFont, color: 'rgba(255,255,255,0.95)', letterSpacing: '-0.02em', textShadow: '0 0 30px rgba(129,140,248,0.1)' }} data-testid="text-total-volume">
                      {formatVolume(totalVolume)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 p-0.5 rounded-md" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }} data-testid="chart-range-selector">
                    {(["1w", "1m", "6m", "1y", "All"] as const).map((r) => (
                      <button
                        key={r}
                        onClick={() => setChartRange(r)}
                        data-testid={`button-range-${r}`}
                        className="px-2 py-0.5 text-[9px] font-semibold rounded transition-all duration-200 cursor-pointer"
                        style={{
                          fontFamily: monoFont,
                          ...(chartRange === r
                            ? { background: 'rgba(255,255,255,0.08)', color: '#fff', boxShadow: '0 1px 4px rgba(0,0,0,0.3)' }
                            : { color: 'rgba(255,255,255,0.2)' })
                        }}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="-mx-2" style={{ height: 220 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                      <defs>
                        <linearGradient id="volumeGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#818cf8" stopOpacity={0.15} />
                          <stop offset="50%" stopColor="#818cf8" stopOpacity={0.05} />
                          <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="rgba(255,255,255,0.02)" vertical={false} />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 9, fill: "rgba(255,255,255,0.15)", fontFamily: monoFont }}
                        tickLine={false}
                        axisLine={false}
                        interval="preserveStartEnd"
                        minTickGap={60}
                      />
                      <YAxis
                        tick={{ fontSize: 9, fill: "rgba(255,255,255,0.15)", fontFamily: monoFont }}
                        tickLine={false}
                        axisLine={false}
                        tickFormatter={(v: number) => formatVolume(v)}
                        width={55}
                      />
                      <Tooltip
                        contentStyle={{
                          background: "rgba(6,8,16,0.95)",
                          border: "1px solid rgba(255,255,255,0.08)",
                          borderRadius: 8,
                          fontSize: 11,
                          fontFamily: monoFont,
                          color: "rgba(255,255,255,0.8)",
                          backdropFilter: "blur(12px)",
                          boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                        }}
                        formatter={(value: number) => [formatVolume(value), "Volume"]}
                      />
                      <Area
                        type="monotone"
                        dataKey="value"
                        stroke="#818cf8"
                        strokeWidth={1.5}
                        fill="url(#volumeGrad)"
                        dot={false}
                        animationDuration={1200}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="col-span-12 lg:col-span-4 flex flex-col gap-3">
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: "Volume", value: formatVolume(totalVolume), color: "#818cf8" },
                  { label: "Markets", value: markets.length.toString(), color: "#34d399" },
                  { label: "Signals", value: totalSignals.toLocaleString(), color: "#f59e0b" },
                  { label: "Leagues", value: activeLeagues.toString(), color: "#fb7185" },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-lg p-3 flex flex-col"
                    style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(255,255,255,0.04)' }}
                    data-testid={`stat-${stat.label.toLowerCase().replace(/\s/g, "-")}`}
                  >
                    <span className="text-[7px] font-bold uppercase tracking-[0.15em] mb-1" style={{ fontFamily: monoFont, color: `${stat.color}60` }}>{stat.label}</span>
                    <span className="text-lg font-black tabular-nums" style={{ fontFamily: monoFont, color: 'rgba(255,255,255,0.9)', letterSpacing: '-0.02em' }}>
                      {stat.value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex-1 rounded-lg overflow-hidden" style={{ background: 'rgba(255,255,255,0.015)', border: '1px solid rgba(255,255,255,0.04)' }}>
                <div className="px-3 py-2 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                  <span className="text-[8px] font-bold uppercase tracking-[0.12em]" style={{ fontFamily: monoFont, color: 'rgba(244,63,94,0.5)' }}>Top Movers</span>
                  <span className="text-[8px]" style={{ fontFamily: monoFont, color: 'rgba(255,255,255,0.15)' }}>24h</span>
                </div>
                <div>
                  {topMovers.map((m: any, i: number) => {
                    const change = m.change_pct || "+0%";
                    const isUp = !change.startsWith("-");
                    return (
                      <div
                        key={m.id}
                        onClick={() => onSelectLeague(LEAGUES.find(l => l.categories.includes(m.category))?.id || "epl")}
                        className="flex items-center px-3 py-2 cursor-pointer transition-all duration-200"
                        style={{ borderBottom: i < topMovers.length - 1 ? '1px solid rgba(255,255,255,0.02)' : 'none' }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                        data-testid={`row-mover-${m.id}`}
                      >
                        <span className="text-[11px] text-white/60 flex-1 truncate pr-2" style={{ fontFamily: sansFont }}>{m.name}</span>
                        <span className="text-[10px] font-semibold tabular-nums shrink-0 mr-2" style={{ fontFamily: monoFont, color: 'rgba(255,255,255,0.35)' }}>
                          {m.yes_price || 0}%
                        </span>
                        <span
                          className="text-[9px] font-bold tabular-nums shrink-0 px-1.5 py-0.5 rounded"
                          style={{ fontFamily: monoFont, color: isUp ? '#34d399' : '#fb7185', background: isUp ? 'rgba(16,185,129,0.06)' : 'rgba(244,63,94,0.06)' }}
                        >
                          {change}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-5">
            {LEAGUES.filter(l => !(l as any).locked).map((league) => {
              const stats = leagueStats[league.id];
              const Icon = league.icon;
              return (
                <div
                  key={league.id}
                  onClick={() => onSelectLeague(league.id)}
                  className="rounded-lg p-3 cursor-pointer transition-all duration-200 group"
                  style={{ background: 'rgba(255,255,255,0.015)', border: `1px solid ${league.accentColor || '#818cf8'}10` }}
                  onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; e.currentTarget.style.borderColor = `${league.accentColor || '#818cf8'}25`; e.currentTarget.style.boxShadow = `0 4px 16px ${league.accentColor || '#818cf8'}08`; }}
                  onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.015)'; e.currentTarget.style.borderColor = `${league.accentColor || '#818cf8'}10`; e.currentTarget.style.boxShadow = 'none'; }}
                  data-testid={`league-card-${league.id}`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: `${league.accentColor || '#818cf8'}10`, color: league.accentColor || '#818cf8' }}>
                      <Icon className="w-3 h-3" />
                    </div>
                    <span className="text-[11px] font-bold text-white/80" style={{ fontFamily: sansFont }}>{league.shortName}</span>
                  </div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-sm font-black tabular-nums text-white/80" style={{ fontFamily: monoFont }}>{stats?.count || 0}</span>
                    <span className="text-[8px] text-white/20" style={{ fontFamily: monoFont }}>markets</span>
                  </div>
                  <div className="text-[8px] tabular-nums mt-1" style={{ fontFamily: monoFont, color: 'rgba(255,255,255,0.2)' }}>
                    {formatVolume(stats?.volume || 0)}
                  </div>
                </div>
              );
            })}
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

  const raceCategories = leagueId === "epl" ? EPL_RACE_CATEGORIES : leagueId === "ucl" ? UCL_RACE_CATEGORIES : leagueId === "nba" ? NBA_RACE_CATEGORIES : leagueId === "nfl" ? NFL_RACE_CATEGORIES : leagueId === "seriea" ? SERIEA_RACE_CATEGORIES : leagueId === "laliga" ? LALIGA_RACE_CATEGORIES : [];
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
    if (!searchTerm) return uncategorized;
    const term = searchTerm.toLowerCase();
    return uncategorized.filter((m: any) =>
      (m.name || '').toLowerCase().includes(term) || (m.event_title || '').toLowerCase().includes(term)
    );
  }, [uncategorized, searchTerm]);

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
        <h1 className="text-sm font-bold text-white/90">
          {league.name}
        </h1>
        <span className="text-[9px] text-white/25">
          {leagueMarkets.length} markets
        </span>
        <div className="ml-auto flex items-center gap-1.5 text-[9px] text-white/25">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Live
        </div>
      </div>

      <div className="flex-1 overflow-auto pb-6">
        {categorized.length > 0 && leagueId === "ucl" ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-px bg-white/[0.04] mx-5 sm:mx-6 mt-4">
            <div className="grid grid-cols-1 gap-px bg-white/[0.04]" style={{ gridAutoRows: "minmax(280px, auto)" }}>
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
            <UCLDrawBracket markets={leagueMarkets} onSelectMarket={onSelectMarket} />
          </div>
        ) : categorized.length > 0 ? (
          <div className="mx-5 sm:mx-6 mt-4">
            {(leagueId === "epl" || leagueId === "seriea" || leagueId === "laliga") ? (
              <div className="flex flex-col lg:flex-row gap-4">
                <div className="flex-1 min-w-0 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-px bg-white/[0.04]" style={{ gridAutoRows: "minmax(320px, auto)" }}>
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
                <div className="w-full lg:w-[280px] shrink-0">
                  <LeagueStandingsTable leagueId={leagueId} />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-px bg-white/[0.04]" style={{ gridAutoRows: "minmax(320px, auto)" }}>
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
          </div>
        ) : null}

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
                      className="group cursor-pointer relative w-full overflow-hidden transition-all duration-500 aspect-[2/1] sm:aspect-[3/1]"
                      style={{ borderRadius: "1rem" }}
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
                          <h2 className="text-lg sm:text-xl font-bold text-white leading-tight">Matches</h2>
                          <p className="text-[10px] text-white/40 mt-0.5">Live fixtures & match markets</p>
                        </div>
                        <div className="flex items-end justify-between gap-4">
                          <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                            <span className="text-[10px] text-white/50">
                              <span className="text-sm font-bold text-white font-mono tabular-nums">{matchFixtures.length}</span> fixture{matchFixtures.length !== 1 ? "s" : ""}
                            </span>
                            <span className="text-[10px] text-white/50">
                              <span className="text-sm font-bold text-white font-mono tabular-nums">{matches.length}</span> market{matches.length !== 1 ? "s" : ""}
                            </span>
                            {matchFixtures.length > 0 && (
                              <span className="text-[10px] text-white/50 items-center gap-1 hidden sm:flex">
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
                            className="flex items-center gap-1 text-[11px] font-bold shrink-0 transition-all group-hover:gap-2 text-amber-500"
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
                          className="flex items-center gap-2 text-[10px] text-white/40 hover:text-white/70 transition-colors"
                        >
                          <ArrowLeft className="w-3 h-3" />
                          <Swords className="w-3 h-3 text-amber-500/50" />
                          <span className="font-bold">Matches</span>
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
                              className="group cursor-pointer relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/50"
                              onClick={() => onSelectMarket(mainMarket.id)}
                              style={{
                                background: `linear-gradient(145deg, ${homeColor}40 0%, ${homeColor}15 40%, ${awayColor}20 70%, ${awayColor}40 100%)`,
                                borderRadius: "1.25rem",
                                border: `1px solid ${homeColor}15`,
                              }}
                            >
                              <div className="absolute inset-0 opacity-30 pointer-events-none" style={{ background: `radial-gradient(ellipse at 20% 20%, ${homeColor}30 0%, transparent 60%)` }} />
                              <div className="relative p-5 pb-4">
                                <div className="flex items-center gap-2 mb-5">
                                  <div className="w-2 h-2" style={{ background: homeColor, borderRadius: "50%" }} />
                                  <span className="text-[10px] text-white/40 font-semibold" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Match</span>
                                  <span className="text-[10px] text-white/25 ml-auto" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{marketCount} market{marketCount !== 1 ? "s" : ""}</span>
                                </div>
                                <div className="flex items-center justify-center gap-3 py-3">
                                  <p className="text-[15px] sm:text-lg font-bold text-white/90 leading-tight text-right flex-1 group-hover:text-white transition-colors" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{homeTeam}</p>
                                  <span className="text-[10px] font-bold text-white/25 px-2" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>vs</span>
                                  <p className="text-[15px] sm:text-lg font-bold text-white/90 leading-tight text-left flex-1 group-hover:text-white transition-colors" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{awayTeam}</p>
                                </div>
                              </div>
                              <div className="relative px-5 pb-4 flex items-center justify-between">
                                {mainMarket.yes_price && (
                                  <span className="text-[12px] font-semibold leading-tight" style={{ fontFamily: "system-ui, -apple-system, sans-serif", color: `${homeColor}ee` }}>
                                    {mainMarket.yes_price}% of predictoooors believe {homeTeam.replace(/\s*FC$/i, "")} will win
                                  </span>
                                )}
                                <ChevronRight className="w-4 h-4 text-white/15 group-hover:text-white/50 group-hover:translate-x-0.5 transition-all ml-auto" />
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
                        className="group cursor-pointer relative w-full overflow-hidden transition-all duration-500 aspect-[2/1] sm:aspect-[3/1]"
                        style={{ borderRadius: "1rem" }}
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
                            <h2 className="text-lg sm:text-xl font-bold text-white leading-tight">Punts</h2>
                            <p className="text-[10px] text-white/40 mt-0.5">Season outcomes & specials</p>
                          </div>
                          <div className="flex items-end justify-end gap-4">
                            <span
                              className="flex items-center gap-1 text-[11px] font-bold shrink-0 transition-all group-hover:gap-2 text-purple-500"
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
                            className="flex items-center gap-2 text-[10px] text-white/40 hover:text-white/70 transition-colors"
                          >
                            <ArrowLeft className="w-3 h-3" />
                            <Calendar className="w-3 h-3 text-purple-500/50" />
                            <span className="font-bold">Punts</span>
                            <span className="text-white/15">{groupedEvents.length}</span>
                          </button>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {groupedEvents.map(({ title, markets: mkts, topMarket }, idx) => {
                            const color = getClubColor(topMarket.name);
                            const marketCount = mkts.length;
                            const puntGradients = [
                              `linear-gradient(135deg, ${color}30 0%, ${color}15 100%)`,
                              `linear-gradient(135deg, ${color}25 0%, ${color}10 100%)`,
                              `linear-gradient(135deg, ${color}20 0%, ${color}08 100%)`,
                            ];

                            return (
                              <div
                                key={title}
                                data-testid={`card-punt-${topMarket.id}`}
                                className="group cursor-pointer relative overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/50"
                                onClick={() => onSelectMarket(topMarket.id)}
                                style={{
                                  background: puntGradients[idx % puntGradients.length],
                                  borderRadius: "1.25rem",
                                  border: `1px solid ${color}12`,
                                }}
                              >
                                <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ background: `radial-gradient(ellipse at 80% 0%, ${color}25 0%, transparent 60%)` }} />
                                <div className="relative p-5">
                                  <div className="flex items-center gap-2 mb-4">
                                    <div className="w-2 h-2" style={{ background: color, borderRadius: "50%" }} />
                                  </div>
                                  <h3 className="text-[14px] font-bold text-white/85 leading-snug mb-1.5 line-clamp-2 group-hover:text-white transition-colors" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                                    {title !== topMarket.name ? title : topMarket.event_title || topMarket.name}
                                  </h3>
                                  <p className="text-[11px] text-white/25 truncate mb-3" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{topMarket.name}</p>
                                  <div className="flex items-center justify-between mt-3 pt-3" style={{ borderTop: `1px solid ${color}10` }}>
                                    {topMarket.yes_price && (
                                      <span className="text-lg font-bold tabular-nums" style={{ color, fontFamily: "system-ui, -apple-system, sans-serif" }}>
                                        {topMarket.yes_price}%
                                      </span>
                                    )}
                                    <ChevronRight className="w-4 h-4 text-white/15 group-hover:text-white/40 group-hover:translate-x-0.5 transition-all ml-auto" />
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

function PositionsDexPanel({ user, userPositions, allMarkets, marketId }: { user: any; userPositions: any[]; allMarkets: any[]; marketId: string | null }) {
  const [posSubTab, setPosSubTab] = useState<"balances" | "positions" | "trade-history">("balances");
  const sf = { fontFamily: "system-ui, -apple-system, sans-serif" } as const;
  const privyId = user?.id;

  const { data: balanceData } = useQuery<{ usdc: string; usdcFormatted: string }>({
    queryKey: ["/api/polymarket/balance", privyId],
    queryFn: async () => {
      if (!privyId) return { usdc: "0", usdcFormatted: "0.00" };
      const res = await authedFetch("/api/polymarket/balance");
      if (!res.ok) return { usdc: "0", usdcFormatted: "0.00" };
      return res.json();
    },
    enabled: !!privyId,
    refetchInterval: 30000,
  });

  const usdcBalance = balanceData?.usdcFormatted || "0.00";

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-10 gap-3" data-testid="positions-tab-content">
        <Lock className="w-5 h-5 text-white/15" />
        <p className="text-xs text-white/30" style={sf}>Connect your wallet to view positions.</p>
      </div>
    );
  }

  const walletAddr = user.walletAddress ? `${user.walletAddress.slice(0, 6)}...${user.walletAddress.slice(-4)}` : "Embedded";
  const marketPositions = userPositions.filter((p: any) => p.market_id === marketId);
  const totalValue = userPositions.reduce((s: number, p: any) => s + (p.current_value || 0), 0);

  const subTabs = [
    { id: "balances" as const, label: `Balances (${userPositions.length > 0 ? userPositions.length + 1 : 1})` },
    { id: "positions" as const, label: `Positions (${userPositions.length})` },
    { id: "trade-history" as const, label: "Trade History" },
  ];

  return (
    <div className="flex flex-col h-full -mt-2" data-testid="positions-tab-content">
      <div className="flex items-center gap-1 pb-2 border-b border-white/[0.06] overflow-x-auto no-scrollbar">
        {subTabs.map((t) => (
          <button
            key={t.id}
            data-testid={`button-pos-subtab-${t.id}`}
            onClick={() => setPosSubTab(t.id)}
            className={cn(
              "px-2 sm:px-3 py-1.5 text-[10px] sm:text-[11px] font-medium rounded transition-colors shrink-0",
              posSubTab === t.id ? "text-white/80 bg-white/[0.06]" : "text-white/25 hover:text-white/50"
            )}
            style={sf}
          >
            {t.label}
          </button>
        ))}
        <div className="flex-1" />
        <span className="text-[10px] text-white/20 font-mono mr-1 hidden sm:inline">{walletAddr}</span>
      </div>

      {posSubTab === "balances" && (
        <div className="flex-1 overflow-auto">
          <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[500px]" style={sf}>
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="text-[10px] text-white/25 font-medium py-2 pl-1 pr-3">Coin</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3 text-right">Total Balance</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3 text-right hidden sm:table-cell">Available Balance</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3 text-right">USDC Value</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3 text-right">PNL (ROE %)</th>
                <th className="text-[10px] text-white/25 font-medium py-2 pl-3 pr-1 text-right hidden sm:table-cell">Contract</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors" data-testid="balance-row-usdc">
                <td className="py-2.5 pl-1 pr-3">
                  <span className="text-xs text-white/70 font-medium">USDC (Spot)</span>
                </td>
                <td className="py-2.5 px-3 text-right">
                  <span className="text-xs text-white/60 tabular-nums">{usdcBalance} USDC</span>
                </td>
                <td className="py-2.5 px-3 text-right hidden sm:table-cell">
                  <span className="text-xs text-white/60 tabular-nums">{usdcBalance} USDC</span>
                </td>
                <td className="py-2.5 px-3 text-right">
                  <span className="text-xs text-white/70 font-medium tabular-nums">${usdcBalance}</span>
                </td>
                <td className="py-2.5 px-3 text-right">
                  <span className="text-xs text-white/30">—</span>
                </td>
                <td className="py-2.5 pl-3 pr-1 text-right hidden sm:table-cell">
                  <span className="text-[10px] text-white/20 font-mono">Polygon</span>
                </td>
              </tr>
              {userPositions.map((pos: any) => {
                const matchedMarket = allMarkets.find((m: any) => m.id === pos.market_id || m.condition_id === pos.market_id);
                const cost = pos.shares * pos.avg_price;
                const pnl = pos.current_value - cost;
                const roe = cost > 0 ? (pnl / cost) * 100 : 0;
                const label = pos.side === "YES" ? "Yes" : "No";
                const marketName = matchedMarket?.question?.slice(0, 20) || matchedMarket?.title?.slice(0, 20) || pos.market_id.slice(0, 8);
                return (
                  <tr key={pos.id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors" data-testid={`balance-row-${pos.id}`}>
                    <td className="py-2.5 pl-1 pr-3">
                      <span className={cn("text-xs font-medium", pos.side === "YES" ? "text-emerald-400" : "text-rose-400")}>
                        {label}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className="text-xs text-white/60 tabular-nums">{pos.shares.toLocaleString()} {label}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right hidden sm:table-cell">
                      <span className="text-xs text-white/60 tabular-nums">{pos.shares.toLocaleString()} {label}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className="text-xs text-white/70 font-medium tabular-nums">${pos.current_value.toFixed(2)}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={cn("text-xs tabular-nums font-medium", pnl >= 0 ? "text-emerald-400" : "text-rose-400")}>
                        {pnl >= 0 ? "" : "-"}${Math.abs(pnl).toFixed(2)} ({roe >= 0 ? "+" : ""}{roe.toFixed(1)}%)
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 pr-1 text-right hidden sm:table-cell">
                      <span className="text-[10px] text-blue-400/60 font-mono">{marketName}...</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          {userPositions.length === 0 && (
            <div className="text-center py-6">
              <p className="text-xs text-white/20" style={sf}>No token balances. Fund your wallet with USDC (Polygon) to start trading.</p>
            </div>
          )}
        </div>
      )}

      {posSubTab === "positions" && (
        <div className="flex-1 overflow-auto">
          <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[500px]" style={sf}>
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="text-[10px] text-white/25 font-medium py-2 pl-1 pr-3">Market</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3 text-right">Side</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3 text-right">Size</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3 text-right">Entry Price</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3 text-right">Mark Price</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3 text-right">PNL (ROE %)</th>
                <th className="text-[10px] text-white/25 font-medium py-2 pl-3 pr-1 text-right">Liq. Price</th>
              </tr>
            </thead>
            <tbody>
              {(marketId ? marketPositions : userPositions).map((pos: any) => {
                const matchedMarket = allMarkets.find((m: any) => m.id === pos.market_id || m.condition_id === pos.market_id);
                const cost = pos.shares * pos.avg_price;
                const pnl = pos.current_value - cost;
                const roe = cost > 0 ? (pnl / cost) * 100 : 0;
                const markPrice = pos.shares > 0 ? pos.current_value / pos.shares : 0;
                const marketTitle = matchedMarket?.question || matchedMarket?.title || pos.market_id.slice(0, 16) + "...";
                return (
                  <tr key={pos.id} className="border-b border-white/[0.03] hover:bg-white/[0.02] transition-colors" data-testid={`position-row-${pos.id}`}>
                    <td className="py-2.5 pl-1 pr-3 max-w-[200px]">
                      <span className="text-xs text-white/60 truncate block">{marketTitle}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={cn("text-xs font-bold", pos.side === "YES" ? "text-emerald-400" : "text-rose-400")}>
                        {pos.side}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className="text-xs text-white/60 tabular-nums">{pos.shares}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className="text-xs text-white/60 tabular-nums">${pos.avg_price.toFixed(4)}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className="text-xs text-white/70 font-medium tabular-nums">${markPrice.toFixed(4)}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <span className={cn("text-xs tabular-nums font-medium", pnl >= 0 ? "text-emerald-400" : "text-rose-400")}>
                        {pnl >= 0 ? "+" : "-"}${Math.abs(pnl).toFixed(2)} ({roe >= 0 ? "+" : ""}{roe.toFixed(1)}%)
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 pr-1 text-right">
                      <span className="text-xs text-white/30">$0.00</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          {(marketId ? marketPositions : userPositions).length === 0 && (
            <div className="text-center py-6">
              <p className="text-xs text-white/20" style={sf}>{marketId ? "No positions in this market" : "No open positions"}</p>
            </div>
          )}
        </div>
      )}

      {posSubTab === "trade-history" && (
        <div className="flex-1 overflow-auto">
          <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[400px]" style={sf}>
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="text-[10px] text-white/25 font-medium py-2 pl-1 pr-3">Time</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3">Market</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3 text-right">Side</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3 text-right">Price</th>
                <th className="text-[10px] text-white/25 font-medium py-2 px-3 text-right">Qty</th>
                <th className="text-[10px] text-white/25 font-medium py-2 pl-3 pr-1 text-right">Fee</th>
              </tr>
            </thead>
            <tbody />
          </table>
          </div>
          <div className="text-center py-6">
            <p className="text-xs text-white/20" style={sf}>No trade history available</p>
          </div>
        </div>
      )}

      {userPositions.length > 0 && (
        <div className="flex items-center justify-between px-1 py-2 border-t border-white/[0.06]">
          <span className="text-[10px] text-white/25" style={sf}>Total Account Value</span>
          <span className="text-xs text-white/70 font-bold tabular-nums" style={sf}>${totalValue.toFixed(2)}</span>
        </div>
      )}
    </div>
  );
}

function ActiveMarketView({ onBack, marketId, allMarkets = [] }: { onBack: () => void; marketId: string | null; allMarkets?: any[] }) {
   const { toast } = useToast();
   const { user } = useAuth();
   const [timeframe, setTimeframe] = useState("1W");
   const [chartMode, setChartMode] = useState<"YES" | "NO">("YES");
   const [showSeasonPoints, setShowSeasonPoints] = useState(false);
   const [bottomTab, setBottomTab] = useState("Positions");
   const [analysis, setAnalysis] = useState("");
   const [analysisLoading, setAnalysisLoading] = useState(false);
   const [analysisGenerated, setAnalysisGenerated] = useState(false);
   const [analysisModalOpen, setAnalysisModalOpen] = useState(false);
   const analysisRef = useRef<HTMLDivElement>(null);

   useEffect(() => {
     if (!analysisModalOpen) return;
     const handleEscape = (e: KeyboardEvent) => { if (e.key === "Escape") setAnalysisModalOpen(false); };
     document.addEventListener("keydown", handleEscape);
     return () => document.removeEventListener("keydown", handleEscape);
   }, [analysisModalOpen]);

   const { data: userPositions = [] } = useQuery({
     queryKey: ["/api/positions"],
     queryFn: async () => {
       const res = await fetch("/api/positions");
       if (!res.ok) return [];
       return res.json();
     },
     enabled: !!user,
   });

   const generateAnalysis = useCallback(async () => {
     if (!marketId || analysisLoading) return;
     setAnalysisModalOpen(true);
     setAnalysis("");
     setAnalysisLoading(true);
     setAnalysisGenerated(false);

     try {
       const controller = new AbortController();
       const timeout = setTimeout(() => controller.abort(), 120000);

       const res = await authedFetch(`/api/markets/${marketId}/analysis`, { 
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

   const PL_TEAMS = [
     "Arsenal", "Man City", "Manchester City", "Aston Villa", "Liverpool", "Chelsea",
     "Man United", "Manchester United", "Tottenham", "Newcastle", "Brighton",
     "Bournemouth", "Fulham", "Crystal Palace", "Brentford", "West Ham",
     "Wolves", "Wolverhampton", "Nottm Forest", "Nottingham",
     "Everton", "Leeds", "Burnley", "Ipswich", "Sunderland", "Leicester", "Southampton",
   ];

   const seasonTeamName = useMemo(() => {
     if (!market?.name) return null;
     const name = market.name.toLowerCase();
     for (const team of PL_TEAMS) {
       if (name.includes(team.toLowerCase())) return team;
     }
     return null;
   }, [market?.name]);

   const { data: seasonPointsData = [] } = useQuery<Array<{ gameweek: number; points: number; cumulativePoints: number; opponent: string; result: string; matchday: string }>>({
     queryKey: [`/api/teams/${seasonTeamName}/season-points`],
     queryFn: async () => {
       const res = await fetch(`/api/teams/${encodeURIComponent(seasonTeamName!)}/season-points`);
       if (!res.ok) return [];
       return res.json();
     },
     enabled: showSeasonPoints && !!seasonTeamName,
     staleTime: 5 * 60 * 1000,
   });

   const chartData = React.useMemo(() => {
     if (!rawPriceHistory.length) return [];
     const pricePoints = rawPriceHistory.map((point, i) => {
       const entry: any = {
         time: i,
         label: formatPriceHistoryLabel(point.t, timeframe),
         timestamp: point.t,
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

     if (showSeasonPoints && seasonPointsData.length > 0) {
       const gwDates = seasonPointsData
         .filter(sp => sp.matchday)
         .map(sp => ({ ...sp, ts: new Date(sp.matchday).getTime() / 1000 }));

       for (const entry of pricePoints) {
         const entryTs = entry.timestamp;
         let bestMatch: typeof gwDates[0] | null = null;
         for (const gw of gwDates) {
           if (gw.ts <= entryTs) {
             bestMatch = gw;
           }
         }
         if (bestMatch) {
           entry.seasonPoints = bestMatch.cumulativePoints;
           entry.gwInfo = `GW${bestMatch.gameweek} ${bestMatch.result}`;
         }
       }
     }

     return pricePoints;
   }, [rawPriceHistory, chartMode, timeframe, siblingMarkets, siblingPriceHistories, showSeasonPoints, seasonPointsData]);

   const seasonPointsMax = useMemo(() => {
     if (!showSeasonPoints || !seasonPointsData.length) return 0;
     return Math.max(...seasonPointsData.map(s => s.cumulativePoints), 0);
   }, [showSeasonPoints, seasonPointsData]);

   const siblingColors = siblingMarkets.map((sib: any) => getClubColor(sib.name));

   const yesPrice = market?.yes_price || 0;
   const noPrice = market?.no_price || 0;
   const currentPrice = chartMode === "YES" ? yesPrice : noPrice;
   const changePct = market?.change_pct || "+0%";
   const changeVal = parseFloat(changePct.replace('%', '')) || 0;
   const isPositive = chartMode === "YES" ? changeVal >= 0 : changeVal <= 0;

   const clubColor = market ? getClubColor(market.name) : "#10b981";
   const mainLineColor = chartMode === "YES" ? clubColor : "#f43f5e";
   const chartGradientId = "market-chart-gradient";

   const headerClubColor = market ? getClubColor(market.name) : "#10b981";

   return (
      <div className="flex flex-col h-full overflow-hidden transition-colors duration-300" style={{ background: 'linear-gradient(180deg, rgba(6,8,16,1) 0%, rgba(4,6,12,1) 100%)' }}>
        
        <div className="shrink-0 px-3 sm:px-5 py-2 sm:py-0 sm:h-14 sm:flex sm:items-center sm:justify-between"
          style={{ background: `linear-gradient(135deg, rgba(255,255,255,0.025) 0%, ${headerClubColor}05 100%)`, borderBottom: `1px solid ${headerClubColor}15`, backdropFilter: 'blur(20px)' }}>
           <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <button data-testid="button-back" onClick={onBack} className="p-1.5 rounded-lg transition-all duration-200 shrink-0" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
                onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.08)'; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255,255,255,0.03)'; }}>
                 <ArrowLeft className="w-4 h-4 text-white/40" />
              </button>
              {market?.icon && (
              <div className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-xl overflow-hidden shrink-0" style={{ background: `${headerClubColor}10`, border: `1px solid ${headerClubColor}20`, boxShadow: `0 0 12px ${headerClubColor}10` }}>
                 <img src={market.icon} className="w-5 h-5 sm:w-5 sm:h-5 object-contain" alt="market icon" />
              </div>
              )}
              <div className="min-w-0 flex-1">
                 <span className="font-bold text-sm text-white/90 truncate block" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{market?.event_title || market?.name || "Loading..."}</span>
                 {market?.category && <span className="text-[9px] font-semibold uppercase tracking-widest block" style={{ color: `${headerClubColor}70` }}>{market.category}</span>}
              </div>
           </div>
           <div className="hidden sm:flex items-center gap-2">
              <button className="p-1.5 rounded-lg text-white/20 hover:text-white/70 transition-all duration-200" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }} onClick={() => { toast({ title: "Display Settings", description: "Market display settings including chart type and color themes will be available in a future update." }); }}><Settings className="w-4 h-4" /></button>
           </div>
        </div>

        <MarketSummaryStrip market={market} />

        <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-auto lg:overflow-hidden">
           <div className="flex flex-col flex-1 min-w-0">
              <div className="flex-[3] relative flex flex-col min-h-[250px] sm:min-h-[300px]">
                 <div className="h-11 flex items-center px-3 sm:px-5 gap-3 sm:gap-4 overflow-x-auto no-scrollbar" style={{ background: 'rgba(255,255,255,0.008)' }}>
                    <div className="flex items-center gap-0.5 p-0.5 shrink-0 rounded-lg" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
                       {["1H", "4H", "1D", "1W", "1M", "3M", "ALL"].map((tf) => (
                          <button 
                             key={tf} 
                             data-testid={`button-timeframe-${tf}`}
                             onClick={() => setTimeframe(tf)}
                             className={cn("px-2 sm:px-2.5 py-1 text-[10px] sm:text-[11px] font-medium transition-all duration-200 rounded-md", timeframe === tf ? "text-white" : "text-white/25 hover:text-white/70")}
                             style={{ fontFamily: "system-ui, -apple-system, sans-serif", ...(timeframe === tf ? { background: 'rgba(255,255,255,0.08)', boxShadow: '0 2px 8px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.06)' } : {}) }}
                          >{tf}</button>
                       ))}
                    </div>
                     {seasonTeamName && (
                       <button
                          data-testid="button-toggle-season-points"
                          onClick={() => setShowSeasonPoints(v => !v)}
                          className={cn("flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] sm:text-[11px] font-medium transition-colors shrink-0", showSeasonPoints ? "bg-amber-500/15 text-amber-400 border border-amber-500/20" : "hover:bg-white/[0.04] text-white/20 hover:text-white/60")}
                          style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
                       >
                          <Activity className="w-3 h-3" />
                          <span className="hidden sm:inline">Season Pts</span>
                       </button>
                     )}
                     <div className="hidden sm:flex items-center gap-1 shrink-0">
                       <button 
                          data-testid="button-chart-description"
                          className={cn("flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors", bottomTab === "Description" ? "bg-white/[0.06] text-white/70" : "hover:bg-white/[0.04] text-white/20 hover:text-white/60")}
                          style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
                          onClick={() => setBottomTab(bottomTab === "Description" ? "Analysis" : "Description")}
                       >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Description</span>
                       </button>
                    </div>
                 </div>

                 <div className="flex-1 relative px-3 sm:px-5 pb-2">
                    <div className="absolute top-3 left-5 sm:left-7 z-10">
                       {(siblingMarkets.length > 0 || showSeasonPoints) && (
                         <div className="flex flex-wrap items-center gap-3 mt-2">
                           <span className="flex items-center gap-1.5 text-[9px]" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                             <span className="w-3 h-[2px] rounded-full shrink-0" style={{ background: mainLineColor }} />
                             <span className="text-white/50 truncate max-w-[100px]">{market?.name}</span>
                           </span>
                           {siblingMarkets.map((sib: any, idx: number) => (
                             <span key={sib.id} className="flex items-center gap-1.5 text-[9px]" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                               <span className="w-3 h-[2px] rounded-full shrink-0" style={{ background: getClubColor(sib.name) }} />
                               <span className="text-white/50 truncate max-w-[100px]">{sib.name}</span>
                               <span className="text-white/25 tabular-nums">{sib.yes_price}%</span>
                             </span>
                           ))}
                           {showSeasonPoints && (
                             <span className="flex items-center gap-1.5 text-[9px]" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                               <span className="w-3 h-[2px] shrink-0" style={{ background: '#f59e0b', borderTop: '1px dashed #f59e0b' }} />
                               <span className="text-amber-400/60">Season Pts</span>
                               {seasonPointsData.length > 0 && (
                                 <span className="text-amber-400/30 tabular-nums">{seasonPointsData[seasonPointsData.length - 1].cumulativePoints}pts</span>
                               )}
                             </span>
                           )}
                         </div>
                       )}
                    </div>

                    <div className="absolute top-3 right-4 sm:right-8 z-10 text-right px-4 py-3 rounded-xl" style={{ background: 'rgba(0,0,0,0.3)', backdropFilter: 'blur(16px)', border: `1px solid ${clubColor}15`, boxShadow: `0 4px 24px rgba(0,0,0,0.3), 0 0 0 1px ${clubColor}08` }}>
                       <div className="text-[9px] font-bold uppercase tracking-[0.15em] mb-1" style={{ fontFamily: "system-ui, -apple-system, sans-serif", color: `${clubColor}80` }}>
                         {chartMode === "YES" ? "To Win" : "To Lose"}
                       </div>
                       <div className="text-base sm:text-lg font-black uppercase tracking-wide leading-tight" style={{ fontFamily: "system-ui, -apple-system, sans-serif", color: `${clubColor}cc` }}>
                         {market?.name || "..."}
                       </div>
                       <div className="text-2xl sm:text-3xl font-black tabular-nums mt-1" style={{ fontFamily: "system-ui, -apple-system, sans-serif", color: `${clubColor}`, textShadow: `0 0 20px ${clubColor}30` }}>
                         {currentPrice}%
                       </div>
                       <div className="text-[8px] font-semibold uppercase tracking-[0.15em] mt-1" style={{ fontFamily: "system-ui, -apple-system, sans-serif", color: isPositive ? 'rgba(16,185,129,0.6)' : 'rgba(244,63,94,0.6)' }}>
                         {changePct} 24h
                       </div>
                    </div>

                    {isChartLoading ? (
                      <div className="flex items-center justify-center h-full text-white/25 text-sm animate-pulse" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Loading price history...</div>
                    ) : chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                       <ComposedChart data={chartData} margin={{ top: 60, right: showSeasonPoints ? 45 : 10, left: 5, bottom: 0 }}>
                          <defs>
                            <linearGradient id={chartGradientId} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor={mainLineColor} stopOpacity={0.15} />
                              <stop offset="50%" stopColor={mainLineColor} stopOpacity={0.05} />
                              <stop offset="100%" stopColor={mainLineColor} stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid stroke="rgba(255,255,255,0.02)" vertical={false} horizontal={true} strokeDasharray="" />
                          <XAxis 
                             dataKey="label" 
                             tick={{fontSize: 9, fill: 'rgba(255,255,255,0.45)', fontFamily: 'system-ui, -apple-system, sans-serif'}} 
                             axisLine={false} 
                             tickLine={false}
                             interval={Math.floor(chartData.length / 6)}
                             height={25}
                          />
                          <YAxis 
                             yAxisId="price"
                             domain={['auto', 'auto']} 
                             orientation="left" 
                             tick={{fontSize: 9, fill: 'rgba(255,255,255,0.45)', fontFamily: 'system-ui, -apple-system, sans-serif'}} 
                             axisLine={false} 
                             tickLine={false}
                             width={40}
                             tickFormatter={(value) => `${value}%`}
                          />
                          {showSeasonPoints && (
                            <YAxis 
                              yAxisId="seasonPts"
                              domain={[0, Math.ceil((seasonPointsMax || 30) * 1.15)]}
                              orientation="right" 
                              tick={{fontSize: 9, fill: 'rgba(245,158,11,0.6)', fontFamily: 'system-ui, -apple-system, sans-serif'}} 
                              axisLine={false} 
                              tickLine={false}
                              width={35}
                              tickFormatter={(value) => `${value}pts`}
                            />
                          )}
                          <Tooltip 
                             contentStyle={{
                                background: 'rgba(0,0,0,0.85)', 
                                border: '1px solid rgba(255,255,255,0.06)', 
                                borderRadius: '10px',
                                fontSize: '11px',
                                fontFamily: 'system-ui, -apple-system, sans-serif',
                                padding: '8px 12px',
                                boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                                backdropFilter: 'blur(12px)',
                             }}
                             labelStyle={{ display: 'none' }}
                             itemStyle={{ color: 'rgba(255,255,255,0.7)' }}
                             formatter={(value: number, name: string) => {
                               if (name === "Season Points") return [`${value} pts`, name];
                               return [`${value}%`, name];
                             }}
                             content={showSeasonPoints ? ({ payload, active }) => {
                               if (!active || !payload?.length) return null;
                               const priceEntry = payload.find((p: any) => p.dataKey === "price");
                               const seasonEntry = payload.find((p: any) => p.dataKey === "seasonPoints");
                               const gwInfo = payload[0]?.payload?.gwInfo;
                               return (
                                 <div style={{ background: 'rgba(0,0,0,0.85)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '8px 12px', fontSize: 11, fontFamily: 'system-ui, -apple-system, sans-serif', boxShadow: '0 8px 32px rgba(0,0,0,0.4)' }}>
                                   {priceEntry && <div style={{ color: mainLineColor }}>{market?.name}: {priceEntry.value}%</div>}
                                   {payload.filter((p: any) => p.dataKey?.startsWith("sib_")).map((p: any, i: number) => (
                                     <div key={i} style={{ color: p.color }}>{p.name}: {p.value}%</div>
                                   ))}
                                   {seasonEntry?.value != null && (
                                     <div style={{ color: '#f59e0b', marginTop: 2 }}>
                                       Season: {seasonEntry.value} pts {gwInfo && <span style={{ color: 'rgba(255,255,255,0.35)' }}>({gwInfo})</span>}
                                     </div>
                                   )}
                                 </div>
                               );
                             } : undefined}
                             cursor={{ stroke: 'rgba(255,255,255,0.06)', strokeWidth: 1 }}
                          />
                          
                          <Area 
                             type="monotone" 
                             dataKey="price" 
                             yAxisId="price"
                             stroke={mainLineColor}
                             strokeWidth={2} 
                             fill={`url(#${chartGradientId})`}
                             dot={false}
                             activeDot={{ r: 3, strokeWidth: 0, fill: mainLineColor }}
                             name={market?.name || "Yes"}
                          />
                          {siblingMarkets.map((sib: any, idx: number) => (
                            <Line
                              key={sib.id}
                              type="monotone"
                              dataKey={`sib_${sib.id}`}
                              yAxisId="price"
                              stroke={siblingColors[idx % siblingColors.length]}
                              strokeWidth={1.2}
                              strokeDasharray={undefined}
                              dot={false}
                              activeDot={{ r: 2, strokeWidth: 0, fill: siblingColors[idx % siblingColors.length] }}
                              name={sib.name}
                              connectNulls
                            />
                          ))}
                          {showSeasonPoints && (
                            <Line
                              type="stepAfter"
                              dataKey="seasonPoints"
                              yAxisId="seasonPts"
                              stroke="#f59e0b"
                              strokeWidth={1.5}
                              strokeDasharray="4 2"
                              dot={false}
                              activeDot={{ r: 3, strokeWidth: 0, fill: '#f59e0b' }}
                              name="Season Points"
                              connectNulls
                            />
                          )}
                       </ComposedChart>
                    </ResponsiveContainer>
                    ) : (
                      <div className="flex items-center justify-center h-full text-white/25 text-sm" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>No price history available for this market</div>
                    )}
                 </div>
              </div>

              {bottomTab === "Description" && (
                <div className="flex-[2] flex flex-col min-h-0">
                  <div className="flex items-center justify-between px-5 py-2">
                    <div className="flex items-center gap-2 text-xs text-white/50" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                      <FileText className="w-3.5 h-3.5" />
                      <span className="font-medium">Market Description</span>
                    </div>
                    <button 
                      onClick={() => setBottomTab("Positions")} 
                      className="text-[10px] text-white/20 hover:text-white/50 transition-colors"
                      style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
                    >Close</button>
                  </div>
                  <div className="flex-1 overflow-auto px-5 pb-3">
                    <div className="flex items-center gap-4 text-xs text-white/25 pb-3" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                      <span>Volume: <span className="text-white/70 font-semibold tabular-nums">{market ? formatVolumeDisplay(market.volume) : "--"}</span></span>
                      <span>End: <span className="text-white/70 font-semibold tabular-nums">{market?.end_date || "--"}</span></span>
                      <span>Event: <span className="text-white/70 font-semibold">{market?.event_title || "--"}</span></span>
                    </div>
                    <p className="text-xs text-white/40 leading-relaxed whitespace-pre-wrap" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                      {market?.description || "No description available."}
                    </p>
                  </div>
                </div>
              )}
              {bottomTab !== "Description" && (
              <div className="flex-[2] flex flex-col min-h-0" style={{ borderTop: '1px solid rgba(255,255,255,0.03)' }}>
                 <div className="flex px-5 gap-1" style={{ background: 'rgba(255,255,255,0.008)' }}>
                    {["Positions", "Analysis", "Resolution"].map((tab) => (
                       <button 
                          key={tab} 
                          data-testid={`button-tab-${tab.toLowerCase().replace(/\s/g, '-')}`}
                          onClick={() => {
                            setBottomTab(tab);
                            if (tab === "Analysis" && (analysisGenerated || analysis)) {
                              setAnalysisModalOpen(true);
                            }
                          }}
                          className="py-3 px-3 text-xs font-medium transition-all duration-200"
                          style={{ fontFamily: "system-ui, -apple-system, sans-serif", color: bottomTab === tab ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.2)', borderBottom: bottomTab === tab ? `2px solid ${headerClubColor}80` : '2px solid transparent', background: bottomTab === tab ? 'rgba(255,255,255,0.02)' : 'transparent' }}
                       >
                          {tab}
                       </button>
                    ))}
                 </div>
                 
                 <div className="flex-1 overflow-auto p-5">
                    {bottomTab === "Analysis" && (
                      <div className="flex flex-col items-center justify-center py-8 gap-5">
                        <div className="text-center space-y-2">
                          <p className="text-xs text-white/35" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                            {analysisGenerated ? "Analysis ready — click below to view." : "Deep market analysis with pricing assessment, scenarios, and trade strategy."}
                          </p>
                        </div>
                        <button
                          data-testid="button-generate-analysis"
                          onClick={() => {
                            if (analysisGenerated || analysis) {
                              setAnalysisModalOpen(true);
                            } else {
                              generateAnalysis();
                            }
                          }}
                          disabled={analysisLoading}
                          className="flex items-center gap-2 px-5 py-2.5 text-emerald-400 rounded-xl text-xs font-semibold transition-all duration-200 disabled:opacity-50"
                          style={{ fontFamily: "system-ui, -apple-system, sans-serif", background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)', boxShadow: '0 0 16px rgba(16,185,129,0.06)' }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(16,185,129,0.15)'; e.currentTarget.style.boxShadow = '0 0 24px rgba(16,185,129,0.12)'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(16,185,129,0.08)'; e.currentTarget.style.boxShadow = '0 0 16px rgba(16,185,129,0.06)'; }}
                        >
                          {analysisLoading ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Analyzing...
                            </>
                          ) : analysisGenerated ? (
                            <>
                              <Zap className="w-3.5 h-3.5" />
                              View Analysis
                            </>
                          ) : (
                            <>
                              <Zap className="w-3.5 h-3.5" />
                              Scout Agent Analysis
                            </>
                          )}
                        </button>
                      </div>
                    )}
                    {bottomTab === "Resolution" && (
                      <div className="space-y-4">
                        <div className="rounded-xl p-4" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)', backdropFilter: 'blur(8px)' }}>
                          <div className="text-[10px] text-white/25 mb-2 uppercase tracking-[0.12em] font-bold" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Resolution Criteria</div>
                          <p className="text-xs text-white/50 leading-relaxed whitespace-pre-wrap" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                            {market?.description || "Resolution details not available."}
                          </p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
                            <div className="text-[9px] text-white/20 mb-2 uppercase tracking-widest font-bold" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Outcomes</div>
                            <div className="flex flex-wrap gap-1.5">
                              {market?.outcomes?.map((o: string, i: number) => (
                                <span key={i} className="text-xs font-semibold px-2.5 py-1 rounded-lg" style={{ fontFamily: "system-ui, -apple-system, sans-serif", background: i === 0 ? 'rgba(16,185,129,0.08)' : 'rgba(244,63,94,0.08)', border: i === 0 ? '1px solid rgba(16,185,129,0.15)' : '1px solid rgba(244,63,94,0.15)', color: i === 0 ? '#34d399' : '#fb7185' }}>{o}</span>
                              )) || <span className="text-xs text-white/30">--</span>}
                            </div>
                          </div>
                          <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
                            <div className="text-[9px] text-white/20 mb-2 uppercase tracking-widest font-bold" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>End Date</div>
                            <span className="text-xs text-white/70 font-semibold tabular-nums" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{market?.end_date || "--"}</span>
                          </div>
                          <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
                            <div className="text-[9px] text-white/20 mb-2 uppercase tracking-widest font-bold" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Source</div>
                            <span className="text-xs text-white/70 font-semibold" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Polymarket</span>
                          </div>
                        </div>
                      </div>
                    )}
                    {bottomTab === "Positions" && (
                      <PositionsDexPanel user={user} userPositions={userPositions} allMarkets={allMarkets} marketId={marketId} />
                    )}
                 </div>
              </div>
              )}
           </div>

           <div className="shrink-0 w-full lg:w-[340px] lg:max-h-none max-h-[500px]" style={{ borderLeft: '1px solid rgba(255,255,255,0.04)', background: 'linear-gradient(180deg, rgba(255,255,255,0.015) 0%, rgba(255,255,255,0.005) 100%)' }}>
               <TradePanel market={market} />
           </div>
        </div>
        
        <div className="h-8 hidden sm:flex items-center justify-between px-5 text-[10px] text-white/15 select-none" style={{ fontFamily: "system-ui, -apple-system, sans-serif", background: 'rgba(255,255,255,0.008)', borderTop: '1px solid rgba(255,255,255,0.03)' }}>
           <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#10b981', boxShadow: '0 0 6px rgba(16,185,129,0.5)' }}></div>
              <span className="font-semibold text-emerald-500/60">Live</span>
              <span className="text-white/8">·</span>
              <span className="text-white/20">Polymarket Data Feed</span>
           </div>
           <div className="flex items-center gap-4 tabular-nums text-white/15">
              <span>{market ? `${market.outcomes?.length || 2} outcomes` : "--"}</span>
              <span className="text-white/8">v2.4.0</span>
           </div>
        </div>

        {analysisModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8" data-testid="modal-scout-analysis">
            <div className="absolute inset-0 backdrop-blur-md" style={{ background: 'rgba(0,0,0,0.6)' }} onClick={() => setAnalysisModalOpen(false)} />
            <div className="relative w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl" style={{ background: 'linear-gradient(135deg, rgba(10,15,26,0.97) 0%, rgba(6,10,20,0.98) 100%)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: `0 32px 64px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04), 0 0 40px ${headerClubColor}08`, backdropFilter: 'blur(24px)' }}>
              <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.06]">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/10">
                    <Zap className="w-4 h-4 text-emerald-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-white/90" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Scout Agent Analysis</h2>
                    <p className="text-[10px] text-white/30" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{market?.name || "Market Analysis"}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {analysisGenerated && (
                    <button
                      data-testid="button-regenerate-analysis"
                      onClick={generateAnalysis}
                      disabled={analysisLoading}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-[10px] text-white/40 hover:text-white/70 bg-white/[0.04] rounded-lg hover:bg-white/[0.08] transition-colors disabled:opacity-50"
                      style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
                    >
                      <Zap className="w-3 h-3" />
                      Regenerate
                    </button>
                  )}
                  <button
                    data-testid="button-close-analysis"
                    onClick={() => setAnalysisModalOpen(false)}
                    className="flex items-center justify-center w-8 h-8 rounded-lg text-white/30 hover:text-white/70 hover:bg-white/[0.06] transition-colors"
                  >
                    <span className="text-lg leading-none">&times;</span>
                  </button>
                </div>
              </div>

              <div ref={analysisRef} className="flex-1 overflow-auto px-6 py-5">
                {analysisLoading && !analysis && (
                  <div className="flex flex-col items-center justify-center py-16 gap-4">
                    <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
                    <div className="text-center space-y-1">
                      <p className="text-xs text-white/50" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Analyzing market data...</p>
                      <p className="text-[10px] text-white/20" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Fetching standings, fixtures, player stats, and projections</p>
                    </div>
                  </div>
                )}
                {analysis && (
                  <div className="prose prose-invert prose-sm max-w-none
                    [&_h2]:text-sm [&_h2]:text-white/90 [&_h2]:font-bold [&_h2]:mt-6 [&_h2]:mb-3 [&_h2]:pb-2 [&_h2]:border-b [&_h2]:border-white/[0.06]
                    [&_h3]:text-[13px] [&_h3]:text-emerald-400/80 [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-2
                    [&_h4]:text-xs [&_h4]:text-white/70 [&_h4]:font-semibold [&_h4]:mt-3 [&_h4]:mb-1
                    [&_p]:text-[13px] [&_p]:text-white/55 [&_p]:leading-relaxed [&_p]:mb-3
                    [&_ul]:text-[13px] [&_ul]:text-white/55 [&_ul]:leading-relaxed [&_ul]:mb-3 [&_ul]:space-y-1
                    [&_ol]:text-[13px] [&_ol]:text-white/55 [&_ol]:leading-relaxed [&_ol]:mb-3 [&_ol]:space-y-1
                    [&_li]:text-[13px] [&_li]:text-white/55 [&_li]:leading-relaxed
                    [&_strong]:text-white/90 [&_strong]:font-semibold
                    [&_hr]:border-white/[0.06] [&_hr]:my-4
                    [&_code]:text-emerald-400/70 [&_code]:text-xs [&_code]:bg-white/[0.04] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded
                  " style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                    <ReactMarkdown>{analysis.replace(/---INTENT---[\s\S]*?---END_INTENT---/g, "").trim()}</ReactMarkdown>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between px-6 py-3 border-t border-white/[0.06]">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/60"></div>
                  <span className="text-[10px] text-white/20 font-mono">
                    {analysisLoading ? "Streaming..." : analysisGenerated ? "Based on live FPL + Polymarket data" : ""}
                  </span>
                </div>
                <span className="text-[10px] text-white/10 font-mono">Scout v2.4</span>
              </div>
            </div>
          </div>
        )}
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
            <Loader2 className="w-4 h-4 animate-spin text-white/50" />
            <span className="text-white/50 text-sm">Loading live markets...</span>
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
