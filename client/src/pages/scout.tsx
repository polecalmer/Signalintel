import React, { useState, useEffect, useRef } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { 
  Radar, 
  Send, 
  Cpu, 
  Database, 
  Zap, 
  BarChart2, 
  Search, 
  Terminal as TerminalIcon,
  Bot,
  ChevronRight,
  MoreHorizontal,
  FileJson,
  Activity,
  Lock,
  Globe
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

// --- MOCK DATA ---

const CONVERSATION_HISTORY = [
  { id: 1, title: "Haaland Injury Impact Analysis", date: "2m ago" },
  { id: 2, title: "GW23 Differential Picks", date: "1h ago" },
  { id: 3, title: "Market Liquidity Scan: MID", date: "4h ago" },
  { id: 4, title: "Salah vs Saka ROI Projection", date: "1d ago" },
];

const LCR_CONTEXT = [
  { 
    id: 1, 
    type: "MARKET_DATA", 
    label: "MCI vs BRE", 
    value: "Haaland Goal", 
    metric: "0.62", 
    delta: "+4.5%", 
    status: "LIVE" 
  },
  { 
    id: 2, 
    type: "PLAYER_STATS", 
    label: "E. Haaland", 
    value: "xG/90", 
    metric: "1.12", 
    delta: "Top 1%", 
    status: "CACHED" 
  },
  { 
    id: 3, 
    type: "SOCIAL_SENTIMENT", 
    label: "Twitter/X", 
    value: "Volume", 
    metric: "High", 
    delta: "Bullish", 
    status: "STREAMING" 
  },
  { 
    id: 4, 
    type: "INJURY_REPORT", 
    label: "Physio Room", 
    value: "Status", 
    metric: "75%", 
    delta: "Yellow", 
    status: "UPDATED" 
  },
];

const MESSAGES = [
  { 
    id: 1, 
    role: "user", 
    content: "Analyze the impact of Haaland's potential rotation on the MCI vs BRE market." 
  },
  { 
    id: 2, 
    role: "assistant", 
    content: "Based on the latest LCR data, here is the breakdown:", 
    thinking: "Accessing player_stats_v2... correlates with historical_pep_roulette... scanning market_depth...",
    sections: [
      { title: "Risk Assessment", content: "High rotation risk detected. Pep Guardiola cited 'fatigue' in the press conference 2 hours ago. Market implies a 75% start probability, down from 90% yesterday." },
      { title: "Market Opportunity", content: "The 'Haaland Goal' market is trading at 62%. My model prices this at 55% given the rotation risk. This suggests the market is currently overpriced." },
      { title: "Strategy", content: "Consider opening a SHORT position or hedging with Alvarez Anytime Goal (trading at 35%)." }
    ]
  }
];

// --- COMPONENTS ---

function ContextCard({ data }: { data: any }) {
  return (
    <div className="bg-background border border-border p-2 rounded-none mb-2 group hover:bg-secondary transition-colors cursor-pointer">
      <div className="flex justify-between items-center mb-1">
        <span className="text-[9px] font-mono text-muted-foreground uppercase flex items-center gap-1">
          {data.type === "MARKET_DATA" && <Activity className="w-3 h-3 text-foreground" />}
          {data.type === "PLAYER_STATS" && <BarChart2 className="w-3 h-3 text-foreground" />}
          {data.type === "SOCIAL_SENTIMENT" && <Globe className="w-3 h-3 text-foreground" />}
          {data.type === "INJURY_REPORT" && <Activity className="w-3 h-3 text-foreground" />}
          {data.type}
        </span>
        <div className="flex items-center gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-black animate-pulse" />
          <span className="text-[8px] text-foreground font-mono">{data.status}</span>
        </div>
      </div>
      <div className="flex justify-between items-end">
        <div>
          <div className="text-xs font-bold text-foreground font-serif">{data.label}</div>
          <div className="text-[10px] text-muted-foreground">{data.value}</div>
        </div>
        <div className="text-right">
          <div className="text-xs font-mono text-foreground font-bold">{data.metric}</div>
          <div className="text-[9px] text-muted-foreground">{data.delta}</div>
        </div>
      </div>
    </div>
  );
}

function Message({ msg }: { msg: any }) {
  const { toast } = useToast();
  return (
    <div className={cn("flex gap-4 mb-6", msg.role === 'user' ? "flex-row-reverse" : "")}>
      <div className={cn(
        "w-8 h-8 flex items-center justify-center shrink-0 border border-border bg-secondary",
        msg.role === 'assistant' 
          ? "text-foreground" 
          : "bg-black text-white"
      )}>
        {msg.role === 'assistant' ? <Bot className="w-5 h-5" /> : <span className="font-bold text-xs font-serif">YOU</span>}
      </div>
      
      <div className={cn("flex-1 max-w-[80%]", msg.role === 'user' ? "text-right" : "")}>
        {msg.thinking && (
           <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground mb-2 bg-secondary py-1 px-2 border border-border w-fit">
              <Cpu className="w-3 h-3 animate-spin" />
              <span>{msg.thinking}</span>
           </div>
        )}
        
        {msg.role === 'user' ? (
           <div className="bg-secondary border border-border text-sm p-3 inline-block text-left text-foreground font-serif">
              {msg.content}
           </div>
        ) : (
           <div className="space-y-3">
              <p className="text-sm text-foreground font-serif leading-relaxed">{msg.content}</p>
              {msg.sections?.map((section: any, i: number) => (
                 <div key={i} className="bg-background border border-border p-3">
                    <h4 className="text-xs font-bold text-foreground mb-1 uppercase tracking-wide flex items-center gap-2 font-mono">
                       <div className="w-1 h-3 bg-black" />
                       {section.title}
                    </h4>
                    <p className="text-xs text-muted-foreground leading-relaxed font-serif">{section.content}</p>
                 </div>
              ))}
              
              <div className="flex gap-2 mt-2">
                 <button className="flex items-center gap-1.5 px-3 py-1.5 bg-background hover:bg-secondary border border-border text-xs text-foreground transition-colors font-mono uppercase" onClick={() => { toast({ title: "Raw Source Data", description: "View the underlying LCR data feeds, model inputs, and confidence intervals used in this analysis." }); }}>
                    <FileJson className="w-3 h-3" /> View Raw Source
                 </button>
                 <button className="flex items-center gap-1.5 px-3 py-1.5 bg-black hover:bg-black/80 border border-black text-xs text-white transition-colors font-mono uppercase" onClick={() => { toast({ title: "Execute Trade", description: "Direct trade execution from Scout AI requires a connected wallet and active market position." }); }}>
                    <TerminalIcon className="w-3 h-3" /> Execute Trade
                 </button>
              </div>
           </div>
        )}
      </div>
    </div>
  );
}

export default function Scout() {
  const { toast } = useToast();
  const [input, setInput] = useState("");
  const [activeConversation, setActiveConversation] = useState(1);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  return (
    <TerminalLayout>
      <div className="flex h-full overflow-hidden bg-background font-sans">
        
        {/* Left Sidebar: History */}
        <div className="w-64 border-r border-border bg-background flex flex-col shrink-0">
           <div className="p-3 border-b border-border flex items-center justify-between bg-secondary/30">
              <span className="text-xs font-bold text-foreground uppercase tracking-wider font-mono">Scout History</span>
              <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground hover:text-foreground" onClick={() => { toast({ title: "Search History", description: "Search through past Scout AI conversations and saved analyses." }); }}>
                 <Search className="w-3 h-3" />
              </Button>
           </div>
           <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {CONVERSATION_HISTORY.map((item) => (
                 <button key={item.id} onClick={() => setActiveConversation(item.id)} className={cn("w-full text-left p-2 group transition-colors border", activeConversation === item.id ? "bg-secondary/30 border-border" : "hover:bg-secondary border-transparent hover:border-border")}>
                    <div className="text-xs font-medium text-foreground group-hover:underline truncate font-serif">{item.title}</div>
                    <div className="text-[10px] text-muted-foreground font-mono">{item.date}</div>
                 </button>
              ))}
           </div>
           <div className="p-3 border-t border-border bg-secondary/10">
              <Button variant="outline" className="w-full justify-start gap-2 border-border hover:bg-secondary text-xs h-8 font-mono uppercase" onClick={() => { toast({ title: "Connect Data Source", description: "Connect external data feeds such as Opta, StatsBomb, or custom CSV sources to enhance Scout AI analysis." }); }}>
                 <Database className="w-3 h-3" /> Connect Data Source
              </Button>
           </div>
        </div>

        {/* Center: Chat Interface */}
        <div className="flex-1 flex flex-col min-w-0 bg-background">
           <div className="h-12 border-b border-border flex items-center px-4 justify-between bg-background">
              <div className="flex items-center gap-2">
                 <Radar className="w-4 h-4 text-foreground" />
                 <span className="font-bold text-sm text-foreground font-serif">Scout AI</span>
                 <span className="bg-secondary text-foreground px-1.5 py-0.5 text-[9px] border border-border font-mono">v2.1 ONLINE</span>
              </div>
              <div className="flex items-center gap-4 text-[10px] text-muted-foreground font-mono">
                 <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-foreground" /> LOW LATENCY</span>
                 <span className="flex items-center gap-1"><Lock className="w-3 h-3 text-foreground" /> SECURE ENCLAVE</span>
              </div>
           </div>

           <div className="flex-1 overflow-y-auto p-6 custom-scrollbar bg-secondary/5">
              {MESSAGES.map(msg => (
                 <Message key={msg.id} msg={msg} />
              ))}
              <div ref={messagesEndRef} />
           </div>

           <div className="p-4 border-t border-border bg-background">
              <div className="relative max-w-4xl mx-auto">
                 <input 
                    className="w-full bg-background border border-border rounded-none py-3 pl-4 pr-12 text-sm text-foreground outline-none focus:border-black transition-colors font-serif placeholder:text-muted-foreground/50"
                    placeholder="Ask Scout about markets, players, or strategies..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && setInput('')}
                 />
                 <button className="absolute right-2 top-2 p-1.5 bg-secondary hover:bg-black hover:text-white text-foreground transition-colors border border-transparent hover:border-black" onClick={() => { if (input.trim()) { toast({ title: "Message Sent", description: "Scout AI is processing your query..." }); setInput(''); } }}>
                    <Send className="w-4 h-4" />
                 </button>
              </div>
              <div className="text-[10px] text-center text-muted-foreground mt-2 font-mono">
                 AI-generated insights may be inaccurate. Verify with official LCR data feeds.
              </div>
           </div>
        </div>

        {/* Right Sidebar: LCR Data Feed */}
        <div className="w-72 border-l border-border bg-background flex flex-col shrink-0">
           <div className="h-12 border-b border-border flex items-center px-3 justify-between bg-secondary/30">
              <div className="flex items-center gap-2">
                 <Activity className="w-4 h-4 text-foreground" />
                 <span className="font-bold text-xs text-foreground uppercase tracking-wider font-mono">LCR Feed</span>
              </div>
              <div className="flex items-center gap-1">
                 <div className="w-1.5 h-1.5 rounded-full bg-black animate-pulse" />
                 <span className="text-[9px] text-foreground font-mono">LIVE</span>
              </div>
           </div>
           
           <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
              <div className="text-[10px] font-mono text-muted-foreground mb-2 uppercase tracking-widest border-b border-border pb-1">Active Context</div>
              {LCR_CONTEXT.map(item => (
                 <ContextCard key={item.id} data={item} />
              ))}

              <div className="mt-6 text-[10px] font-mono text-muted-foreground mb-2 uppercase tracking-widest border-b border-border pb-1">System Logs</div>
              <div className="font-mono text-[9px] space-y-1 text-muted-foreground bg-secondary/30 p-2 border border-border">
                 <div>[11:04:23] Ingesting Opta V3 feed...</div>
                 <div>[11:04:24] Calculating volatility index...</div>
                 <div>[11:04:25] <span className="text-foreground font-bold">New signal detected: SHORT MCI</span></div>
                 <div>[11:04:26] Cache invalidated: user_62</div>
              </div>
           </div>
        </div>

      </div>
    </TerminalLayout>
  );
}
