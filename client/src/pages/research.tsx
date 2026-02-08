import React, { useState } from "react";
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
  Calendar,
  AlertTriangle,
  User,
  Users,
  Target,
  ArrowRight,
  Activity
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

// --- MOCK CONTEXT DATA ---

const MY_TEAM_CONTEXT = [
  { id: 1, player: "Haaland", team: "MCI", status: "Warning", note: "Rotation Risk (75%)", metric: "-0.4 xMin" },
  { id: 2, player: "Saka", team: "ARS", status: "Neutral", note: " facing Low Block", metric: "0.2 xGI" },
  { id: 3, player: "Estupiñan", team: "BHA", status: "Good", note: "High attacking threat", metric: "+0.3 xA" },
];

const RIVAL_WATCH = [
  { rival: "Pep Roulette", player: "Foden", impact: "High", note: "Benched last UCL match, likely to start." },
  { rival: "Ange Ball", player: "Son", impact: "Medium", note: "Overperforming xG by 2.1 (Sustainability risk)." },
];

const RESEARCH_FEED = [
  {
    id: 1,
    type: "REPORT",
    source: "The Athletic",
    title: "Tactical Analysis: Liverpool's Box Midfield Vulnerability",
    preview: "Klopp's shift leaves gaps in half-spaces...",
    author: "Michael Cox",
    time: "10:42",
    tags: ["Tactics", "LIV"],
    relevance: "High (Owning Salah)"
  },
  {
    id: 2,
    type: "DATA",
    source: "Opta Pro",
    title: "xG Overperformance: Son Heung-min",
    preview: "Variance analysis suggests regression to mean...",
    author: "System",
    time: "09:15",
    tags: ["Data", "TOT"],
    relevance: "High (Rival Asset)"
  },
  {
    id: 3,
    type: "NEWS",
    source: "Reuters / Romano",
    title: "KDB Misses Training",
    preview: "Kevin De Bruyne absent from open session...",
    author: "Fabrizio Romano",
    time: "08:30",
    tags: ["News", "MCI"],
    relevance: "Critical (Haaland Supply)"
  },
  {
    id: 4,
    type: "NOTES",
    source: "Scout AI",
    title: "Brentford Defensive Set Pieces",
    preview: "Conceding 0.8 xG per game from corners...",
    author: "AI Model",
    time: "Yesterday",
    tags: ["Opponent", "BRE"],
    relevance: "Medium"
  }
];

// --- COMPONENTS ---

function ContextRow({ data, type }: { data: any, type: "TEAM" | "RIVAL" }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0 hover:bg-secondary/30 px-3 cursor-pointer group transition-colors">
      <div className="flex items-center gap-2">
        <div className={cn(
          "w-1.5 h-1.5 rounded-full",
          data.status === "Warning" ? "bg-rose-500" : 
          data.status === "Good" ? "bg-emerald-500" : "bg-muted-foreground"
        )} />
        <div>
          <div className="flex items-center gap-1.5">
             <span className="text-xs font-semibold text-foreground">{data.player}</span>
             {type === "RIVAL" && <span className="text-[9px] text-muted-foreground bg-secondary px-1 rounded-sm border border-border">vs {data.rival}</span>}
          </div>
          <div className="text-[10px] text-muted-foreground line-clamp-1">{data.note}</div>
        </div>
      </div>
      <div className="text-right">
        {type === "TEAM" ? (
           <span className={cn(
              "text-[10px] font-mono",
              data.metric.startsWith('-') ? "text-rose-500" : "text-emerald-500"
           )}>{data.metric}</span>
        ) : (
           <Activity className="w-3 h-3 text-muted-foreground group-hover:text-foreground" />
        )}
      </div>
    </div>
  );
}

function FeedItem({ item }: { item: typeof RESEARCH_FEED[0] }) {
  return (
    <div className="flex gap-3 p-3 border-b border-border hover:bg-secondary/20 cursor-pointer group transition-colors">
       <div className="w-12 shrink-0 pt-1">
          <span className="text-[10px] font-mono text-muted-foreground">{item.time}</span>
       </div>
       <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
             <Badge variant="outline" className={cn(
                "text-[9px] px-1 py-0 h-4 rounded-[2px] border font-mono uppercase",
                item.type === "REPORT" ? "border-blue-500/30 text-blue-500 bg-blue-500/5" :
                item.type === "DATA" ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/5" :
                item.type === "NEWS" ? "border-rose-500/30 text-rose-500 bg-rose-500/5" :
                "border-primary/30 text-primary bg-primary/5"
             )}>
                {item.type}
             </Badge>
             <span className="text-[10px] font-bold uppercase text-muted-foreground">{item.source}</span>
             {item.relevance && <span className="text-[9px] text-muted-foreground/60 italic ml-auto">• {item.relevance}</span>}
          </div>
          <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors leading-tight mb-1">{item.title}</h3>
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{item.preview}</p>
       </div>
    </div>
  );
}

export default function Research() {
  const { toast } = useToast();
  const [feedTab, setFeedTab] = useState("Relevance Feed");
  const [searchTerm, setSearchTerm] = useState("");

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden">
        
        {/* Institutional Header */}
        <div className="h-14 border-b border-border flex items-center justify-between px-4 bg-background shrink-0">
           <div className="flex items-center gap-3">
              <div className="p-1.5 bg-secondary/50 rounded-sm border border-border">
                 <FileText className="w-4 h-4 text-foreground" />
              </div>
              <div>
                 <h1 className="text-sm font-semibold text-foreground">Intelligence Terminal</h1>
                 <p className="text-[10px] text-muted-foreground font-mono">Context-Aware Research & Data</p>
              </div>
           </div>
           
           <div className="flex items-center gap-2">
              <div className="relative">
                 <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-muted-foreground" />
                 <input className="bg-secondary/30 border border-border rounded-sm py-1.5 pl-8 pr-3 text-xs w-64 focus:w-80 transition-all outline-none placeholder:text-muted-foreground" placeholder="Query knowledge base..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </div>
              <Button variant="outline" className="h-8 w-8 p-0 border-border hover:bg-secondary" onClick={() => { toast({ title: "Research Filters", description: "Filter research by source type, relevance level, and topic tags to refine your intelligence feed." }); }}>
                 <Filter className="w-3.5 h-3.5 text-muted-foreground" />
              </Button>
           </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
           
           {/* Left: Context Brief (My Team & Rivals) */}
           <div className="w-72 border-r border-border bg-card/10 flex flex-col shrink-0">
              
              {/* My Team Section */}
              <div className="flex flex-col border-b border-border">
                 <div className="p-3 bg-secondary/20 border-b border-border flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                       <User className="w-3 h-3" /> My Squad Impact
                    </span>
                    <Badge variant="outline" className="text-[9px] h-4 px-1 border-border font-mono text-muted-foreground">3 Alerts</Badge>
                 </div>
                 <div>
                    {MY_TEAM_CONTEXT.map(item => (
                       <ContextRow key={item.id} data={item} type="TEAM" />
                    ))}
                 </div>
              </div>

              {/* Rival Watch Section */}
              <div className="flex flex-col border-b border-border">
                 <div className="p-3 bg-secondary/20 border-b border-border flex justify-between items-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                       <Users className="w-3 h-3" /> Rival Watch
                    </span>
                 </div>
                 <div>
                    {RIVAL_WATCH.map((item, i) => (
                       <ContextRow key={i} data={item} type="RIVAL" />
                    ))}
                 </div>
              </div>

              {/* Active Thesis */}
              <div className="flex-1 p-3 bg-background">
                 <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                    <Target className="w-3 h-3" /> Active Search Context
                 </div>
                 <div className="bg-secondary/30 border border-border rounded-sm p-3">
                    <div className="text-xs font-semibold text-foreground mb-1">"Haaland replacement options"</div>
                    <div className="text-[10px] text-muted-foreground leading-relaxed mb-2">
                       You searched this 2h ago. Scout is monitoring Watkins, Solanke, and Isak for performance deltas.
                    </div>
                    <Button variant="link" className="h-auto p-0 text-[10px] text-primary hover:text-primary/80" onClick={() => { toast({ title: "Full Analysis", description: "Detailed player comparison analysis with xG models and price trajectory projections will be available in a future release." }); }}>
                       View Analysis <ArrowRight className="w-3 h-3 ml-1" />
                    </Button>
                 </div>
              </div>
           </div>

           {/* Center: Intelligence Stream */}
           <div className="flex-1 flex flex-col min-w-0 bg-background border-r border-border">
              <div className="h-10 border-b border-border flex items-center justify-between px-3 bg-card/20">
                 <div className="flex gap-4">
                    {["Relevance Feed", "Latest", "Saved"].map(tab => (
                       <button key={tab} data-testid={`button-feed-${tab.toLowerCase().replace(/\s/g, '-')}`} onClick={() => setFeedTab(tab)} className={cn(
                          "text-xs font-medium h-10 px-1 transition-colors",
                          feedTab === tab ? "font-semibold text-foreground border-b-2 border-primary" : "text-muted-foreground hover:text-foreground"
                       )}>{tab}</button>
                    ))}
                 </div>
                 <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono">
                    <span>Sources: 12 Active</span>
                 </div>
              </div>
              
              <div className="flex-1 overflow-y-auto custom-scrollbar">
                 {RESEARCH_FEED.map(item => (
                    <FeedItem key={item.id} item={item} />
                 ))}
                 {/* Duplicate for scroll feel */}
                 {RESEARCH_FEED.map(item => (
                    <FeedItem key={`dup-${item.id}`} item={{...item, id: item.id + 10}} />
                 ))}
              </div>
           </div>

           {/* Right: Data Panel / Scout Summary */}
           <div className="w-80 bg-card/10 flex flex-col shrink-0">
              <div className="p-4 border-b border-border">
                 <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-1">Selected Insight</h3>
                 <h2 className="text-sm font-bold text-foreground">Liverpool's Box Midfield Vulnerability</h2>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                 <div className="space-y-2">
                    <div className="text-[10px] font-bold uppercase text-muted-foreground">Scout Summary</div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                       The tactical shift has exposed TAA's vacated space. Opponents with fast LW counters (like Martinelli/Mitoma) have generated +0.45 xG/90 from this zone.
                    </p>
                 </div>

                 <div className="space-y-2">
                    <div className="text-[10px] font-bold uppercase text-muted-foreground">Key Stat</div>
                    <div className="bg-background border border-border p-3 rounded-sm">
                       <div className="flex justify-between items-end mb-1">
                          <span className="text-xs text-foreground">Chances Conceded (Right Zone)</span>
                          <span className="text-sm font-mono font-bold text-rose-500">+24%</span>
                       </div>
                       <div className="w-full bg-secondary h-1.5 rounded-full overflow-hidden">
                          <div className="bg-rose-500 h-full w-[75%]" />
                       </div>
                    </div>
                 </div>

                 <div className="border-t border-border pt-4">
                    <div className="text-[10px] font-bold uppercase text-muted-foreground mb-3">Related Assets</div>
                    <div className="space-y-2">
                       <div className="flex items-center justify-between text-xs p-2 bg-secondary/30 rounded-sm border border-border">
                          <span className="font-semibold text-foreground">Salah (LIV)</span>
                          <span className="font-mono text-muted-foreground">Own</span>
                       </div>
                       <div className="flex items-center justify-between text-xs p-2 bg-secondary/30 rounded-sm border border-border">
                          <span className="font-semibold text-foreground">Trent (LIV)</span>
                          <span className="font-mono text-rose-500">Sell Risk</span>
                       </div>
                    </div>
                 </div>
              </div>
              
              <div className="p-4 border-t border-border bg-background">
                 <Button className="w-full h-8 text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => { window.location.href = '/simulations'; }}>
                    Run Simulation
                 </Button>
              </div>
           </div>

        </div>
      </div>
    </TerminalLayout>
  );
}
