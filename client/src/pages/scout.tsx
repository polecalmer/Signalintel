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
      { title: "Market Opportunity", content: "The 'Haaland Goal' market is trading at 62¢. My model prices this at 55¢ given the rotation risk. This suggests the market is currently overpriced." },
      { title: "Strategy", content: "Consider opening a SHORT position or hedging with Alvarez Anytime Goal (trading at 35¢)." }
    ]
  }
];

// --- COMPONENTS ---

function ContextCard({ data }: { data: any }) {
  return (
    <div className="bg-[#111] border border-[#222] p-2 rounded-sm mb-2 group hover:border-primary/50 transition-colors cursor-pointer">
      <div className="flex justify-between items-center mb-1">
        <span className="text-[9px] font-mono text-muted-foreground uppercase flex items-center gap-1">
          {data.type === "MARKET_DATA" && <Activity className="w-3 h-3 text-primary" />}
          {data.type === "PLAYER_STATS" && <BarChart2 className="w-3 h-3 text-blue-400" />}
          {data.type === "SOCIAL_SENTIMENT" && <Globe className="w-3 h-3 text-purple-400" />}
          {data.type === "INJURY_REPORT" && <Activity className="w-3 h-3 text-red-400" />}
          {data.type}
        </span>
        <div className="flex items-center gap-1">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          <span className="text-[8px] text-green-500 font-mono">{data.status}</span>
        </div>
      </div>
      <div className="flex justify-between items-end">
        <div>
          <div className="text-xs font-bold text-foreground">{data.label}</div>
          <div className="text-[10px] text-muted-foreground">{data.value}</div>
        </div>
        <div className="text-right">
          <div className="text-xs font-mono text-primary">{data.metric}</div>
          <div className="text-[9px] text-muted-foreground">{data.delta}</div>
        </div>
      </div>
    </div>
  );
}

function Message({ msg }: { msg: any }) {
  return (
    <div className={cn("flex gap-4 mb-6", msg.role === 'user' ? "flex-row-reverse" : "")}>
      <div className={cn(
        "w-8 h-8 rounded-sm flex items-center justify-center shrink-0 border",
        msg.role === 'assistant' 
          ? "bg-primary/10 border-primary/20 text-primary" 
          : "bg-[#222] border-[#333] text-gray-300"
      )}>
        {msg.role === 'assistant' ? <Bot className="w-5 h-5" /> : <span className="font-bold text-xs">YOU</span>}
      </div>
      
      <div className={cn("flex-1 max-w-[80%]", msg.role === 'user' ? "text-right" : "")}>
        {msg.thinking && (
           <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground mb-2 bg-[#111] py-1 px-2 rounded-sm border border-[#222] w-fit">
              <Cpu className="w-3 h-3 animate-spin" />
              <span>{msg.thinking}</span>
           </div>
        )}
        
        {msg.role === 'user' ? (
           <div className="bg-[#222] border border-[#333] text-sm p-3 rounded-sm inline-block text-left text-gray-200">
              {msg.content}
           </div>
        ) : (
           <div className="space-y-3">
              <p className="text-sm text-gray-300">{msg.content}</p>
              {msg.sections?.map((section: any, i: number) => (
                 <div key={i} className="bg-[#111] border border-[#222] rounded-sm p-3">
                    <h4 className="text-xs font-bold text-primary mb-1 uppercase tracking-wide flex items-center gap-2">
                       <div className="w-1 h-3 bg-primary" />
                       {section.title}
                    </h4>
                    <p className="text-xs text-gray-400 leading-relaxed">{section.content}</p>
                 </div>
              ))}
              
              <div className="flex gap-2 mt-2">
                 <button className="flex items-center gap-1.5 px-3 py-1.5 bg-[#111] hover:bg-[#222] border border-[#222] hover:border-[#333] rounded-sm text-xs text-muted-foreground transition-colors">
                    <FileJson className="w-3 h-3" /> View Raw Source
                 </button>
                 <button className="flex items-center gap-1.5 px-3 py-1.5 bg-[#111] hover:bg-[#222] border border-[#222] hover:border-[#333] rounded-sm text-xs text-muted-foreground transition-colors">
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
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  return (
    <TerminalLayout>
      <div className="flex h-full overflow-hidden bg-[#090909] font-sans">
        
        {/* Left Sidebar: History */}
        <div className="w-64 border-r border-[#1e1e1e] bg-[#0a0a0a] flex flex-col shrink-0">
           <div className="p-3 border-b border-[#1e1e1e] flex items-center justify-between">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Scout History</span>
              <Button size="icon" variant="ghost" className="h-6 w-6 text-muted-foreground">
                 <Search className="w-3 h-3" />
              </Button>
           </div>
           <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {CONVERSATION_HISTORY.map((item) => (
                 <button key={item.id} className="w-full text-left p-2 rounded-sm hover:bg-[#161616] group transition-colors">
                    <div className="text-xs font-medium text-gray-300 group-hover:text-primary truncate">{item.title}</div>
                    <div className="text-[10px] text-gray-600">{item.date}</div>
                 </button>
              ))}
           </div>
           <div className="p-3 border-t border-[#1e1e1e]">
              <Button variant="outline" className="w-full justify-start gap-2 border-[#222] hover:bg-[#161616] text-xs h-8">
                 <Database className="w-3 h-3" /> Connect Data Source
              </Button>
           </div>
        </div>

        {/* Center: Chat Interface */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#090909]">
           <div className="h-12 border-b border-[#1e1e1e] flex items-center px-4 justify-between bg-[#0a0a0a]">
              <div className="flex items-center gap-2">
                 <Radar className="w-4 h-4 text-primary" />
                 <span className="font-bold text-sm text-white">Scout AI</span>
                 <span className="bg-primary/10 text-primary px-1.5 py-0.5 text-[9px] rounded-sm border border-primary/20">v2.1 ONLINE</span>
              </div>
              <div className="flex items-center gap-4 text-[10px] text-gray-500 font-mono">
                 <span className="flex items-center gap-1"><Zap className="w-3 h-3 text-yellow-500" /> LOW LATENCY</span>
                 <span className="flex items-center gap-1"><Lock className="w-3 h-3 text-green-500" /> SECURE ENCLAVE</span>
              </div>
           </div>

           <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
              {MESSAGES.map(msg => (
                 <Message key={msg.id} msg={msg} />
              ))}
              <div ref={messagesEndRef} />
           </div>

           <div className="p-4 border-t border-[#1e1e1e] bg-[#0a0a0a]">
              <div className="relative max-w-4xl mx-auto">
                 <input 
                    className="w-full bg-[#141414] border border-[#262626] rounded-md py-3 pl-4 pr-12 text-sm text-gray-200 outline-none focus:border-primary/50 transition-colors font-mono"
                    placeholder="Ask Scout about markets, players, or strategies..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && setInput('')}
                 />
                 <button className="absolute right-2 top-2 p-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-sm transition-colors">
                    <Send className="w-4 h-4" />
                 </button>
              </div>
              <div className="text-[10px] text-center text-gray-600 mt-2 font-mono">
                 AI-generated insights may be inaccurate. Verify with official LCR data feeds.
              </div>
           </div>
        </div>

        {/* Right Sidebar: LCR Data Feed */}
        <div className="w-72 border-l border-[#1e1e1e] bg-[#0a0a0a] flex flex-col shrink-0">
           <div className="h-12 border-b border-[#1e1e1e] flex items-center px-3 justify-between">
              <div className="flex items-center gap-2">
                 <Activity className="w-4 h-4 text-primary" />
                 <span className="font-bold text-xs text-white uppercase tracking-wider">LCR Feed</span>
              </div>
              <div className="flex items-center gap-1">
                 <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                 <span className="text-[9px] text-primary font-mono">LIVE</span>
              </div>
           </div>
           
           <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
              <div className="text-[10px] font-mono text-gray-500 mb-2 uppercase tracking-widest">Active Context</div>
              {LCR_CONTEXT.map(item => (
                 <ContextCard key={item.id} data={item} />
              ))}

              <div className="mt-6 text-[10px] font-mono text-gray-500 mb-2 uppercase tracking-widest">System Logs</div>
              <div className="font-mono text-[9px] space-y-1 text-gray-600 bg-[#111] p-2 rounded-sm border border-[#1e1e1e]">
                 <div>[11:04:23] Ingesting Opta V3 feed...</div>
                 <div>[11:04:24] Calculating volatility index...</div>
                 <div>[11:04:25] <span className="text-primary">New signal detected: SHORT MCI</span></div>
                 <div>[11:04:26] Cache invalidated: user_62</div>
              </div>
           </div>
        </div>

      </div>
    </TerminalLayout>
  );
}
