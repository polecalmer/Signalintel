import React, { useState, useEffect, useRef, useCallback } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import {
  Radar,
  Send,
  Zap,
  Bot,
  Plus,
  Loader2,
  MessageSquare,
  X,
  ArrowRight,
  TrendingUp,
  ExternalLink,
  ImagePlus,
  Lock,
  FlaskConical,
  Megaphone,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  ChevronLeft,
  Layers,
  PanelRightOpen,
  PanelRightClose,
  Activity,
  BarChart3,
  Users,
  Trophy,
  DollarSign,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useUserProfile } from "@/hooks/use-user-profile";
import { usePolymarketTrading } from "@/hooks/use-polymarket-trading";
import { TeamIdModal } from "@/components/TeamIdModal";
import { PromptPaywall } from "@/components/PromptPaywall";
import { AgentSelector, type AgentConfig } from "@/components/intelligence/AgentSelector";

function parseIntentBlocks(text: string) {
  const parts: Array<{ type: "text"; content: string } | { type: "intent"; data: Record<string, string> }> = [];
  const regex = /---INTENT---\s*([\s\S]*?)---END_INTENT---/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", content: text.slice(lastIndex, match.index) });
    }
    const lines = match[1].trim().split("\n");
    const data: Record<string, string> = {};
    for (const line of lines) {
      const idx = line.indexOf(":");
      if (idx > 0) {
        data[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
      }
    }
    parts.push({ type: "intent", data });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push({ type: "text", content: text.slice(lastIndex) });
  }

  return parts.length > 0 ? parts : [{ type: "text" as const, content: text }];
}

function SignalCard({ data }: { data: Record<string, string> }) {
  const intentType = (data.type || "").toUpperCase();
  const confidence = (data.confidence || "").toUpperCase();
  const yesPrice = parseFloat(data.yes_price) || 0;
  const noPrice = parseFloat(data.no_price) || 0;
  const mispricingVerdict = (data.mispricing || "").toUpperCase();

  const isBullish = intentType.includes("YES") || intentType === "BUY";
  const isBearish = intentType.includes("NO") || intentType === "SELL";
  const isAvoid = intentType === "AVOID";

  const accentColor = isAvoid ? "#ef4444" : isBearish ? "#ef4444" : "#10b981";
  const displayYes = yesPrice > 0 ? (yesPrice * 100).toFixed(0) : null;
  const displayNo = noPrice > 0 ? (noPrice * 100).toFixed(0) : null;

  const entryPrice = data.entry_price ? parseFloat(data.entry_price) : null;
  const marketId = data.market_id || "";
  const eventSlug = marketId ? `https://polymarket.com/event/${marketId}` : null;

  return (
    <div data-testid="signal-card" className="my-3 rounded-lg overflow-hidden" style={{ background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <div className="px-3 py-2.5 flex items-center gap-2" style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
        <div className="w-5 h-5 rounded flex items-center justify-center" style={{ background: `${accentColor}18` }}>
          {isAvoid ? <AlertTriangle className="w-3 h-3" style={{ color: accentColor }} /> :
           isBearish ? <ArrowDownRight className="w-3 h-3" style={{ color: accentColor }} /> :
           <ArrowUpRight className="w-3 h-3" style={{ color: accentColor }} />}
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: accentColor }}>
          {intentType.replace("_", " ")}
        </span>
        {mispricingVerdict && (
          <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded" style={{
            color: mispricingVerdict === "MISPRICED" ? "#10b981" : mispricingVerdict === "GENEROUS" ? "#f59e0b" : "#6b7280",
            background: mispricingVerdict === "MISPRICED" ? "rgba(16,185,129,0.1)" : mispricingVerdict === "GENEROUS" ? "rgba(245,158,11,0.1)" : "rgba(107,114,128,0.1)",
          }}>{mispricingVerdict}</span>
        )}
        <div className="ml-auto flex items-center gap-1.5">
          {data.edge && <span className="text-[9px] font-mono font-bold" style={{ color: accentColor }}>{data.edge}</span>}
          <span className={cn("text-[8px] font-bold px-1.5 py-0.5 rounded font-mono",
            confidence === "HIGH" ? "bg-emerald-500/10 text-emerald-400" :
            confidence === "MEDIUM" ? "bg-yellow-500/10 text-yellow-400" :
            "bg-red-500/10 text-red-400"
          )}>{confidence}</span>
        </div>
      </div>

      <div className="px-3 py-2">
        <div className="text-[12px] font-semibold text-white/80 leading-snug">{data.market}</div>
      </div>

      <div className="px-3 pb-2.5 flex items-center gap-3">
        {displayYes && (
          <div className="flex items-center gap-1">
            <span className="text-[8px] text-white/25 uppercase">Yes</span>
            <span className="text-sm font-bold font-mono tabular-nums text-emerald-400">{displayYes}¢</span>
          </div>
        )}
        {displayNo && (
          <div className="flex items-center gap-1">
            <span className="text-[8px] text-white/25 uppercase">No</span>
            <span className="text-sm font-bold font-mono tabular-nums text-red-400">{displayNo}¢</span>
          </div>
        )}
        {entryPrice && (
          <div className="flex items-center gap-1">
            <span className="text-[8px] text-white/25 uppercase">Entry</span>
            <span className="text-[11px] font-mono font-bold text-white/60">{(entryPrice * 100).toFixed(0)}¢</span>
          </div>
        )}
        {eventSlug && (
          <a href={eventSlug} target="_blank" rel="noopener noreferrer"
            className="ml-auto flex items-center gap-1 text-[9px] font-medium text-white/30 hover:text-white/60 transition-colors" data-testid="link-polymarket-signal">
            <ExternalLink className="w-3 h-3" /> Polymarket
          </a>
        )}
      </div>
    </div>
  );
}

function stripThinkingMarkers(text: string): string {
  return text.replace(/\[\[THINKING:.*?\]\]\n?/g, "");
}

function extractThinkingStatus(text: string): string | null {
  const matches = text.match(/\[\[THINKING:(.*?)\]\]/g);
  if (!matches || matches.length === 0) return null;
  const last = matches[matches.length - 1];
  return last.replace("[[THINKING:", "").replace("]]", "");
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.replace(/\*\*(.*?)\*\*/g, "<<BOLD>>$1<<ENDBOLD>>").split(/(<<BOLD>>.*?<<ENDBOLD>>)/);
  return parts.map((part, j) => {
    if (part.startsWith("<<BOLD>>")) {
      return <strong key={j} className="text-foreground font-semibold">{part.replace("<<BOLD>>", "").replace("<<ENDBOLD>>", "")}</strong>;
    }
    return <React.Fragment key={j}>{part}</React.Fragment>;
  });
}

function renderMarkdown(text: string) {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];
  let tableRows: string[][] = [];
  let tableHeaders: string[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} className="space-y-1 my-2">
          {listItems.map((item, i) => (
            <li key={i} className="text-xs text-foreground/90 flex items-start gap-2">
              <span className="text-foreground/30 mt-0.5 shrink-0 font-mono text-[9px]">&bull;</span>
              <span className="leading-relaxed">{renderInlineFormatting(item)}</span>
            </li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  const flushTable = () => {
    if (tableHeaders.length > 0 && tableRows.length > 0) {
      elements.push(
        <div key={`table-${elements.length}`} className="my-3 overflow-x-auto">
          <table className="w-full text-[10px] font-mono" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.1)" }}>
                {tableHeaders.map((h, j) => (
                  <th key={j} className="text-left py-1.5 px-2 text-foreground/50 font-bold uppercase tracking-wider text-[9px]">{h.trim()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row, ri) => (
                <tr key={ri} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }} className="hover:bg-white/[0.02] transition-colors">
                  {row.map((cell, ci) => (
                    <td key={ci} className="py-1.5 px-2 text-foreground/80">{renderInlineFormatting(cell.trim())}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    tableHeaders = [];
    tableRows = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const bulletMatch = line.match(/^[\s]*[-*]\s+(.*)/);
    const headerMatch = line.match(/^(#{1,3})\s+(.*)/);
    const tableMatch = line.match(/^\|(.+)\|$/);
    const separatorMatch = line.match(/^\|[\s:]*-{2,}[\s:]*(\|[\s:]*-{2,}[\s:]*)*\|$/);

    if (tableMatch && !separatorMatch) {
      flushList();
      const cells = tableMatch[1].split("|");
      if (tableHeaders.length === 0) {
        const nextLine = lines[i + 1] || "";
        if (nextLine.match(/^\|[\s:]*-{2,}/)) {
          tableHeaders = cells;
          i++;
          continue;
        }
      }
      if (tableHeaders.length > 0) {
        tableRows.push(cells);
        continue;
      }
    } else if (separatorMatch) {
      continue;
    }

    if (tableHeaders.length > 0 || tableRows.length > 0) {
      flushTable();
    }

    if (bulletMatch) {
      listItems.push(bulletMatch[1]);
      continue;
    }

    flushList();

    if (headerMatch) {
      const level = headerMatch[1].length;
      const cls = level === 1 ? "text-sm font-bold" : level === 2 ? "text-xs font-bold" : "text-xs font-semibold";
      elements.push(
        <div key={i} className={cn(cls, "text-foreground mt-3 mb-1 flex items-center gap-2")}>
          <div className="w-1 h-3 bg-foreground" />
          {headerMatch[2]}
        </div>
      );
    } else if (line.trim() === "") {
      elements.push(<div key={i} className="h-1.5" />);
    } else {
      elements.push(
        <p key={i} className="text-xs text-foreground/90 leading-relaxed">
          {renderInlineFormatting(line)}
        </p>
      );
    }
  }
  flushList();
  flushTable();
  return elements;
}

function detectFplActions(content: string): Array<{ label: string; url: string; variant: "default" | "urgent" | "transfer" | "dgw"; icon: "shield" | "transfer" | "zap" }> {
  const lower = content.toLowerCase();
  const actions: Array<{ label: string; url: string; variant: "default" | "urgent" | "transfer" | "dgw"; icon: "shield" | "transfer" | "zap" }> = [];
  const seen = new Set<string>();

  const add = (label: string, url: string, variant: "default" | "urgent" | "transfer" | "dgw", icon: "shield" | "transfer" | "zap") => {
    if (!seen.has(label)) { seen.add(label); actions.push({ label, url, variant, icon }); }
  };

  const hasTransfer = /transfer|bring in|swap|replace|sell|buy|move for|ship out|get rid of|pick up/i.test(lower);
  const hasCaptain = /captain|armband|\(c\)|triple captain|tc /i.test(lower);
  const hasFreeHit = /free hit|freehit|fh /i.test(lower);
  const hasWildcard = /wildcard|wc /i.test(lower);
  const hasBenchBoost = /bench boost|bb /i.test(lower);
  const hasDgw = /dgw|double gameweek/i.test(lower);
  const hasDeadline = /deadline|lock in|before.*deadline/i.test(lower);
  const hasSquad = /squad|starting xi|team selection|my team|formation/i.test(lower);

  if (hasTransfer) add("Make Transfers on FPL", "https://fantasy.premierleague.com/transfers", "transfer", "transfer");
  if (hasCaptain || hasSquad) add("Edit Your Team on FPL", "https://fantasy.premierleague.com/my-team", "default", "shield");
  if (hasFreeHit || hasWildcard) add("Activate Chip on FPL", "https://fantasy.premierleague.com/my-team", "dgw", "zap");
  if (hasBenchBoost) add("Activate Bench Boost on FPL", "https://fantasy.premierleague.com/my-team", "dgw", "zap");
  if (hasDgw && !hasTransfer) add("Plan DGW Transfers", "https://fantasy.premierleague.com/transfers", "dgw", "transfer");
  if (hasDeadline) add("Lock in Your Team", "https://fantasy.premierleague.com/my-team", "urgent", "shield");

  return actions.slice(0, 3);
}

function FplScoutActionCards({ content }: { content: string }) {
  const actions = detectFplActions(content);
  if (actions.length === 0) return null;

  const iconMap = {
    shield: <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>,
    transfer: <ArrowRight className="w-3 h-3" />,
    zap: <Zap className="w-3 h-3" />,
  };

  return (
    <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-white/[0.02]">
      {actions.map((action, i) => (
        <a
          key={i}
          href={action.url}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`scout-fpl-action-${i}`}
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-[9px] rounded-lg transition-all cursor-pointer group",
            action.variant === "urgent" ? "border-red-500/30 bg-red-500/5 hover:bg-red-500/15 text-red-400 hover:text-red-300" :
            action.variant === "transfer" ? "border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/15 text-emerald-400 hover:text-emerald-300" :
            action.variant === "dgw" ? "border-purple-500/30 bg-purple-500/5 hover:bg-purple-500/15 text-purple-400 hover:text-purple-300" :
            "border-foreground/20 bg-foreground/5 hover:bg-foreground/10 text-foreground/80 hover:text-foreground"
          )}
        >
          {iconMap[action.icon]}
          <span className="font-bold">{action.label}</span>
          <ExternalLink className="w-2.5 h-2.5 opacity-50 group-hover:opacity-100 transition-opacity" />
        </a>
      ))}
    </div>
  );
}

function MessageBubble({
  msg,
  isStreaming,
}: {
  msg: { role: string; content: string; images?: string[] };
  isStreaming?: boolean;
}) {
  const cleanContent = msg.role === "assistant" ? stripThinkingMarkers(msg.content) : msg.content;
  const thinkingStatus = isStreaming && msg.role === "assistant" ? extractThinkingStatus(msg.content) : null;
  const parsed = parseIntentBlocks(cleanContent);
  const hasVisibleContent = cleanContent.replace(/\s/g, "").length > 0;

  return (
    <div data-testid={`message-${msg.role}`} className={cn("flex gap-3 mb-4", msg.role === "user" ? "flex-row-reverse" : "")}>
      <div className={cn(
        "w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-white/[0.04]",
        msg.role === "assistant" ? "bg-white/[0.04] text-foreground" : "bg-foreground text-background"
      )}>
        {msg.role === "assistant" ? <Bot className="w-4 h-4" /> : <span className="text-[9px] font-bold">YOU</span>}
      </div>

      <div className={cn("flex-1 max-w-full md:max-w-[85%]", msg.role === "user" ? "text-right" : "")}>
        {msg.role === "user" ? (
          <div className="bg-white/[0.04] border border-white/[0.04] text-xs p-3 inline-block text-left text-foreground rounded-2xl backdrop-blur-sm">
            {msg.images && msg.images.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {msg.images.map((src, i) => (
                  <img key={i} src={src} alt="Screenshot" className="max-w-[200px] max-h-[150px] border border-white/[0.04] rounded-lg object-contain" />
                ))}
              </div>
            )}
            {msg.content}
          </div>
        ) : (
          <div className="space-y-0.5">
            {hasVisibleContent && parsed.map((part, i) =>
              part.type === "intent" ? (
                <SignalCard key={i} data={part.data} />
              ) : part.content.trim() ? (
                <div key={i}>{renderMarkdown(part.content)}</div>
              ) : null
            )}
            {isStreaming && thinkingStatus && (
              <div className="flex items-center gap-2 py-2">
                <Loader2 className="w-3 h-3 animate-spin text-foreground/30" />
                <span className="text-[10px] font-mono text-foreground/30">{thinkingStatus}</span>
              </div>
            )}
            {isStreaming && !thinkingStatus && (
              <span className="inline-block w-2 h-4 bg-foreground animate-pulse ml-0.5" />
            )}
            {!isStreaming && msg.role === "assistant" && (
              <FplScoutActionCards content={cleanContent} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ContextStandingsTable({ league }: { league: string }) {
  const [standings, setStandings] = useState<Array<{ position: number; name: string; played: number; won: number; drawn: number; lost: number; points: number }>>([]);
  const [loading, setLoading] = useState(true);

  const leagueSlug = league === "serie_a_standings" ? "seriea" : league === "la_liga_standings" ? "laliga" : "epl";

  useEffect(() => {
    fetch(`/api/league-standings/${leagueSlug}`)
      .then(r => r.ok ? r.json() : [])
      .then(data => setStandings(Array.isArray(data) ? data.slice(0, 10) : []))
      .catch(() => setStandings([]))
      .finally(() => setLoading(false));
  }, [leagueSlug]);

  if (loading) return <div className="py-4 flex justify-center"><Loader2 className="w-3 h-3 animate-spin text-white/20" /></div>;
  if (standings.length === 0) return null;

  return (
    <table className="w-full text-[9px] font-mono">
      <thead>
        <tr className="text-white/25 border-b border-white/[0.04]">
          <th className="text-left py-1 px-1 w-5">#</th>
          <th className="text-left py-1 px-1">Team</th>
          <th className="text-center py-1 px-1 w-5">P</th>
          <th className="text-center py-1 px-1 w-5">W</th>
          <th className="text-center py-1 px-1 w-5">D</th>
          <th className="text-center py-1 px-1 w-5">L</th>
          <th className="text-right py-1 px-1 w-7">Pts</th>
        </tr>
      </thead>
      <tbody>
        {standings.map((row, i) => {
          const zoneColor = row.position <= 4 ? "border-l-2 border-l-blue-500/40" : row.position >= 18 ? "border-l-2 border-l-red-500/40" : "";
          return (
            <tr key={i} className={cn("hover:bg-white/[0.02] transition-colors", zoneColor)}>
              <td className="py-1 px-1 text-white/30">{row.position}</td>
              <td className="py-1 px-1 text-white/60 truncate max-w-[100px]">{row.name}</td>
              <td className="py-1 px-1 text-center text-white/25">{row.played}</td>
              <td className="py-1 px-1 text-center text-white/30">{row.won}</td>
              <td className="py-1 px-1 text-center text-white/25">{row.drawn}</td>
              <td className="py-1 px-1 text-center text-white/25">{row.lost}</td>
              <td className="py-1 px-1 text-right font-bold text-white/60">{row.points}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function ContextPlayerForm() {
  const [players, setPlayers] = useState<Array<{ name: string; team: string; form: number; points: number; position: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/fpl/players")
      .then(r => r.json())
      .then(data => {
        const raw = Array.isArray(data) ? data : data?.elements || [];
        const posMap: Record<number, string> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };
        setPlayers(raw.map((p: any) => ({
          name: p.web_name || p.second_name || "?",
          team: p.team_short_name || `T${p.team}`,
          position: posMap[p.element_type] || "MID",
          form: parseFloat(p.form) || 0,
          points: p.total_points || 0,
        })).sort((a: any, b: any) => b.form - a.form).slice(0, 8));
      })
      .catch(() => setPlayers([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-4 flex justify-center"><Loader2 className="w-3 h-3 animate-spin text-white/20" /></div>;

  return (
    <table className="w-full text-[9px] font-mono">
      <thead>
        <tr className="text-white/25 border-b border-white/[0.04]">
          <th className="text-left py-1 px-1">Player</th>
          <th className="text-center py-1 px-1 w-8">Pos</th>
          <th className="text-right py-1 px-1 w-10">Form</th>
          <th className="text-right py-1 px-1 w-10">Pts</th>
        </tr>
      </thead>
      <tbody>
        {players.map((p, i) => (
          <tr key={i} className="hover:bg-white/[0.02] transition-colors">
            <td className="py-1 px-1 text-white/60 truncate max-w-[120px]">
              {p.name} <span className="text-white/20">{p.team}</span>
            </td>
            <td className="py-1 px-1 text-center text-white/25">{p.position}</td>
            <td className={cn("py-1 px-1 text-right font-bold", p.form >= 7 ? "text-emerald-400/80" : p.form >= 5 ? "text-yellow-400/80" : "text-white/40")}>
              {p.form.toFixed(1)}
            </td>
            <td className="py-1 px-1 text-right text-white/40">{p.points}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface IntelCard {
  type: "finding" | "alert" | "recommendation" | "edge" | "comparison";
  title: string;
  body: string;
  metrics?: Array<{ label: string; value: string; trend?: string }>;
  severity?: "high" | "medium" | "low";
}

interface ContextPanelAgentData {
  market_id: string | null;
  market_reason: string;
  summary: string;
  intel: IntelCard[];
  tables: Array<{ type: string; title: string }>;
  data_points: Array<{ label: string; value: string; trend?: string }>;
}

type HudTab = "intel" | "market" | "flows" | "table";

function HudCard({ children, glow, className, animate = true }: { children: React.ReactNode; glow?: string; className?: string; animate?: boolean }) {
  return (
    <div className={cn(
      "relative rounded-lg border border-white/[0.06] overflow-hidden",
      "bg-gradient-to-br from-white/[0.03] to-white/[0.01]",
      "backdrop-blur-xl",
      animate && "animate-in fade-in slide-in-from-bottom-2 duration-500",
      className,
    )}
    style={glow ? { boxShadow: `0 0 20px ${glow}08, inset 0 1px 0 ${glow}10` } : undefined}
    >
      {glow && (
        <div className="absolute inset-0 pointer-events-none" style={{
          background: `radial-gradient(ellipse at top, ${glow}06 0%, transparent 70%)`,
        }} />
      )}
      <div className="relative">{children}</div>
    </div>
  );
}

function HudScanline({ color }: { color: string }) {
  return (
    <div className="h-px w-full overflow-hidden relative">
      <div className="absolute inset-0" style={{
        background: `linear-gradient(90deg, transparent, ${color}40, transparent)`,
        animation: "scanline 3s ease-in-out infinite",
      }} />
    </div>
  );
}

function OwnershipFlowsView() {
  const [slopes, setSlopes] = useState<Array<{ team: string; ownership_slope: number; transfer_momentum: number; signal: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/fpl/ownership-slopes")
      .then(r => r.ok ? r.json() : [])
      .then(data => setSlopes(Array.isArray(data) ? data.slice(0, 12) : []))
      .catch(() => setSlopes([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-12">
      <div className="relative">
        <div className="w-8 h-8 rounded-full border border-white/[0.06] animate-ping" />
        <Loader2 className="w-4 h-4 animate-spin text-white/20 absolute top-2 left-2" />
      </div>
    </div>
  );

  if (slopes.length === 0) return null;
  const maxSlope = Math.max(...slopes.map(s => Math.abs(s.ownership_slope)), 0.1);
  const top3 = slopes.slice(0, 3);
  const rest = slopes.slice(3);

  return (
    <div className="space-y-3 p-3">
      <div className="grid grid-cols-3 gap-2">
        {top3.map((s, i) => {
          const isPos = s.ownership_slope > 0;
          const c = isPos ? "#10b981" : "#ef4444";
          return (
            <HudCard key={i} glow={c} className="p-2.5">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono font-bold text-white/70">{s.team}</span>
                <span className="text-[8px] font-mono tabular-nums" style={{ color: c }}>
                  {isPos ? "+" : ""}{s.ownership_slope.toFixed(2)}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.04] overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700" style={{
                  width: `${Math.min(Math.abs(s.ownership_slope) / maxSlope * 100, 100)}%`,
                  background: `linear-gradient(90deg, ${c}60, ${c})`,
                }} />
              </div>
              <div className="text-[7px] font-mono mt-1" style={{ color: `${c}90` }}>{s.signal}</div>
            </HudCard>
          );
        })}
      </div>

      <div className="space-y-1">
        {rest.map((s, i) => {
          const isPos = s.ownership_slope > 0;
          const c = isPos ? "#10b981" : "#ef4444";
          const barWidth = Math.min(Math.abs(s.ownership_slope) / maxSlope * 100, 100);
          return (
            <div key={i} className="flex items-center gap-2 group hover:bg-white/[0.02] rounded px-1.5 py-0.5 transition-colors">
              <span className="text-[8px] font-mono text-white/30 w-7 shrink-0">{s.team}</span>
              <div className="flex-1 h-1.5 bg-white/[0.02] rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-500" style={{
                  width: `${barWidth}%`,
                  background: `linear-gradient(90deg, ${c}30, ${c}80)`,
                }} />
              </div>
              <span className="text-[7px] font-mono tabular-nums w-8 text-right opacity-40 group-hover:opacity-80 transition-opacity" style={{ color: c }}>
                {isPos ? "+" : ""}{s.ownership_slope.toFixed(2)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TopPlayersView() {
  const [players, setPlayers] = useState<Array<{ name: string; team: string; position: string; form: number; total_points: number; ownership_pct: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/fpl/top-players")
      .then(r => r.ok ? r.json() : [])
      .then(data => setPlayers(Array.isArray(data) ? data.slice(0, 8) : []))
      .catch(() => setPlayers([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-12">
      <Loader2 className="w-4 h-4 animate-spin text-white/20" />
    </div>
  );

  return (
    <div className="p-3 space-y-1.5">
      {players.map((p, i) => {
        const formColor = p.form >= 7 ? "#10b981" : p.form >= 5 ? "#f59e0b" : "#ef4444";
        return (
          <HudCard key={i} glow={i < 3 ? formColor : undefined} className="px-3 py-2 flex items-center gap-3" animate={false}>
            <div className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-mono font-bold" style={{
              background: `${formColor}15`,
              color: formColor,
              border: `1px solid ${formColor}25`,
            }}>
              {i + 1}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-semibold text-white/70 truncate">{p.name}</div>
              <div className="text-[7px] font-mono text-white/20">{p.team} · {p.position}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[12px] font-mono font-bold tabular-nums" style={{ color: formColor }}>{p.form.toFixed(1)}</div>
              <div className="text-[7px] font-mono text-white/20">{p.ownership_pct.toFixed(1)}% own</div>
            </div>
          </HudCard>
        );
      })}
    </div>
  );
}

function MarketTradeView({ market, priceHistory, modeColor }: {
  market: any;
  priceHistory: Array<{ t: number; p: number }>;
  modeColor: string;
}) {
  const { isReady, placeOrder, loading: tradingLoading, error: tradingError, setupStep } = usePolymarketTrading();
  const { toast } = useToast();
  const [amount, setAmount] = useState(10);
  const [executing, setExecuting] = useState(false);

  const yesPrice = market?.yes_price || 0;
  const noPrice = market?.no_price || 0;
  const yesPct = yesPrice > 1 ? yesPrice : Math.round(yesPrice * 100);
  const noPct = noPrice > 1 ? noPrice : Math.round(noPrice * 100);
  const volume = parseFloat(market?.volume) || 0;
  const volStr = volume >= 1e6 ? `$${(volume / 1e6).toFixed(1)}M` : volume >= 1e3 ? `$${(volume / 1e3).toFixed(0)}K` : `$${Math.round(volume)}`;
  const rawChange = market?.change_pct;
  const changeVal = typeof rawChange === "number" ? rawChange : parseFloat(String(rawChange || "0").replace('%', '')) || 0;

  const yesTokenId = market?.clobTokenIds?.[0];
  const noTokenId = market?.clobTokenIds?.[1];
  const negRisk = market?.negRisk ?? false;
  const canTrade = isReady && !!yesTokenId && yesPct > 0 && noPct > 0;

  const handleTrade = async (side: "yes" | "no") => {
    const tokenId = side === "yes" ? yesTokenId : noTokenId;
    const price = side === "yes" ? (yesPct / 100) : (noPct / 100);
    if (!tokenId || amount <= 0 || price <= 0 || price > 1) {
      toast({ title: "Invalid Trade", description: "Missing token data or invalid price", variant: "destructive" });
      return;
    }
    setExecuting(true);
    try {
      const size = Math.max(1, Math.floor(amount / price));
      await placeOrder({ tokenId, side: "BUY", price: Math.round(price * 100) / 100, size, orderType: "FOK", negRisk });
      toast({ title: "Order Placed", description: `Bought ${side.toUpperCase()} for $${amount}` });
    } catch (err: any) {
      toast({ title: "Trade Failed", description: err.message || "Could not execute", variant: "destructive" });
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="p-3 space-y-3">
      <HudCard glow={modeColor} className="p-3">
        <div className="text-[11px] font-semibold text-white/80 leading-tight mb-3">{market.event_title || market.name}</div>
        <div className="flex items-stretch gap-3 mb-3">
          <div className="flex-1 rounded-lg p-2.5 text-center" style={{ background: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.12)" }}>
            <div className="text-[7px] font-mono text-emerald-400/50 uppercase tracking-wider mb-0.5">Yes</div>
            <div className="text-2xl font-mono font-black tabular-nums text-emerald-400">{yesPct}<span className="text-xs text-emerald-400/50">¢</span></div>
          </div>
          <div className="flex-1 rounded-lg p-2.5 text-center" style={{ background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.12)" }}>
            <div className="text-[7px] font-mono text-red-400/50 uppercase tracking-wider mb-0.5">No</div>
            <div className="text-2xl font-mono font-black tabular-nums text-red-400">{noPct}<span className="text-xs text-red-400/50">¢</span></div>
          </div>
        </div>

        <div className="flex items-center justify-between text-[8px] font-mono text-white/25 mb-2 px-1">
          <span>{volStr} volume</span>
          <span className={cn(changeVal > 0 ? "text-emerald-400/60" : changeVal < 0 ? "text-red-400/60" : "text-white/25")}>
            {changeVal > 0 ? "+" : ""}{changeVal.toFixed(1)}% 24h
          </span>
        </div>

        <div className="rounded-lg overflow-hidden bg-white/[0.01] border border-white/[0.04] p-1">
          <MarketMiniChart priceHistory={priceHistory} color={yesPct >= 50 ? "#10b981" : "#ef4444"} />
        </div>
      </HudCard>

      {canTrade ? (
        <HudCard glow={modeColor} className="p-3">
          <div className="flex items-center gap-1.5 mb-2.5">
            <DollarSign className="w-3 h-3 text-white/20" />
            <span className="text-[8px] font-mono text-white/30 uppercase tracking-wider">Trade Amount</span>
          </div>
          <div className="flex items-center gap-1 mb-3">
            {[10, 25, 50, 100].map(a => (
              <button key={a} data-testid={`button-ctx-amount-${a}`} onClick={() => setAmount(a)}
                className={cn(
                  "flex-1 py-1.5 rounded text-[9px] font-mono font-bold transition-all",
                  amount === a
                    ? "text-white/80 border"
                    : "text-white/20 bg-white/[0.02] border border-white/[0.04] hover:bg-white/[0.05] hover:text-white/40"
                )}
                style={amount === a ? { background: `${modeColor}12`, borderColor: `${modeColor}30`, color: modeColor } : undefined}
              >
                ${a}
              </button>
            ))}
            <input
              data-testid="input-context-trade-amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-14 py-1.5 bg-white/[0.04] border border-white/[0.06] rounded px-2 text-[9px] font-mono text-white/60 outline-none text-center"
            />
          </div>
          <div className="flex gap-2">
            <button data-testid="button-ctx-buy-yes" onClick={() => handleTrade("yes")} disabled={executing || tradingLoading}
              className="flex-1 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all disabled:opacity-30 hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: "linear-gradient(135deg, rgba(16,185,129,0.15), rgba(16,185,129,0.08))", border: "1px solid rgba(16,185,129,0.2)", color: "#10b981" }}
            >
              {executing ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : <>Buy Yes {yesPct}¢</>}
            </button>
            <button data-testid="button-ctx-buy-no" onClick={() => handleTrade("no")} disabled={executing || tradingLoading}
              className="flex-1 py-2.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all disabled:opacity-30 hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: "linear-gradient(135deg, rgba(239,68,68,0.15), rgba(239,68,68,0.08))", border: "1px solid rgba(239,68,68,0.2)", color: "#ef4444" }}
            >
              {executing ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : <>Buy No {noPct}¢</>}
            </button>
          </div>
          {tradingError && <div className="text-[8px] text-red-400/60 font-mono mt-2">{tradingError}</div>}
        </HudCard>
      ) : (
        <HudCard className="p-3">
          <a href="/markets" className="flex items-center justify-center gap-2 py-2.5 rounded-lg text-[10px] font-semibold text-white/30 hover:text-white/50 transition-all" data-testid="link-setup-trading">
            <Zap className="w-3.5 h-3.5" />
            {setupStep === "ready" ? "No token data available" : "Set up trading wallet to trade"}
          </a>
        </HudCard>
      )}
    </div>
  );
}

function AIContextPanel({ mode, messages, isStreaming }: { mode: string; messages: Array<{ role: string; content: string }>; isStreaming: boolean }) {
  const modeColor = mode === "signal" ? "#06b6d4" : mode === "moneyball" ? "#f59e0b" : mode === "coach" ? "#10b981" : "#6366f1";
  const modeName = mode === "signal" ? "Signal" : mode === "moneyball" ? "Quant" : mode === "coach" ? "Coach" : "Scout";

  const [agentData, setAgentData] = useState<ContextPanelAgentData | null>(null);
  const [agentLoading, setAgentLoading] = useState(false);
  const [market, setMarket] = useState<any>(null);
  const [priceHistory, setPriceHistory] = useState<Array<{ t: number; p: number }>>([]);
  const [marketLoading, setMarketLoading] = useState(false);
  const lastMsgCountRef = useRef(0);
  const [activeTab, setActiveTab] = useState<HudTab>("intel");

  useEffect(() => {
    const assistantMsgs = messages.filter(m => m.role === "assistant");
    if (assistantMsgs.length === 0 || isStreaming) return;
    if (assistantMsgs.length === lastMsgCountRef.current) return;
    lastMsgCountRef.current = assistantMsgs.length;

    setAgentLoading(true);
    fetch("/api/scout/context-panel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: messages.slice(-8), mode }),
    })
      .then(r => r.json())
      .then(data => setAgentData(data))
      .catch(() => setAgentData(null))
      .finally(() => setAgentLoading(false));
  }, [messages, isStreaming, mode]);

  useEffect(() => {
    const marketId = agentData?.market_id;
    if (!marketId) { setMarket(null); setPriceHistory([]); return; }
    setMarketLoading(true);
    Promise.all([
      fetch(`/api/markets/${marketId}`).then(r => r.ok ? r.json() : null),
      fetch(`/api/markets/${marketId}/price-history?interval=ALL`).then(r => r.ok ? r.json() : []),
    ]).then(([mData, phData]) => {
      setMarket(mData);
      setPriceHistory(Array.isArray(phData) ? phData : []);
    }).catch(() => { setMarket(null); setPriceHistory([]); })
    .finally(() => setMarketLoading(false));
  }, [agentData?.market_id]);

  useEffect(() => {
    if (market && !marketLoading) setActiveTab("market");
  }, [market, marketLoading]);

  const tabs: Array<{ id: HudTab; icon: React.ReactNode; label: string }> = [
    { id: "intel", icon: <Activity className="w-3.5 h-3.5" />, label: "Intel" },
    { id: "market", icon: <BarChart3 className="w-3.5 h-3.5" />, label: "Trade" },
    { id: "flows", icon: <Users className="w-3.5 h-3.5" />, label: "Flows" },
    { id: "table", icon: <Trophy className="w-3.5 h-3.5" />, label: "Tables" },
  ];

  return (
    <div data-testid="context-panel" className="flex flex-col h-full relative">
      <style>{`
        @keyframes scanline { 0%,100%{transform:translateX(-100%)} 50%{transform:translateX(100%)} }
        @keyframes hudPulse { 0%,100%{opacity:0.4} 50%{opacity:1} }
      `}</style>

      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/[0.04] relative overflow-hidden">
        <div className="absolute inset-0" style={{ background: `linear-gradient(135deg, ${modeColor}04, transparent 60%)` }} />
        <div className="relative flex items-center gap-2 flex-1">
          <div className="w-5 h-5 rounded flex items-center justify-center" style={{ background: `${modeColor}15`, border: `1px solid ${modeColor}20` }}>
            <Layers className="w-3 h-3" style={{ color: modeColor }} />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-[0.15em]" style={{ color: modeColor }}>{modeName} HUD</div>
          </div>
        </div>
        <div className="relative flex items-center gap-1.5">
          {agentLoading && <Loader2 className="w-3 h-3 animate-spin" style={{ color: `${modeColor}60` }} />}
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: modeColor, animation: "hudPulse 2s ease-in-out infinite" }} />
          <span className="text-[7px] font-mono uppercase tracking-wider" style={{ color: `${modeColor}60` }}>Live</span>
        </div>
      </div>

      <HudScanline color={modeColor} />

      <div className="flex border-b border-white/[0.04]">
        {tabs.map(tab => (
          <button
            key={tab.id}
            data-testid={`button-hud-tab-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-2 text-[9px] font-mono uppercase tracking-wider transition-all relative",
              activeTab === tab.id ? "text-white/80" : "text-white/20 hover:text-white/40"
            )}
          >
            <span style={activeTab === tab.id ? { color: modeColor } : undefined}>{tab.icon}</span>
            <span>{tab.label}</span>
            {activeTab === tab.id && (
              <div className="absolute bottom-0 left-1/4 right-1/4 h-px" style={{ background: `linear-gradient(90deg, transparent, ${modeColor}, transparent)` }} />
            )}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {activeTab === "intel" && (
          <div className="p-3 space-y-3 animate-in fade-in duration-300">
            {agentData?.summary && (
              <div className="px-1 pb-1">
                <div className="text-[10px] leading-[1.5] text-white/45 italic border-l-2 pl-2.5" style={{ borderColor: `${modeColor}40` }}>
                  {agentData.summary}
                </div>
              </div>
            )}

            {agentData?.intel && agentData.intel.length > 0 && agentData.intel.map((card, i) => {
              const typeConfig: Record<string, { icon: React.ReactNode; color: string; label: string }> = {
                finding: { icon: <Radar className="w-3 h-3" />, color: "#6366f1", label: "FINDING" },
                alert: { icon: <AlertTriangle className="w-3 h-3" />, color: card.severity === "high" ? "#ef4444" : "#f59e0b", label: card.severity === "high" ? "ALERT" : "WARNING" },
                recommendation: { icon: <ArrowUpRight className="w-3 h-3" />, color: "#10b981", label: "ACTION" },
                edge: { icon: <Zap className="w-3 h-3" />, color: "#f59e0b", label: "EDGE" },
                comparison: { icon: <BarChart3 className="w-3 h-3" />, color: "#a855f7", label: "COMPARE" },
              };
              const config = typeConfig[card.type] || typeConfig.finding;

              return (
                <HudCard key={i} glow={config.color} className="p-0 overflow-hidden">
                  <div className="flex items-center gap-1.5 px-3 py-1.5" style={{ background: `${config.color}08`, borderBottom: `1px solid ${config.color}12` }}>
                    <span style={{ color: config.color }}>{config.icon}</span>
                    <span className="text-[7px] font-mono font-bold uppercase tracking-[0.15em]" style={{ color: `${config.color}90` }}>{config.label}</span>
                    {card.severity === "high" && (
                      <span className="ml-auto w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: config.color }} />
                    )}
                  </div>
                  <div className="px-3 py-2.5">
                    <div className="text-[11px] font-bold text-white/80 leading-tight mb-1.5">{card.title}</div>
                    <div className="text-[9px] leading-[1.6] text-white/40">{card.body}</div>
                    {card.metrics && card.metrics.length > 0 && (
                      <div className="flex gap-2 mt-2.5 pt-2 border-t border-white/[0.04]">
                        {card.metrics.map((m, j) => {
                          const mColor = m.trend === "up" ? "#10b981" : m.trend === "down" ? "#ef4444" : config.color;
                          return (
                            <div key={j} className="flex-1">
                              <div className="text-[7px] text-white/20 uppercase tracking-wider truncate">{m.label}</div>
                              <div className="text-[12px] font-black font-mono tabular-nums mt-0.5" style={{ color: mColor }}>{m.value}</div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </HudCard>
              );
            })}

            {agentData?.data_points && agentData.data_points.length > 0 && (!agentData?.intel || agentData.intel.length === 0) && (
              <div className="grid grid-cols-3 gap-2">
                {agentData.data_points.map((dp, i) => {
                  const trendColor = dp.trend === "up" ? "#10b981" : dp.trend === "down" ? "#ef4444" : modeColor;
                  return (
                    <HudCard key={i} glow={trendColor} className="p-2.5" animate={false}>
                      <div className="text-[7px] text-white/20 uppercase tracking-wider truncate mb-1">{dp.label}</div>
                      <div className="text-[13px] font-black font-mono tabular-nums" style={{ color: dp.trend === "up" ? "#10b981" : dp.trend === "down" ? "#ef4444" : "rgba(255,255,255,0.7)" }}>
                        {dp.value}
                      </div>
                    </HudCard>
                  );
                })}
              </div>
            )}

            {!agentData && !agentLoading && (
              <div className="flex items-center justify-center py-12">
                <div className="text-center space-y-2">
                  <Radar className="w-6 h-6 mx-auto" style={{ color: `${modeColor}15` }} />
                  <div className="text-[9px] font-mono text-white/20">Start a conversation to generate intel</div>
                </div>
              </div>
            )}

            {agentLoading && (
              <div className="flex items-center justify-center py-16">
                <div className="text-center space-y-3">
                  <div className="relative w-10 h-10 mx-auto">
                    <div className="absolute inset-0 rounded-full border-2 border-transparent animate-spin" style={{ borderTopColor: modeColor, borderRightColor: `${modeColor}40` }} />
                    <div className="absolute inset-2 rounded-full border border-transparent animate-spin" style={{ borderBottomColor: `${modeColor}60`, animationDirection: "reverse", animationDuration: "1.5s" }} />
                  </div>
                  <div className="text-[9px] font-mono uppercase tracking-wider" style={{ color: `${modeColor}40` }}>Generating intel briefing</div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "market" && (
          <div className="animate-in fade-in duration-300">
            {market && !marketLoading ? (
              <MarketTradeView market={market} priceHistory={priceHistory} modeColor={modeColor} />
            ) : marketLoading ? (
              <div className="flex items-center justify-center py-16">
                <Loader2 className="w-4 h-4 animate-spin" style={{ color: `${modeColor}60` }} />
              </div>
            ) : (
              <div className="flex items-center justify-center py-16">
                <div className="text-center space-y-2">
                  <BarChart3 className="w-6 h-6 text-white/10 mx-auto" />
                  <div className="text-[9px] font-mono text-white/20">No market detected yet</div>
                  <div className="text-[8px] text-white/10">Markets appear as they come up in conversation</div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "flows" && (
          <div className="animate-in fade-in duration-300">
            <OwnershipFlowsView />
          </div>
        )}

        {activeTab === "table" && (
          <div className="p-3 space-y-3 animate-in fade-in duration-300">
            <HudCard glow="#6366f1" className="p-3">
              <div className="flex items-center gap-1.5 mb-2">
                <Trophy className="w-3 h-3 text-indigo-400/60" />
                <span className="text-[8px] font-mono text-white/25 uppercase tracking-wider">Premier League</span>
              </div>
              <ContextStandingsTable league="epl_standings" />
            </HudCard>

            {agentData?.tables && agentData.tables.filter(t => t.type !== "epl_standings").map((t, i) => (
              <HudCard key={i} glow="#6366f1" className="p-3">
                <div className="flex items-center gap-1.5 mb-2">
                  <Trophy className="w-3 h-3 text-indigo-400/60" />
                  <span className="text-[8px] font-mono text-white/25 uppercase tracking-wider">{t.title}</span>
                </div>
                {(t.type === "serie_a_standings" || t.type === "la_liga_standings") && <ContextStandingsTable league={t.type} />}
                {t.type === "player_form" && <ContextPlayerForm />}
              </HudCard>
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-white/[0.04] px-3 py-1.5 flex items-center justify-between">
        <div className="text-[7px] font-mono text-white/10 uppercase tracking-wider">Signal Intelligence System v2.1</div>
        <div className="flex items-center gap-1">
          <span className="w-1 h-1 rounded-full bg-emerald-400/40" />
          <span className="text-[7px] font-mono text-white/15">4 feeds active</span>
        </div>
      </div>
    </div>
  );
}

function MarketMiniChart({ priceHistory, color }: { priceHistory: Array<{ t: number; p: number }>; color: string }) {
  if (!priceHistory || priceHistory.length < 2) return null;
  const prices = priceHistory.map(p => p.p * 100);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const w = 280;
  const h = 120;
  const padding = 4;
  const points = prices.map((p, i) => {
    const x = padding + (i / (prices.length - 1)) * (w - padding * 2);
    const y = h - padding - ((p - min) / range) * (h - padding * 2);
    return `${x},${y}`;
  }).join(" ");
  const fillPoints = `${padding},${h - padding} ${points} ${w - padding},${h - padding}`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height: h }}>
      <defs>
        <linearGradient id="mcg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.15" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={fillPoints} fill="url(#mcg)" />
      <polyline points={points} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
      <line x1={padding} y1={h - padding} x2={w - padding} y2={h - padding} stroke="rgba(255,255,255,0.05)" strokeWidth="0.5" />
    </svg>
  );
}


export default function Scout() {
  const { toast } = useToast();
  const {
    profile,
    profileLoading,
    teamId: linkedTeamId,
    linkTeam,
    isLinkingTeam,
    linkTeamError,
    promptStatus,
    canPrompt,
    incrementPrompt,
  } = useUserProfile();
  const [input, setInput] = useState("");
  const [streamingContent, setStreamingContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [localMessages, setLocalMessages] = useState<Array<{ role: string; content: string; images?: string[] }>>([]);
  const [pendingImages, setPendingImages] = useState<Array<{ data: string; mediaType: string; preview: string }>>([]);
  const [mode, setMode] = useState<"signal" | "scout" | "moneyball" | "coach">("signal");
  const [selectedAgent, setSelectedAgent] = useState<AgentConfig | null>(null);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback((file: File) => {
    if (!file.type.startsWith("image/")) return;
    if (file.size > 10 * 1024 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(",")[1];
      const mediaType = file.type;
      setPendingImages(prev => [...prev, { data: base64, mediaType, preview: result }]);
    };
    reader.readAsDataURL(file);
  }, []);

  const handlePaste = useCallback((e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith("image/")) {
        e.preventDefault();
        const file = item.getAsFile();
        if (file) processFile(file);
      }
    }
  }, [processFile]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [localMessages, streamingContent]);

  const sendMessage = useCallback(async (content: string) => {
    const hasImages = pendingImages.length > 0;
    if ((!content.trim() && !hasImages) || isStreaming) return;

    const imagePreviews = pendingImages.map(img => img.preview);
    const imagePayload = pendingImages.map(img => ({ data: img.data, mediaType: img.mediaType }));
    const newUserMsg = { role: "user" as const, content, images: imagePreviews.length > 0 ? imagePreviews : undefined };
    const updatedMessages = [...localMessages, newUserMsg];
    setLocalMessages(updatedMessages);
    setInput("");
    setPendingImages([]);
    setIsStreaming(true);
    setStreamingContent("");

    const historyForServer = updatedMessages
      .filter(m => !m.images)
      .map(m => ({ role: m.role, content: m.content }));

    try {
      const teamIdToUse = linkedTeamId || localStorage.getItem("bespoke-fpl-team-id");
      const response = await fetch("/api/scout/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          teamId: teamIdToUse || undefined,
          images: imagePayload.length > 0 ? imagePayload : undefined,
          history: historyForServer,
          privyId: profile?.privyId || undefined,
          mode,
        }),
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder();
      let fullText = "";
      let buffer = "";
      let receivedDone = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          if (fullText && !receivedDone) {
            const cleanedFallback = stripThinkingMarkers(fullText);
            setLocalMessages(prev => [...prev, { role: "assistant", content: cleanedFallback }]);
            setStreamingContent("");
            setIsStreaming(false);
          }
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const json = JSON.parse(line.slice(6));
            if (json.type === "chunk") {
              fullText += json.text;
              setStreamingContent(fullText);
            } else if (json.type === "done") {
              receivedDone = true;
              const cleanedFinal = stripThinkingMarkers(json.text);
              setLocalMessages(prev => [...prev, { role: "assistant", content: cleanedFinal }]);
              setStreamingContent("");
              setIsStreaming(false);
            } else if (json.type === "error") {
              receivedDone = true;
              setLocalMessages(prev => [...prev, { role: "assistant", content: `Error: ${json.text}` }]);
              setStreamingContent("");
              setIsStreaming(false);
            }
          } catch {}
        }
      }
    } catch (error: any) {
      setLocalMessages(prev => [...prev, { role: "assistant", content: `Connection error: ${error.message}` }]);
      setIsStreaming(false);
      setStreamingContent("");
    }
  }, [isStreaming, localMessages, pendingImages, canPrompt, incrementPrompt, linkedTeamId, toast, mode]);


  const effectiveTeamId = linkedTeamId || localStorage.getItem("bespoke-fpl-team-id");
  const [quickPrompts, setQuickPrompts] = useState<string[]>([]);
  const [promptsKey, setPromptsKey] = useState(0);

  const MONEYBALL_PROMPTS = [
    "Scan all PL markets for statistical edges — where is price diverging from form?",
    "Run a Monte Carlo simulation of the remaining PL season — who's mispriced for top 4?",
    "Calculate the expected value and Kelly sizing for Arsenal to win the league at current prices",
    "Which PL team has the strongest price-form correlation breakdown right now?",
  ];

  const COACH_PROMPTS = [
    "Which teams have real momentum right now and which are about to hit a wall?",
    "Audit my squad like a manager — where's the balance off and who's at rotation risk?",
    "Who are the form players that the eye test says will keep delivering?",
    "Break down the next 5 fixtures tactically — where are the matchup advantages?",
  ];

  const SIGNAL_PROMPTS = [
    "Give me a full briefing on the best captain picks for this GW",
    "Which prediction markets are mispriced right now? Full analysis.",
    "Best transfers to make this week — data, form, and market edge",
    "Arsenal vs Man City — tactical, statistical, and market breakdown",
  ];

  useEffect(() => {
    if (mode === "signal") {
      setQuickPrompts(SIGNAL_PROMPTS);
      return;
    } else if (mode === "coach") {
      setQuickPrompts(COACH_PROMPTS);
      return;
    } else if (mode === "moneyball") {
      setQuickPrompts(MONEYBALL_PROMPTS);
      return;
    }
    const url = effectiveTeamId ? `/api/fpl/scout-prompts?teamId=${effectiveTeamId}` : `/api/fpl/scout-prompts`;
    fetch(url)
      .then(r => r.json())
      .then(data => setQuickPrompts(data.prompts || []))
      .catch(() => setQuickPrompts([
        "Which prediction markets have edge right now?",
        "Best differentials under 10% ownership to target?",
        "Compare the top premium midfielders for the next 3 GWs",
        "Build me a wildcard team for the next 5 GWs",
      ]));
  }, [promptsKey, effectiveTeamId, mode]);

  if (!profileLoading && profile && !linkedTeamId) {
    return (
      <TerminalLayout>
        <TeamIdModal
          onLink={async (teamId) => {
            await linkTeam(teamId);
          }}
          isLinking={isLinkingTeam}
          error={linkTeamError}
        />
        <div className="flex-1" />
      </TerminalLayout>
    );
  }

  if (!selectedAgent) {
    return (
      <TerminalLayout>
        <AgentSelector onSelectAgent={(agent) => setSelectedAgent(agent)} />
      </TerminalLayout>
    );
  }

  return (
    <TerminalLayout>
      <div className="flex h-full overflow-hidden bg-background">
        <div className="flex-1 flex flex-col min-w-0">
          <div className="h-10 border-b border-white/[0.04] flex items-center px-3 sm:px-4 justify-between">
            <div className="flex items-center gap-2">
              <button
                data-testid="btn-back-to-agents"
                onClick={() => setSelectedAgent(null)}
                className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white/[0.06] transition-colors text-white/30 hover:text-white/60"
                title="Back to agents"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <div className="w-px h-4 bg-white/[0.06] hidden sm:block" />
              <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-md" style={{ background: `${selectedAgent.accentColor}10`, border: `1px solid ${selectedAgent.accentColor}20` }}>
                <div className="w-3.5 h-3.5" style={{ color: selectedAgent.accentColor }}>
                  {selectedAgent.icon}
                </div>
                <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: `${selectedAgent.accentColor}cc` }}>
                  {selectedAgent.name}
                </span>
              </div>
              <div className="w-px h-4 bg-white/[0.06]" />
              {mode === "signal" ? (
                <Zap className="w-4 h-4 text-cyan-400" />
              ) : mode === "scout" ? (
                <Radar className="w-4 h-4 text-foreground" />
              ) : mode === "coach" ? (
                <Megaphone className="w-4 h-4 text-emerald-400" />
              ) : (
                <FlaskConical className="w-4 h-4 text-amber-400" />
              )}
              <span className="font-bold text-sm text-foreground hidden lg:inline">
                {mode === "signal" ? "Signal" : mode === "scout" ? "Intelligence" : mode === "coach" ? "Coach" : "Moneyball"}
              </span>
              <div
                data-testid="toggle-mode"
                className="flex items-center h-6 rounded-full p-0.5 cursor-pointer transition-all duration-300 border"
                style={{
                  background: mode === "signal"
                    ? "linear-gradient(135deg, rgba(6,182,212,0.25), rgba(99,102,241,0.2))"
                    : mode === "moneyball"
                    ? "linear-gradient(135deg, rgba(245,158,11,0.2), rgba(217,119,6,0.15))"
                    : mode === "coach"
                    ? "linear-gradient(135deg, rgba(16,185,129,0.2), rgba(5,150,105,0.15))"
                    : "rgba(255,255,255,0.04)",
                  borderColor: mode === "signal" ? "rgba(6,182,212,0.4)" : mode === "moneyball" ? "rgba(245,158,11,0.3)" : mode === "coach" ? "rgba(16,185,129,0.3)" : "rgba(255,255,255,0.06)",
                }}
              >
                <div
                  className={cn(
                    "px-2 py-0.5 text-[9px] font-bold rounded-full transition-all duration-200 cursor-pointer",
                    mode === "signal" ? "text-black" : "text-muted-foreground hover:text-foreground/60"
                  )}
                  style={mode === "signal" ? { background: "linear-gradient(135deg, #06b6d4, #6366f1)", boxShadow: "0 0 8px rgba(6,182,212,0.4)" } : {}}
                  onClick={() => {
                    if (mode !== "signal") { setMode("signal"); setLocalMessages([]); setStreamingContent(""); setPromptsKey(k => k + 1); }
                  }}
                >
                  SIGNAL
                </div>
                <div className="w-px h-3 bg-white/[0.08]" />
                <div
                  className={cn(
                    "px-2 py-0.5 text-[9px] font-bold rounded-full transition-all duration-200 cursor-pointer",
                    mode === "scout" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground/60"
                  )}
                  onClick={() => {
                    if (mode !== "scout") { setMode("scout"); setLocalMessages([]); setStreamingContent(""); setPromptsKey(k => k + 1); }
                  }}
                >
                  SCOUT
                </div>
                <div
                  className={cn(
                    "px-2 py-0.5 text-[9px] font-bold rounded-full transition-all duration-200 cursor-pointer",
                    mode === "coach" ? "bg-emerald-500 text-black" : "text-muted-foreground hover:text-foreground/60"
                  )}
                  onClick={() => {
                    if (mode !== "coach") { setMode("coach"); setLocalMessages([]); setStreamingContent(""); setPromptsKey(k => k + 1); }
                  }}
                >
                  COACH
                </div>
                <div
                  className={cn(
                    "px-2 py-0.5 text-[9px] font-bold rounded-full transition-all duration-200 cursor-pointer",
                    mode === "moneyball" ? "bg-amber-500 text-black" : "text-muted-foreground hover:text-foreground/60"
                  )}
                  onClick={() => {
                    if (mode !== "moneyball") { setMode("moneyball"); setLocalMessages([]); setStreamingContent(""); setPromptsKey(k => k + 1); }
                  }}
                >
                  QUANT
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                data-testid="btn-toggle-context-panels"
                onClick={() => setRightPanelOpen(!rightPanelOpen)}
                className="hidden lg:flex w-6 h-6 items-center justify-center rounded-lg hover:bg-white/[0.06] transition-colors text-white/30 hover:text-white/60"
                title={rightPanelOpen ? "Hide context panels" : "Show context panels"}
              >
                {rightPanelOpen ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
              </button>
              {localMessages.length > 0 && (
                <Button
                  data-testid="button-new-chat"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-[9px] text-muted-foreground hover:text-foreground rounded-lg"
                  onClick={() => { setLocalMessages([]); setStreamingContent(""); setPromptsKey(k => k + 1); }}
                >
                  <Plus className="w-3 h-3 mr-1" /> NEW
                </Button>
              )}
              <div className="flex items-center gap-1 text-[9px] text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                LIVE DATA
              </div>
            </div>
          </div>

          <div className="flex-1 flex overflow-hidden">

          <div className="flex-1 flex flex-col min-w-0">
          <div
            className="flex-1 overflow-y-auto p-3 sm:p-4"
            style={{ background: mode === "signal"
              ? "radial-gradient(ellipse 80% 60% at 50% 30%, rgba(6,182,212,0.14) 0%, transparent 60%), radial-gradient(ellipse 60% 50% at 20% 80%, rgba(99,102,241,0.08) 0%, transparent 60%), radial-gradient(ellipse 50% 40% at 80% 50%, rgba(6,182,212,0.06) 0%, transparent 60%)"
              : mode === "moneyball"
              ? "radial-gradient(ellipse 80% 60% at 50% 30%, rgba(245,158,11,0.10) 0%, transparent 60%), radial-gradient(ellipse 60% 50% at 20% 80%, rgba(217,119,6,0.06) 0%, transparent 60%), radial-gradient(ellipse 50% 40% at 80% 50%, rgba(234,179,8,0.05) 0%, transparent 60%)"
              : mode === "coach"
              ? "radial-gradient(ellipse 80% 60% at 50% 30%, rgba(16,185,129,0.10) 0%, transparent 60%), radial-gradient(ellipse 60% 50% at 20% 80%, rgba(5,150,105,0.06) 0%, transparent 60%), radial-gradient(ellipse 50% 40% at 80% 50%, rgba(52,211,153,0.05) 0%, transparent 60%)"
              : "radial-gradient(ellipse 80% 60% at 50% 30%, rgba(99,102,241,0.12) 0%, transparent 60%), radial-gradient(ellipse 60% 50% at 20% 80%, rgba(59,130,246,0.08) 0%, transparent 60%), radial-gradient(ellipse 50% 40% at 80% 50%, rgba(6,182,212,0.06) 0%, transparent 60%)"
            }}
          >
            {localMessages.length === 0 && !isStreaming && (
              <div className="flex flex-col items-center justify-center h-full px-4">
                <div className="max-w-3xl w-full">
                  <div className="text-center mb-8 sm:mb-14">
                    <h1 className="font-bold text-white text-2xl sm:text-4xl md:text-[3.5rem]" style={{ fontFamily: "system-ui, -apple-system, sans-serif", letterSpacing: "-0.03em", lineHeight: "1.1" }}>
                      {mode === "signal" ? (
                        <>Full spectrum<br />intelligence</>
                      ) : mode === "moneyball" ? (
                        <>Where's the<br />edge?</>
                      ) : mode === "coach" ? (
                        <>Read the<br />game</>
                      ) : (
                        <>What do you want<br />to know?</>
                      )}
                    </h1>
                    {mode === "signal" ? (
                      <p className="text-cyan-400/50" style={{ fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "0.875rem", marginTop: "1.5rem" }}>
                        Three agents analyze in parallel, then synthesize into one unified intelligence brief
                      </p>
                    ) : mode === "moneyball" ? (
                      <p className="text-amber-400/50" style={{ fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "0.875rem", marginTop: "1.5rem" }}>
                        Quantitative analysis mode — EV calculations, Kelly sizing, Monte Carlo projections
                      </p>
                    ) : mode === "coach" ? (
                      <p className="text-emerald-400/50" style={{ fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "0.875rem", marginTop: "1.5rem" }}>
                        Managerial mode — momentum, tactical matchups, form trajectories, squad dynamics
                      </p>
                    ) : !effectiveTeamId ? (
                      <p className="text-white/30" style={{ fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "0.875rem", marginTop: "1.5rem" }}>
                        Login on Terminal for personalised analysis
                      </p>
                    ) : null}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {quickPrompts.map((prompt, i) => {
                      const scoutGradients = [
                        "linear-gradient(145deg, #1e2040 0%, #1a2850 40%, #162545 100%)",
                        "linear-gradient(145deg, #1a1e3e 0%, #1a3060 40%, #152848 100%)",
                        "linear-gradient(145deg, #221e3a 0%, #2a1c50 40%, #1e1840 100%)",
                        "linear-gradient(145deg, #1a2535 0%, #16354a 40%, #1a3040 100%)",
                      ];
                      const moneyballGradients = [
                        "linear-gradient(145deg, #2a2210 0%, #332a12 40%, #2d2510 100%)",
                        "linear-gradient(145deg, #28200e 0%, #352c14 40%, #2f2610 100%)",
                        "linear-gradient(145deg, #2c2410 0%, #382e16 40%, #302812 100%)",
                        "linear-gradient(145deg, #261e0c 0%, #302814 40%, #2a220e 100%)",
                      ];
                      const coachGradients = [
                        "linear-gradient(145deg, #0f2a1e 0%, #133326 40%, #102d20 100%)",
                        "linear-gradient(145deg, #0e2820 0%, #143528 40%, #112f22 100%)",
                        "linear-gradient(145deg, #102c1e 0%, #16382a 40%, #123224 100%)",
                        "linear-gradient(145deg, #0d261c 0%, #123026 40%, #0f2a1e 100%)",
                      ];
                      const signalGradients = [
                        "linear-gradient(145deg, #0f1a2a 0%, #12202e 40%, #0d1826 100%)",
                        "linear-gradient(145deg, #0e192c 0%, #142230 40%, #101c28 100%)",
                        "linear-gradient(145deg, #101c2a 0%, #162432 40%, #121e2a 100%)",
                        "linear-gradient(145deg, #0d1828 0%, #121f2c 40%, #0f1a26 100%)",
                      ];
                      const gradients = mode === "signal" ? signalGradients : mode === "moneyball" ? moneyballGradients : mode === "coach" ? coachGradients : scoutGradients;
                      const scoutGlows = [
                        "radial-gradient(ellipse at 30% 20%, rgba(99,102,241,0.15) 0%, transparent 60%)",
                        "radial-gradient(ellipse at 70% 30%, rgba(59,130,246,0.15) 0%, transparent 60%)",
                        "radial-gradient(ellipse at 40% 80%, rgba(59,130,246,0.15) 0%, transparent 60%)",
                        "radial-gradient(ellipse at 60% 20%, rgba(6,182,212,0.12) 0%, transparent 60%)",
                      ];
                      const moneyballGlows = [
                        "radial-gradient(ellipse at 30% 20%, rgba(245,158,11,0.12) 0%, transparent 60%)",
                        "radial-gradient(ellipse at 70% 30%, rgba(217,119,6,0.12) 0%, transparent 60%)",
                        "radial-gradient(ellipse at 40% 80%, rgba(234,179,8,0.10) 0%, transparent 60%)",
                        "radial-gradient(ellipse at 60% 20%, rgba(251,191,36,0.10) 0%, transparent 60%)",
                      ];
                      const coachGlows = [
                        "radial-gradient(ellipse at 30% 20%, rgba(16,185,129,0.12) 0%, transparent 60%)",
                        "radial-gradient(ellipse at 70% 30%, rgba(5,150,105,0.12) 0%, transparent 60%)",
                        "radial-gradient(ellipse at 40% 80%, rgba(52,211,153,0.10) 0%, transparent 60%)",
                        "radial-gradient(ellipse at 60% 20%, rgba(110,231,183,0.10) 0%, transparent 60%)",
                      ];
                      const signalGlows = [
                        "radial-gradient(ellipse at 30% 20%, rgba(6,182,212,0.15) 0%, transparent 60%)",
                        "radial-gradient(ellipse at 70% 30%, rgba(99,102,241,0.12) 0%, transparent 60%)",
                        "radial-gradient(ellipse at 40% 80%, rgba(6,182,212,0.12) 0%, transparent 60%)",
                        "radial-gradient(ellipse at 60% 20%, rgba(99,102,241,0.10) 0%, transparent 60%)",
                      ];
                      const glows = mode === "signal" ? signalGlows : mode === "moneyball" ? moneyballGlows : mode === "coach" ? coachGlows : scoutGlows;
                      const accents = mode === "signal"
                        ? ["#06b6d4", "#6366f1", "#0891b2", "#818cf8"]
                        : mode === "moneyball"
                        ? ["#f59e0b", "#d97706", "#eab308", "#fbbf24"]
                        : mode === "coach"
                        ? ["#10b981", "#059669", "#34d399", "#6ee7b7"]
                        : ["#6366f1", "#3b82f6", "#2563eb", "#06b6d4"];
                      return (
                        <button
                          key={i}
                          data-testid={`quick-prompt-${i}`}
                          className="text-left p-4 sm:p-6 transition-all duration-300 group cursor-pointer hover:-translate-y-1 hover:shadow-xl hover:shadow-black/40 relative overflow-hidden"
                          style={{
                            background: gradients[i % gradients.length],
                            borderRadius: "1.25rem",
                            border: `1px solid ${accents[i % accents.length]}15`,
                          }}
                          onClick={(e) => { e.stopPropagation(); sendMessage(prompt); }}
                        >
                          <div className="absolute inset-0 pointer-events-none" style={{ background: glows[i % glows.length] }} />
                          <div className="relative">
                            <p className="text-[12px] text-white/45 group-hover:text-white/80 transition-colors duration-300 leading-relaxed uppercase tracking-wide font-medium" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                              {prompt}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {localMessages.map((msg, i) => (
              <MessageBubble key={i} msg={msg} />
            ))}

            {isStreaming && streamingContent && (
              <MessageBubble msg={{ role: "assistant", content: streamingContent }} isStreaming />
            )}

            {isStreaming && !streamingContent && (
              <div className="flex gap-3 mb-4">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-white/[0.04] bg-white/[0.04]">
                  <Bot className="w-4 h-4 text-foreground" />
                </div>
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {mode === "signal" ? "Consulting all agents..." : mode === "moneyball" ? "Running quantitative analysis..." : mode === "coach" ? "Reading the game..." : "Analyzing data..."}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 pb-[calc(0.75rem+56px)] md:pb-3 border-t border-white/[0.04]">
            <div className="max-w-3xl mx-auto">
              {pendingImages.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2 p-2 border border-white/[0.04] bg-white/[0.03] rounded-xl">
                  {pendingImages.map((img, i) => (
                    <div key={i} className="relative group">
                      <img src={img.preview} alt="Upload" className="h-16 w-auto border border-white/[0.04] rounded-lg object-contain" />
                      <button
                        data-testid={`button-remove-image-${i}`}
                        className="absolute -top-1 -right-1 w-4 h-4 bg-white/[0.04] border border-white/[0.04] rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:border-red-500 hover:text-white"
                        onClick={() => setPendingImages(prev => prev.filter((_, j) => j !== i))}
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ))}
                  <span className="text-[9px] text-muted-foreground self-end pb-1">{pendingImages.length} screenshot{pendingImages.length > 1 ? "s" : ""}</span>
                </div>
              )}
              <div className="relative">
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/*"
                  multiple
                  onChange={(e) => {
                    const files = e.target.files;
                    if (files) Array.from(files).forEach(processFile);
                    e.target.value = "";
                  }}
                />
                <input
                  ref={inputRef}
                  data-testid="input-chat-message"
                  className="w-full bg-white/[0.04] border border-white/[0.04] py-3 md:py-3 pl-10 pr-10 text-sm md:text-xs text-foreground outline-none focus:border-white/20 transition-colors placeholder:text-white/25 rounded-xl"
                  placeholder={pendingImages.length > 0 ? "Describe what you'd like to discuss about this screenshot..." : mode === "signal" ? "Ask anything — Scout, Coach & Quant will analyze together..." : mode === "moneyball" ? "Ask about EV, Kelly sizing, correlations, Monte Carlo projections..." : mode === "coach" ? "Ask about momentum, form shifts, tactical matchups, squad balance..." : "Ask about players, markets, or paste/upload a screenshot..."}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
                  onPaste={handlePaste}
                  disabled={isStreaming}
                />
                <button
                  data-testid="button-upload-image"
                  className="absolute left-2 top-2 p-1.5 transition-colors text-white/25 hover:text-white/60"
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload FPL screenshot"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                </button>
                <button
                  data-testid="button-send-message"
                  className={cn(
                    "absolute right-2 top-2 p-1.5 transition-colors rounded-lg",
                    (input.trim() || pendingImages.length > 0) && !isStreaming
                      ? "bg-white text-black hover:opacity-80"
                      : "bg-white/10 text-white/20 cursor-not-allowed"
                  )}
                  onClick={() => sendMessage(input)}
                  disabled={(!input.trim() && pendingImages.length === 0) || isStreaming}
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="text-[9px] text-center text-muted-foreground mt-1.5">
              Upload screenshots or paste images to discuss transfers.
            </div>
          </div>
          </div>

          {rightPanelOpen && localMessages.length > 0 && (
            <div className="hidden lg:flex flex-col w-1/2 border-l border-white/[0.04] shrink-0 overflow-hidden" data-testid="context-panels">
              <AIContextPanel mode={mode} messages={localMessages} isStreaming={isStreaming} />
            </div>
          )}
          </div>
        </div>
      </div>

    </TerminalLayout>
  );
}
