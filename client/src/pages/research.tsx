import React from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { 
  FileText, 
  Youtube, 
  Twitter, 
  TrendingUp, 
  Search, 
  Filter, 
  Bookmark, 
  MoreHorizontal,
  Lightbulb,
  ExternalLink,
  PlayCircle,
  BarChart2,
  Calendar
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

// --- MOCK DATA ---

const AI_INSIGHTS = [
  { 
    id: 1, 
    title: "Haaland Rotation Risk High", 
    summary: "Scout AI detects 75% probability of rotation for GW25 due to UCL fixture congestion. Alvarez starting probability elevated to 60%.", 
    impact: "High", 
    asset: "Erling Haaland",
    time: "2h ago"
  },
  { 
    id: 2, 
    title: "Saka vs Low Block Teams", 
    summary: "Historical analysis shows Saka's xGI drops by 0.4 per 90 against teams playing a 5-4-1 low block (like Everton this week).", 
    impact: "Medium", 
    asset: "Bukayo Saka",
    time: "5h ago"
  }
];

const RESEARCH_FEED = [
  {
    id: 1,
    type: "REPORT",
    source: "The Athletic",
    title: "Tactical Analysis: How Liverpool's new midfield structure exposes them to counters",
    preview: "Klopp's shift to the box midfield has left gaps in the half-spaces that pacy wingers are exploiting...",
    author: "Michael Cox",
    date: "Feb 07, 2026",
    tags: ["Tactics", "LIV"]
  },
  {
    id: 2,
    type: "TWEET",
    source: "FabrizioRomano",
    handle: "@FabrizioRomano",
    content: "🚨 EXCLUSIVE: Kevin De Bruyne missed training today due to minor hamstring discomfort. Pep Guardiola to decide tomorrow. 🔵 #MCFC",
    date: "1h ago",
    tags: ["News", "MCI"]
  },
  {
    id: 3,
    type: "VIDEO",
    source: "Tifo Football",
    title: "Why Arsenal are scoring so many set-piece goals",
    thumbnail: "https://placehold.co/600x340/1a1a1a/FFF?text=Set+Piece+Analysis",
    duration: "12:45",
    date: "Yesterday",
    tags: ["Video", "ARS"]
  },
  {
    id: 4,
    type: "DATA",
    source: "Opta Analyst",
    title: "Expected Goals (xG) Overperformance: Sustainable or Luck?",
    preview: "Analyzing Son Heung-min's finishing variance over the last 5 seasons reveals a consistent ability to beat xG models...",
    date: "Feb 06, 2026",
    tags: ["Data", "TOT"]
  }
];

const HISTORICAL_DATA = [
  { match: "Haaland vs Brentford", stat: "3 Goals in 2 Apps", trend: "positive" },
  { match: "Salah vs Man Utd", stat: "12 Goals in 14 Apps", trend: "positive" },
  { match: "Watkins vs Top 4", stat: "0.2 xG per 90 (avg 0.5)", trend: "negative" },
];

// --- COMPONENTS ---

function InsightCard({ data }: { data: typeof AI_INSIGHTS[0] }) {
  return (
    <div className="bg-primary/5 border border-primary/20 rounded-sm p-4 relative overflow-hidden group hover:bg-primary/10 transition-colors cursor-pointer">
      <div className="absolute top-0 left-0 w-1 h-full bg-primary" />
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-primary" />
          <span className="text-xs font-bold text-primary uppercase tracking-wider">Scout Insight</span>
        </div>
        <span className="text-[10px] text-muted-foreground font-mono">{data.time}</span>
      </div>
      <h3 className="font-bold text-foreground text-sm mb-1 group-hover:underline">{data.title}</h3>
      <p className="text-xs text-muted-foreground leading-relaxed mb-3">{data.summary}</p>
      <div className="flex items-center justify-between">
        <Badge variant="outline" className="text-[10px] bg-background text-foreground border-border font-mono">{data.asset}</Badge>
        <span className={cn(
          "text-[10px] font-bold uppercase font-mono px-1.5 py-0.5 rounded-sm",
          data.impact === "High" ? "bg-rose-500/10 text-rose-500" : "bg-yellow-500/10 text-yellow-500"
        )}>
          {data.impact} Impact
        </span>
      </div>
    </div>
  );
}

function FeedItem({ item }: { item: typeof RESEARCH_FEED[0] }) {
  if (item.type === "TWEET") {
    return (
      <div className="bg-card border border-border rounded-sm p-4 hover:border-accent/50 transition-colors group">
        <div className="flex justify-between items-start mb-2">
          <div className="flex items-center gap-2">
            <Twitter className="w-4 h-4 text-[#1DA1F2]" />
            <span className="text-xs font-bold text-foreground">{item.source}</span>
            <span className="text-[10px] text-muted-foreground">{item.handle}</span>
          </div>
          <span className="text-[10px] text-muted-foreground font-mono">{item.date}</span>
        </div>
        <p className="text-sm text-foreground mb-3">{item.content}</p>
        <div className="flex gap-2">
          {item.tags.map(tag => (
            <span key={tag} className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded-sm">#{tag}</span>
          ))}
        </div>
      </div>
    );
  }

  if (item.type === "VIDEO") {
    return (
      <div className="bg-card border border-border rounded-sm overflow-hidden hover:border-red-500/50 transition-colors group">
        <div className="relative h-32 bg-secondary group-hover:brightness-110 transition-all">
          <div className="absolute inset-0 flex items-center justify-center">
            <PlayCircle className="w-10 h-10 text-white/80 group-hover:text-white transition-colors" />
          </div>
          <span className="absolute bottom-2 right-2 bg-black/80 text-white text-[10px] px-1 py-0.5 rounded-sm font-mono">{item.duration}</span>
        </div>
        <div className="p-3">
          <div className="flex items-center gap-2 mb-1">
            <Youtube className="w-3 h-3 text-red-500" />
            <span className="text-[10px] text-muted-foreground font-mono">{item.source}</span>
          </div>
          <h3 className="font-bold text-sm text-foreground mb-2 line-clamp-2">{item.title}</h3>
          <div className="flex justify-between items-center">
             <div className="flex gap-1">
               {item.tags.map(tag => (
                 <span key={tag} className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded-sm">#{tag}</span>
               ))}
             </div>
             <span className="text-[10px] text-muted-foreground">{item.date}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-sm p-4 hover:border-primary/50 transition-colors group cursor-pointer">
      <div className="flex justify-between items-start mb-2">
        <div className="flex items-center gap-2">
           {item.type === "DATA" ? <BarChart2 className="w-4 h-4 text-emerald-500" /> : <FileText className="w-4 h-4 text-blue-500" />}
           <span className="text-xs font-bold text-foreground">{item.source}</span>
        </div>
        <span className="text-[10px] text-muted-foreground font-mono">{item.date}</span>
      </div>
      <h3 className="font-bold text-sm text-foreground mb-1 group-hover:text-primary transition-colors">{item.title}</h3>
      <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{item.preview}</p>
      <div className="flex items-center justify-between">
        <div className="flex gap-1">
          {item.tags.map(tag => (
            <span key={tag} className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded-sm">#{tag}</span>
          ))}
        </div>
        {item.author && <span className="text-[10px] text-muted-foreground">By {item.author}</span>}
      </div>
    </div>
  );
}

export default function Research() {
  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden">
        
        {/* Header */}
        <div className="h-14 border-b border-border flex items-center justify-between px-6 bg-background shrink-0">
           <div className="flex items-center gap-3">
              <div className="p-1.5 bg-secondary rounded-sm border border-border">
                 <FileText className="w-4 h-4 text-foreground" />
              </div>
              <div>
                 <h1 className="text-sm font-semibold text-foreground">Research Terminal</h1>
                 <p className="text-[10px] text-muted-foreground font-mono">Aggregated Intelligence & Insights</p>
              </div>
           </div>
           
           <div className="flex items-center gap-2">
              <div className="relative">
                 <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-muted-foreground" />
                 <input className="bg-secondary/50 border border-border rounded-sm py-1.5 pl-8 pr-3 text-xs w-64 focus:w-80 transition-all outline-none placeholder:text-muted-foreground" placeholder="Search reports, tweets, data..." />
              </div>
              <Button variant="outline" className="h-8 w-8 p-0 border-border hover:bg-secondary">
                 <Filter className="w-3.5 h-3.5 text-muted-foreground" />
              </Button>
              <Button variant="outline" className="h-8 w-8 p-0 border-border hover:bg-secondary">
                 <Bookmark className="w-3.5 h-3.5 text-muted-foreground" />
              </Button>
           </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
           
           {/* Main Feed */}
           <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
              
              {/* Scout AI Section */}
              <div className="mb-8">
                 <div className="flex items-center gap-2 mb-4">
                    <Lightbulb className="w-4 h-4 text-primary" />
                    <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Scout AI • Key Insights</h2>
                 </div>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {AI_INSIGHTS.map(insight => (
                       <InsightCard key={insight.id} data={insight} />
                    ))}
                 </div>
              </div>

              {/* Aggregated Feed */}
              <div>
                 <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                       <MoreHorizontal className="w-4 h-4 text-muted-foreground" />
                       <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Latest Intelligence</h2>
                    </div>
                    <div className="flex gap-2">
                       {["All", "Reports", "Social", "Video", "Data"].map((filter, i) => (
                          <button key={filter} className={cn(
                             "text-[10px] font-medium px-2 py-0.5 rounded-sm transition-colors",
                             i === 0 ? "bg-primary/10 text-primary border border-primary/20" : "text-muted-foreground hover:text-foreground hover:bg-secondary border border-transparent"
                          )}>
                             {filter}
                          </button>
                       ))}
                    </div>
                 </div>
                 
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {RESEARCH_FEED.map(item => (
                       <FeedItem key={item.id} item={item} />
                    ))}
                 </div>
              </div>
           </div>

           {/* Sidebar: Historical Context */}
           <div className="w-72 border-l border-border bg-card/10 flex flex-col shrink-0">
              <div className="p-4 border-b border-border">
                 <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <BarChart2 className="w-3.5 h-3.5" /> Historical Context
                 </h3>
              </div>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                 <div className="space-y-3">
                    {HISTORICAL_DATA.map((data, i) => (
                       <div key={i} className="bg-background border border-border p-3 rounded-sm">
                          <div className="flex justify-between items-start mb-1">
                             <span className="text-xs font-semibold text-foreground">{data.match}</span>
                             {data.trend === 'positive' 
                                ? <TrendingUp className="w-3 h-3 text-emerald-500" />
                                : <TrendingUp className="w-3 h-3 text-rose-500 rotate-180" />
                             }
                          </div>
                          <p className="text-xs text-muted-foreground font-mono">{data.stat}</p>
                       </div>
                    ))}
                 </div>
                 
                 <div className="border-t border-border pt-4 mt-4">
                    <h4 className="text-[10px] font-bold uppercase text-muted-foreground mb-3">Upcoming Fixtures</h4>
                    <div className="space-y-2">
                       <div className="flex justify-between items-center text-xs">
                          <span className="text-foreground">MCI vs BRE</span>
                          <span className="text-muted-foreground font-mono">Sat 15:00</span>
                       </div>
                       <div className="flex justify-between items-center text-xs">
                          <span className="text-foreground">LIV vs MUN</span>
                          <span className="text-muted-foreground font-mono">Sun 16:30</span>
                       </div>
                    </div>
                 </div>
              </div>
           </div>

        </div>
      </div>
    </TerminalLayout>
  );
}
