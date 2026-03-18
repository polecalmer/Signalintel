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
  PanelRightOpen,
  PanelRightClose,
  Activity,
  BarChart3,
  Users,
  Trophy,
  User,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useUserProfile } from "@/hooks/use-user-profile";
import { usePolymarketTrading } from "@/hooks/use-polymarket-trading";
import { TeamIdModal } from "@/components/TeamIdModal";
import { PromptPaywall } from "@/components/PromptPaywall";
import { AgentSelector, type AgentConfig } from "@/components/intelligence/AgentSelector";

type ParsedBlock =
  | { type: "text"; content: string }
  | { type: "intent"; data: Record<string, string> }
  | { type: "captain_pick"; data: Record<string, string> }
  | { type: "transfer_rec"; data: Record<string, string> }
  | { type: "player_compare"; data: Record<string, string> };

const BLOCK_TYPES = [
  { tag: "INTENT", type: "intent" as const },
  { tag: "CAPTAIN_PICK", type: "captain_pick" as const },
  { tag: "TRANSFER_REC", type: "transfer_rec" as const },
  { tag: "PLAYER_COMPARE", type: "player_compare" as const },
];

const OPEN_BLOCK_REGEX = /---(INTENT|CAPTAIN_PICK|TRANSFER_REC|PLAYER_COMPARE)---/;

function parseIntentBlocks(text: string): ParsedBlock[] {
  const parts: ParsedBlock[] = [];
  const pattern = BLOCK_TYPES.map(b => `---${b.tag}---\\s*([\\s\\S]*?)---END_${b.tag}---`).join("|");
  const regex = new RegExp(pattern, "g");
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: "text", content: text.slice(lastIndex, match.index) });
    }
    let blockType: ParsedBlock["type"] = "text";
    let captured = "";
    for (let i = 0; i < BLOCK_TYPES.length; i++) {
      if (match[i + 1] !== undefined) {
        blockType = BLOCK_TYPES[i].type;
        captured = match[i + 1];
        break;
      }
    }
    const lines = captured.trim().split("\n");
    const data: Record<string, string> = {};
    for (const line of lines) {
      const idx = line.indexOf(":");
      if (idx > 0) {
        data[line.slice(0, idx).trim().toLowerCase()] = line.slice(idx + 1).trim();
      }
    }
    parts.push({ type: blockType, data } as ParsedBlock);
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    let remainder = text.slice(lastIndex);
    const openMatch = remainder.match(OPEN_BLOCK_REGEX);
    if (openMatch) {
      remainder = remainder.slice(0, openMatch.index);
    }
    if (remainder.length > 0) {
      parts.push({ type: "text", content: remainder });
    }
  }

  return parts.length > 0 ? parts : [{ type: "text" as const, content: text }];
}

function SignalCard({ data }: { data: Record<string, string> }) {
  const mono = { fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace" } as const;
  const intentType = (data.type || "").toUpperCase();
  const confidence = (data.confidence || "").toUpperCase();
  const yesPrice = parseFloat(data.yes_price) || 0;
  const noPrice = parseFloat(data.no_price) || 0;
  const mispricingVerdict = (data.mispricing || "").toUpperCase();

  const toPct = (v: number) => v > 0 && v < 1 ? Math.round(v * 100) : Math.round(v);
  const displayYes = yesPrice > 0 ? String(toPct(yesPrice)) : null;
  const displayNo = noPrice > 0 ? String(toPct(noPrice)) : null;
  const entryPrice = data.entry_price ? parseFloat(data.entry_price) : null;
  const marketId = data.market_id || "";
  const eventSlug = marketId ? `https://polymarket.com/event/${marketId}` : null;

  const blue = "#60a5fa";
  const blueDim = "rgba(96,165,250,";

  return (
    <div data-testid="signal-card" className="my-3 overflow-hidden" style={{ ...mono, background: "rgba(96,165,250,0.03)", border: `1px solid ${blueDim}0.1)` }}>
      <div className="px-3 py-2 flex items-center gap-2" style={{ borderBottom: `1px solid ${blueDim}0.06)` }}>
        <span className="text-[9px]" style={{ color: `${blueDim}0.4)` }}>▸</span>
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: blue }}>
          {intentType.replace("_", " ")}
        </span>
        {mispricingVerdict && (
          <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: `${blueDim}0.5)` }}>
            {mispricingVerdict}
          </span>
        )}
        <div className="ml-auto flex items-center gap-2">
          {data.edge && <span className="text-[10px] text-white/40">{data.edge}</span>}
          {confidence && (
            <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: `${blueDim}0.5)` }}>
              {confidence}
            </span>
          )}
        </div>
      </div>

      <div className="px-3 py-2">
        <div className="text-[13px] font-semibold text-white/85 leading-snug">{data.market}</div>
      </div>

      <div className="px-3 pb-2.5 flex items-center gap-3">
        {displayYes && (
          <div className="flex items-baseline gap-1">
            <span className="text-[9px] text-white/25 uppercase">yes</span>
            <span className="text-[14px] font-bold tabular-nums text-white/80">{displayYes}%</span>
          </div>
        )}
        {displayNo && (
          <div className="flex items-baseline gap-1">
            <span className="text-[9px] text-white/25 uppercase">no</span>
            <span className="text-[14px] font-bold tabular-nums text-white/50">{displayNo}%</span>
          </div>
        )}
        {entryPrice && (
          <div className="flex items-baseline gap-1">
            <span className="text-[9px] text-white/25 uppercase">entry</span>
            <span className="text-[12px] font-bold text-white/40 tabular-nums">{toPct(entryPrice)}%</span>
          </div>
        )}
        {eventSlug && (
          <a href={eventSlug} target="_blank" rel="noopener noreferrer"
            className="ml-auto flex items-center gap-1 text-[10px] transition-colors hover:text-white/50" style={{ color: `${blueDim}0.35)` }} data-testid="link-polymarket-signal">
            <ExternalLink className="w-3 h-3" /> polymarket
          </a>
        )}
      </div>
    </div>
  );
}

function CaptainCard({ data }: { data: Record<string, string> }) {
  const mono = { fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace" } as const;
  const amber = "#f59e0b";
  const amberDim = "rgba(245,158,11,";
  const confidence = (data.confidence || "").toUpperCase();
  const projected = data.projected || "";
  const advantage = data.advantage || "";
  const eo = data.eo || "";
  const fixture = data.fixture || "";
  const fdrNum = parseFloat(data.fdr || "0");
  const fixtureColor = fdrNum <= 2 ? "#34d399" : fdrNum >= 4 ? "#f87171" : "rgba(255,255,255,0.5)";

  return (
    <div data-testid="captain-card" className="my-3 overflow-hidden" style={{ ...mono, background: `${amberDim}0.03)`, border: `1px solid ${amberDim}0.1)` }}>
      <div className="px-3 py-2 flex items-center gap-2" style={{ borderBottom: `1px solid ${amberDim}0.06)` }}>
        <span className="text-[9px]" style={{ color: `${amberDim}0.4)` }}>▸</span>
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: amber }}>CAPTAIN PICK</span>
        {confidence && (
          <span className="ml-auto text-[9px] font-bold uppercase tracking-wider" style={{ color: `${amberDim}0.5)` }}>
            {confidence}
          </span>
        )}
      </div>
      <div className="px-3 py-2">
        <div className="text-[13px] font-semibold text-white/85 leading-snug">
          {data.player || "?"} <span className="text-white/25 text-[10px]">(c)</span>
        </div>
      </div>
      <div className="px-3 pb-2.5 flex flex-wrap gap-5">
        {projected && (
          <div>
            <div className="text-[8px] text-white/25 uppercase mb-0.5">PROJECTED</div>
            <div className="text-[14px] font-bold tabular-nums" style={{ color: amber }}>{projected}pts</div>
          </div>
        )}
        {data.vs_player && (
          <div>
            <div className="text-[8px] text-white/25 uppercase mb-0.5">VS {data.vs_player?.toUpperCase()}</div>
            <div className="text-[14px] font-bold tabular-nums text-white/50">{advantage}pts</div>
          </div>
        )}
        {eo && (
          <div>
            <div className="text-[8px] text-white/25 uppercase mb-0.5">EO</div>
            <div className="text-[14px] font-bold tabular-nums text-white/50">{eo}</div>
          </div>
        )}
        {fixture && (
          <div>
            <div className="text-[8px] text-white/25 uppercase mb-0.5">FIXTURE</div>
            <div className="text-[14px] font-bold tabular-nums" style={{ color: fixtureColor }}>{fixture}</div>
          </div>
        )}
      </div>
    </div>
  );
}

function TransferRecCard({ data }: { data: Record<string, string> }) {
  const mono = { fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace" } as const;
  const emerald = "#34d399";
  const emeraldDim = "rgba(52,211,153,";

  return (
    <div data-testid="transfer-rec-card" className="my-3 overflow-hidden" style={{ ...mono, background: `${emeraldDim}0.03)`, border: `1px solid ${emeraldDim}0.1)` }}>
      <div className="px-3 py-2 flex items-center gap-2" style={{ borderBottom: `1px solid ${emeraldDim}0.06)` }}>
        <span className="text-[9px]" style={{ color: `${emeraldDim}0.4)` }}>▸</span>
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: emerald }}>TRANSFER</span>
      </div>
      <div className="px-3 py-2">
        <div className="flex items-center gap-2 text-[12px]">
          <span className="text-white/30 line-through">{data.out || "?"}</span>
          {data.out_price && <span className="text-[9px] text-white/15">{data.out_price}m</span>}
          <ArrowRight className="w-3 h-3 text-white/15" />
          <span className="font-semibold text-white/85">{data.in || "?"}</span>
          {data.in_price && <span className="text-[9px] text-white/30">{data.in_price}m</span>}
          {data.in_team && <span className="text-[8px] text-white/20 uppercase">{data.in_team}</span>}
        </div>
      </div>
      <div className="px-3 pb-2.5 flex flex-wrap gap-4">
        {data.form && (
          <div>
            <div className="text-[8px] text-white/25 uppercase mb-0.5">FORM</div>
            <div className="text-[12px] font-bold tabular-nums" style={{ color: emerald }}>{data.form}</div>
          </div>
        )}
        {data.fdr && (
          <div>
            <div className="text-[8px] text-white/25 uppercase mb-0.5">FDR</div>
            <div className="text-[12px] font-bold tabular-nums text-white/50">{data.fdr}</div>
          </div>
        )}
        {data.ownership && (
          <div>
            <div className="text-[8px] text-white/25 uppercase mb-0.5">OWNERSHIP</div>
            <div className="text-[12px] font-bold tabular-nums text-white/50">{data.ownership}</div>
          </div>
        )}
      </div>
      {data.reason && (
        <div className="px-3 pb-2.5">
          <div className="text-[10px] text-white/35 leading-snug">{data.reason}</div>
        </div>
      )}
    </div>
  );
}

function PlayerCompareCard({ data }: { data: Record<string, string> }) {
  const mono = { fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace" } as const;
  const indigo = "#818cf8";
  const indigoDim = "rgba(129,140,248,";
  const verdict = (data.verdict || "").toLowerCase().trim();

  const isAWinner = verdict ? (data.player_a || "").toLowerCase().includes(verdict) : null;
  const isBWinner = verdict ? (data.player_b || "").toLowerCase().includes(verdict) : null;
  const hasVerdict = isAWinner !== null || isBWinner !== null;

  return (
    <div data-testid="player-compare-card" className="my-3 overflow-hidden" style={{ ...mono, background: `${indigoDim}0.03)`, border: `1px solid ${indigoDim}0.1)` }}>
      <div className="px-3 py-2 flex items-center gap-2" style={{ borderBottom: `1px solid ${indigoDim}0.06)` }}>
        <span className="text-[9px]" style={{ color: `${indigoDim}0.4)` }}>▸</span>
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: indigo }}>COMPARISON</span>
        {data.verdict && (
          <span className="ml-auto text-[9px] font-bold uppercase tracking-wider" style={{ color: `${indigoDim}0.5)` }}>
            {data.verdict}
          </span>
        )}
      </div>
      <div className="px-3 py-2">
        <div className="grid grid-cols-[1fr_auto_1fr] gap-2 items-start">
          <div className={hasVerdict && !isAWinner ? "opacity-40" : ""}>
            <div className="text-[12px] font-semibold text-white/85">{data.player_a || "?"}</div>
            {data.player_a_team && <div className="text-[8px] text-white/20 uppercase">{data.player_a_team}</div>}
            <div className="mt-1.5 space-y-1">
              {data.player_a_pts && (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[8px] text-white/20 uppercase w-8">pts</span>
                  <span className="text-[11px] font-bold tabular-nums text-white/60">{data.player_a_pts}</span>
                </div>
              )}
              {data.player_a_form && (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[8px] text-white/20 uppercase w-8">form</span>
                  <span className="text-[11px] font-bold tabular-nums text-white/60">{data.player_a_form}</span>
                </div>
              )}
              {data.player_a_fixture && (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[8px] text-white/20 uppercase w-8">fix</span>
                  <span className="text-[11px] font-bold tabular-nums text-white/60">{data.player_a_fixture}</span>
                </div>
              )}
            </div>
          </div>
          <div className="text-[10px] text-white/10 self-center px-1">vs</div>
          <div className={hasVerdict && !isBWinner ? "opacity-40" : ""}>
            <div className="text-[12px] font-semibold text-white/85">{data.player_b || "?"}</div>
            {data.player_b_team && <div className="text-[8px] text-white/20 uppercase">{data.player_b_team}</div>}
            <div className="mt-1.5 space-y-1">
              {data.player_b_pts && (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[8px] text-white/20 uppercase w-8">pts</span>
                  <span className="text-[11px] font-bold tabular-nums text-white/60">{data.player_b_pts}</span>
                </div>
              )}
              {data.player_b_form && (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[8px] text-white/20 uppercase w-8">form</span>
                  <span className="text-[11px] font-bold tabular-nums text-white/60">{data.player_b_form}</span>
                </div>
              )}
              {data.player_b_fixture && (
                <div className="flex items-baseline gap-1.5">
                  <span className="text-[8px] text-white/20 uppercase w-8">fix</span>
                  <span className="text-[11px] font-bold tabular-nums text-white/60">{data.player_b_fixture}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      {data.reason && (
        <div className="px-3 pb-2.5" style={{ borderTop: `1px solid ${indigoDim}0.05)` }}>
          <div className="text-[10px] text-white/35 leading-snug pt-2">{data.reason}</div>
        </div>
      )}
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

const mdFont = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.replace(/\*\*(.*?)\*\*/g, "<<BOLD>>$1<<ENDBOLD>>").split(/(<<BOLD>>.*?<<ENDBOLD>>)/);
  return parts.map((part, j) => {
    if (part.startsWith("<<BOLD>>")) {
      return <strong key={j} className="font-semibold text-white/90">{part.replace("<<BOLD>>", "").replace("<<ENDBOLD>>", "")}</strong>;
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
        <ul key={`list-${elements.length}`} className="space-y-1.5 my-2.5 pl-1" style={{ fontFamily: mdFont }}>
          {listItems.map((item, i) => (
            <li key={i} className="text-[11px] text-white/70 flex items-start gap-2.5">
              <span className="text-white/20 mt-[7px] shrink-0 w-1 h-1 rounded-full bg-white/25" />
              <span className="leading-[1.6]">{renderInlineFormatting(item)}</span>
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
        <div key={`table-${elements.length}`} className="my-3 overflow-x-auto rounded-xl border border-white/[0.06]" style={{ fontFamily: mdFont }}>
          <table className="w-full text-[10px]" style={{ borderCollapse: "collapse" }}>
            <thead>
              <tr className="bg-white/[0.02]">
                {tableHeaders.map((h, j) => (
                  <th key={j} className="text-left py-2 px-3 text-white/40 font-medium text-[11px] tracking-wide uppercase">{h.trim()}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.map((row, ri) => (
                <tr key={ri} className="border-t border-white/[0.04] hover:bg-white/[0.015] transition-colors">
                  {row.map((cell, ci) => (
                    <td key={ci} className="py-2 px-3 text-white/65">{renderInlineFormatting(cell.trim())}</td>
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
      const size = level === 1 ? "text-[12px]" : level === 2 ? "text-[11px]" : "text-[11px]";
      elements.push(
        <h3 key={i} className={cn(size, "font-semibold text-white mt-4 mb-1.5")} style={{ fontFamily: mdFont }}>
          {renderInlineFormatting(headerMatch[2])}
        </h3>
      );
    } else if (line.trim() === "---") {
      elements.push(<hr key={i} className="border-white/[0.06] my-3" />);
    } else if (line.trim() === "") {
      elements.push(<div key={i} className="h-2" />);
    } else {
      elements.push(
        <p key={i} className="text-[11px] text-white/65 leading-[1.7]" style={{ fontFamily: mdFont }}>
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
  const mono = { fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace" } as const;

  if (msg.role === "user") {
    return (
      <div data-testid="message-user" className="mb-4">
        {msg.images && msg.images.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2 pl-5">
            {msg.images.map((src, i) => (
              <img key={i} src={src} alt="Screenshot" className="max-w-[200px] max-h-[150px] rounded border border-white/[0.08] object-contain" />
            ))}
          </div>
        )}
        <div className="flex items-start gap-2">
          <span className="text-emerald-400/50 text-[10px] select-none shrink-0 leading-[1.7]" style={mono}>$</span>
          <span className="text-[11px] text-white/80 leading-[1.7]" style={mono}>{msg.content}</span>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="message-assistant" className="mb-6 pl-0">
      <div className="flex items-center gap-2 mb-2">
        <span className="text-indigo-400/40 text-[8px] select-none" style={mono}>▸</span>
        <span className="text-[8px] font-bold uppercase tracking-wider text-indigo-400/30" style={mono}>output</span>
      </div>
      <div className="pl-3" style={{ borderLeft: '1px solid rgba(99,102,241,0.1)' }}>
        <div className="space-y-1">
          {hasVisibleContent && parsed.map((part, i) =>
            part.type === "intent" ? (
              <SignalCard key={i} data={(part as { data: Record<string, string> }).data} />
            ) : part.type === "captain_pick" ? (
              <CaptainCard key={i} data={(part as { data: Record<string, string> }).data} />
            ) : part.type === "transfer_rec" ? (
              <TransferRecCard key={i} data={(part as { data: Record<string, string> }).data} />
            ) : part.type === "player_compare" ? (
              <PlayerCompareCard key={i} data={(part as { data: Record<string, string> }).data} />
            ) : (part as { content: string }).content?.trim() ? (
              <div key={i}>{renderMarkdown((part as { content: string }).content)}</div>
            ) : null
          )}
          {isStreaming && thinkingStatus && (
            <div className="flex items-center gap-2 py-1.5">
              <Loader2 className="w-3 h-3 animate-spin text-indigo-400/40" />
              <span className="text-[10px] text-white/30" style={mono}>{thinkingStatus}</span>
            </div>
          )}
          {isStreaming && !thinkingStatus && (
            <span className="inline-block text-[11px] animate-pulse text-indigo-400/60" style={mono}>█</span>
          )}
        </div>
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
    <table className="w-full text-[9px]" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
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
    <table className="w-full text-[9px]" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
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

interface PlayerContextCard {
  name: string;
  reason: string;
  verdict?: "buy" | "sell" | "hold" | "captain" | "avoid" | "monitor";
  stats?: Array<{ label: string; value: string }>;
}

interface ContextPanelAgentData {
  market_id: string | null;
  market_reason: string;
  summary: string;
  intel: IntelCard[];
  tables: Array<{ type: string; title: string }>;
  data_points: Array<{ label: string; value: string; trend?: string }>;
  players: PlayerContextCard[];
}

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
                <span className="text-[10px] font-semibold text-white/70">{s.team}</span>
                <span className="text-[9px] font-semibold tabular-nums" style={{ color: c }}>
                  {isPos ? "+" : ""}{s.ownership_slope.toFixed(2)}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.04] overflow-hidden">
                <div className="h-full rounded-full transition-all duration-700" style={{
                  width: `${Math.min(Math.abs(s.ownership_slope) / maxSlope * 100, 100)}%`,
                  background: `linear-gradient(90deg, ${c}60, ${c})`,
                }} />
              </div>
              <div className="text-[8px] mt-1" style={{ color: `${c}90` }}>{s.signal}</div>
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
              <span className="text-[9px] font-medium text-white/30 w-7 shrink-0">{s.team}</span>
              <div className="flex-1 h-1.5 bg-white/[0.02] rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all duration-500" style={{
                  width: `${barWidth}%`,
                  background: `linear-gradient(90deg, ${c}30, ${c}80)`,
                }} />
              </div>
              <span className="text-[8px] font-medium tabular-nums w-8 text-right opacity-40 group-hover:opacity-80 transition-opacity" style={{ color: c }}>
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
            <div className="w-5 h-5 rounded-full flex items-center justify-center text-[8px] font-bold" style={{
              background: `${formColor}15`,
              color: formColor,
              border: `1px solid ${formColor}25`,
            }}>
              {i + 1}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-[10px] font-semibold text-white/70 truncate">{p.name}</div>
              <div className="text-[8px] text-white/25">{p.team} · {p.position}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[13px] font-bold tabular-nums" style={{ color: formColor }}>{p.form.toFixed(1)}</div>
              <div className="text-[8px] text-white/25">{p.ownership_pct.toFixed(1)}% own</div>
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
  const m = { fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace" } as const;
  const { isReady, placeOrder, loading: tradingLoading, error: tradingError, setupStep } = usePolymarketTrading();
  const { toast } = useToast();
  const [amount, setAmount] = useState(10);
  const [executing, setExecuting] = useState(false);

  const yesPrice = Number(market?.yes_price) || 0;
  const noPrice = Number(market?.no_price) || 0;
  const yesPct = Math.round(yesPrice);
  const noPct = Math.round(noPrice);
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
    <div className="p-4 space-y-3" style={m}>
      <div className="flex items-center gap-2 mb-1">
        <span className="text-emerald-400/50 text-[10px]">$</span>
        <span className="text-white/40 text-[10px]">market --inspect</span>
      </div>

      <div className="text-[11px] text-white/70 leading-relaxed"># {market.event_title || market.name}</div>

      <div className="flex items-center gap-4 py-2" style={{ borderTop: '1px solid rgba(255,255,255,0.04)', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
        <div>
          <span className="text-[8px] text-emerald-400/40">YES</span>
          <div className="text-lg font-bold text-emerald-400 tabular-nums">{yesPct}%</div>
        </div>
        <div>
          <span className="text-[8px] text-rose-400/40">NO</span>
          <div className="text-lg font-bold text-rose-400 tabular-nums">{noPct}%</div>
        </div>
        <div className="ml-auto text-right">
          <span className="text-[8px] text-white/20">vol</span>
          <div className="text-[11px] text-white/40">{volStr}</div>
        </div>
        <div className="text-right">
          <span className="text-[8px] text-white/20">24h</span>
          <div className={cn("text-[11px] tabular-nums", changeVal > 0 ? "text-emerald-400/60" : changeVal < 0 ? "text-rose-400/60" : "text-white/25")}>
            {changeVal > 0 ? "+" : ""}{changeVal.toFixed(1)}%
          </div>
        </div>
      </div>

      <div className="overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.04)' }}>
        <MarketMiniChart priceHistory={priceHistory} color={yesPct >= 50 ? "#10b981" : "#ef4444"} />
      </div>

      {canTrade ? (
        <div className="pt-2 space-y-2" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
          <div className="flex items-center gap-2">
            <span className="text-emerald-400/50 text-[10px]">$</span>
            <span className="text-white/30 text-[10px]">trade --amount</span>
          </div>
          <div className="flex items-center gap-1">
            {[10, 25, 50, 100].map(a => (
              <button key={a} data-testid={`button-ctx-amount-${a}`} onClick={() => setAmount(a)}
                className="flex-1 py-1 text-[10px] font-semibold transition-all"
                style={{
                  ...m,
                  background: amount === a ? `${modeColor}12` : 'transparent',
                  border: amount === a ? `1px solid ${modeColor}30` : '1px solid rgba(255,255,255,0.04)',
                  color: amount === a ? modeColor : 'rgba(255,255,255,0.2)',
                }}
              >
                ${a}
              </button>
            ))}
            <input
              data-testid="input-context-trade-amount"
              type="number"
              value={amount}
              onChange={(e) => setAmount(Math.max(1, parseInt(e.target.value) || 1))}
              className="w-14 py-1 bg-transparent outline-none text-center text-[10px] text-white/50"
              style={{ ...m, border: '1px solid rgba(255,255,255,0.06)' }}
            />
          </div>
          <div className="flex gap-2">
            <button data-testid="button-ctx-buy-yes" onClick={() => handleTrade("yes")} disabled={executing || tradingLoading}
              className="flex-1 py-2 text-[10px] font-bold uppercase tracking-wider transition-all disabled:opacity-30"
              style={{ ...m, background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.15)', color: '#10b981' }}
            >
              {executing ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : `buy yes ${yesPct}%`}
            </button>
            <button data-testid="button-ctx-buy-no" onClick={() => handleTrade("no")} disabled={executing || tradingLoading}
              className="flex-1 py-2 text-[10px] font-bold uppercase tracking-wider transition-all disabled:opacity-30"
              style={{ ...m, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.15)', color: '#ef4444' }}
            >
              {executing ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : `buy no ${noPct}%`}
            </button>
          </div>
          {tradingError && <div className="text-[9px] text-rose-400/60 mt-1">{tradingError}</div>}
        </div>
      ) : (
        <div className="pt-2" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
          <a href="/markets" className="flex items-center gap-2 py-2 text-[10px] text-white/20 hover:text-white/40 transition-all no-underline" style={m} data-testid="link-setup-trading">
            <span className="text-white/10">▹</span>
            {setupStep === "ready" ? "no token data available" : "set up trading wallet to trade"}
          </a>
        </div>
      )}
    </div>
  );
}

function AIContextPanel({ mode, messages, isStreaming }: { mode: string; messages: Array<{ role: string; content: string }>; isStreaming: boolean }) {
  const modeColor = mode === "moneyball" ? "#f59e0b" : mode === "coach" ? "#10b981" : "#6366f1";
  const modeName = mode === "moneyball" ? "quant" : mode === "coach" ? "coach" : "scout";
  const m = { fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace" } as const;

  const [agentData, setAgentData] = useState<ContextPanelAgentData | null>(null);
  const [agentLoading, setAgentLoading] = useState(false);
  const [market, setMarket] = useState<any>(null);
  const [priceHistory, setPriceHistory] = useState<Array<{ t: number; p: number }>>([]);
  const [marketLoading, setMarketLoading] = useState(false);
  const lastMsgCountRef = useRef(0);
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});

  const toggleSection = (id: string) => setCollapsedSections(prev => ({ ...prev, [id]: !prev[id] }));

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

  const hasPlayers = agentData?.players && agentData.players.length > 0;
  const hasIntel = agentData?.intel && agentData.intel.length > 0;
  const hasMarket = market && !marketLoading;
  const hasTables = agentData?.tables && agentData.tables.length > 0;
  const hasDataPoints = agentData?.data_points && agentData.data_points.length > 0;

  const verdictConfig: Record<string, { color: string; label: string }> = {
    captain: { color: "#f59e0b", label: "CPT" },
    buy: { color: "#10b981", label: "BUY" },
    sell: { color: "#ef4444", label: "SELL" },
    hold: { color: "#6366f1", label: "HOLD" },
    avoid: { color: "#ef4444", label: "AVOID" },
    monitor: { color: "#8b5cf6", label: "WATCH" },
  };

  const typeConfig: Record<string, { prefix: string; color: string }> = {
    finding: { prefix: "FINDING", color: "#6366f1" },
    alert: { prefix: "ALERT", color: "#ef4444" },
    recommendation: { prefix: "ACTION", color: "#10b981" },
    edge: { prefix: "EDGE", color: "#f59e0b" },
    comparison: { prefix: "VS", color: "#a855f7" },
  };

  return (
    <div data-testid="context-panel" className="flex flex-col h-full min-h-0 relative" style={{ ...m, background: 'rgba(0,0,0,0.2)' }}>

      <div className="flex items-center px-4 h-9 shrink-0" style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-1.5 mr-3">
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#ff5f57' }} />
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#febc2e' }} />
          <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#28c840' }} />
        </div>
        <div className="flex-1 text-center">
          <span className="text-[10px] text-white/20">{modeName} — context</span>
        </div>
        <div className="flex items-center gap-1.5">
          {agentLoading && <Loader2 className="w-3 h-3 animate-spin" style={{ color: `${modeColor}60` }} />}
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: agentData ? '#28c840' : '#febc2e' }} />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        {!agentData && !agentLoading && (
          <div className="flex flex-col items-center justify-center h-full p-6 text-center">
            <div className="text-[10px] text-white/15 mb-3" style={m}>~ {modeName} $</div>
            <div className="text-[10px] text-white/20 leading-relaxed" style={m}>
              context panel populates<br />as you chat with the agent
            </div>
            <div className="mt-3 text-[10px] animate-pulse" style={{ ...m, color: `${modeColor}30` }}>█</div>
          </div>
        )}

        {agentLoading && !agentData && (
          <div className="flex flex-col items-center justify-center h-full p-6 text-center">
            <div className="text-[10px] text-white/25 mb-2">~ {modeName} $ analyze --context</div>
            <div className="flex items-center justify-center gap-1">
              <span className="text-[10px] text-white/15">processing</span>
              <span className="text-[10px] animate-pulse" style={{ color: `${modeColor}60` }}>█</span>
            </div>
          </div>
        )}

        {agentData && (
          <div className="animate-in fade-in duration-300">

            {agentData.summary && (
              <div className="px-4 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <div className="text-[11px] leading-relaxed text-white/50">
                  {agentData.summary}
                </div>
              </div>
            )}

            {hasPlayers && (
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <button
                  onClick={() => toggleSection("players")}
                  className="w-full flex items-center gap-2 px-4 py-2.5 hover:bg-white/[0.02] transition-colors"
                  data-testid="button-section-players"
                >
                  <span className="text-[9px]" style={{ color: `${modeColor}50` }}>{collapsedSections.players ? "▸" : "▾"}</span>
                  <span className="text-[10px] font-semibold text-white/40 uppercase tracking-wider">Players</span>
                  <span className="text-[9px] text-white/15 ml-auto">{agentData.players!.length}</span>
                </button>
                {!collapsedSections.players && (
                  <div className="px-4 pb-3 space-y-2.5">
                    {agentData.players!.map((player, i) => {
                      const vc = verdictConfig[player.verdict || "monitor"] || verdictConfig.monitor;
                      return (
                        <div key={i} className="animate-in fade-in slide-in-from-bottom-1 duration-400" style={{ animationDelay: `${i * 60}ms` }}>
                          <div className="flex items-center gap-2.5 mb-1">
                            <span className="text-[8px] font-bold tracking-wider px-1.5 py-0.5 rounded-sm shrink-0" style={{ color: vc.color, background: `${vc.color}12`, border: `1px solid ${vc.color}18` }}>
                              {vc.label}
                            </span>
                            <span className="text-[12px] font-bold text-white/80 truncate">{player.name}</span>
                          </div>
                          <div className="text-[10px] text-white/30 leading-relaxed pl-0.5 mb-1.5">{player.reason}</div>
                          {player.stats && player.stats.length > 0 && (
                            <div className="flex flex-wrap gap-x-4 gap-y-1 pl-0.5">
                              {player.stats.map((s, j) => (
                                <div key={j} className="flex items-baseline gap-1">
                                  <span className="text-[8px] text-white/20 uppercase">{s.label}</span>
                                  <span className="text-[11px] font-bold text-white/60 tabular-nums">{s.value}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {hasIntel && (
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <button
                  onClick={() => toggleSection("intel")}
                  className="w-full flex items-center gap-2 px-4 py-2.5 hover:bg-white/[0.02] transition-colors"
                  data-testid="button-section-intel"
                >
                  <span className="text-[9px]" style={{ color: `${modeColor}50` }}>{collapsedSections.intel ? "▸" : "▾"}</span>
                  <span className="text-[10px] font-semibold text-white/40 uppercase tracking-wider">Intel</span>
                  <span className="text-[9px] text-white/15 ml-auto">{agentData.intel!.length}</span>
                </button>
                {!collapsedSections.intel && (
                  <div className="px-4 pb-3 space-y-3">
                    {agentData.intel!.map((card, i) => {
                      const config = typeConfig[card.type] || typeConfig.finding;
                      const alertColor = card.type === "alert" ? (card.severity === "high" ? "#ef4444" : "#f59e0b") : config.color;

                      return (
                        <div key={i} className="animate-in fade-in slide-in-from-bottom-1 duration-400" style={{ animationDelay: `${i * 80}ms` }}>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[8px] font-bold tracking-wider px-1 py-px rounded-sm" style={{ color: alertColor, background: `${alertColor}10` }}>
                              {card.type === "alert" && card.severity === "high" ? "ALERT" : config.prefix}
                            </span>
                            {card.severity === "high" && (
                              <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: alertColor }} />
                            )}
                          </div>
                          <div className="text-[11px] font-semibold text-white/70 leading-tight mb-1">{card.title}</div>
                          <div className="text-[10px] leading-relaxed text-white/30">{card.body}</div>
                          {card.metrics && card.metrics.length > 0 && (
                            <div className="flex gap-4 mt-2 pt-1.5" style={{ borderTop: '1px solid rgba(255,255,255,0.03)' }}>
                              {card.metrics.map((mt, j) => {
                                const mColor = mt.trend === "up" ? "#10b981" : mt.trend === "down" ? "#ef4444" : alertColor;
                                return (
                                  <div key={j}>
                                    <div className="text-[8px] text-white/20 uppercase tracking-wider">{mt.label}</div>
                                    <div className="text-[12px] font-bold tabular-nums" style={{ color: mColor }}>{mt.value}</div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {(hasMarket || (agentData?.market_id && marketLoading)) && (
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <button
                  onClick={() => toggleSection("market")}
                  className="w-full flex items-center gap-2 px-4 py-2.5 hover:bg-white/[0.02] transition-colors"
                  data-testid="button-section-market"
                >
                  <span className="text-[9px]" style={{ color: `${modeColor}50` }}>{collapsedSections.market ? "▸" : "▾"}</span>
                  <span className="text-[10px] font-semibold text-white/40 uppercase tracking-wider">Market</span>
                  {market ? (
                    <span className="text-[9px] text-white/15 ml-auto truncate max-w-[180px]">{market.name || market.event_title}</span>
                  ) : marketLoading ? (
                    <span className="ml-auto"><Loader2 className="w-3 h-3 animate-spin" style={{ color: `${modeColor}30` }} /></span>
                  ) : null}
                </button>
                {!collapsedSections.market && (
                  hasMarket ? (
                    <MarketTradeView market={market} priceHistory={priceHistory} modeColor={modeColor} />
                  ) : (
                    <div className="px-4 pb-3 flex items-center gap-2">
                      <Loader2 className="w-3 h-3 animate-spin" style={{ color: `${modeColor}30` }} />
                      <span className="text-[10px] text-white/20">loading market data...</span>
                    </div>
                  )
                )}
              </div>
            )}

            {hasDataPoints && (
              <div className="px-4 py-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <div className="grid grid-cols-3 gap-3">
                  {agentData.data_points!.map((dp, i) => (
                    <div key={i}>
                      <div className="text-[8px] text-white/20 uppercase tracking-wider mb-0.5">{dp.label}</div>
                      <div className="text-[13px] font-bold tabular-nums" style={{ color: dp.trend === "up" ? "#10b981" : dp.trend === "down" ? "#ef4444" : "rgba(255,255,255,0.6)" }}>
                        {dp.value}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {hasTables && (
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                <button
                  onClick={() => toggleSection("tables")}
                  className="w-full flex items-center gap-2 px-4 py-2.5 hover:bg-white/[0.02] transition-colors"
                  data-testid="button-section-tables"
                >
                  <span className="text-[9px]" style={{ color: `${modeColor}50` }}>{collapsedSections.tables ? "▸" : "▾"}</span>
                  <span className="text-[10px] font-semibold text-white/40 uppercase tracking-wider">Data</span>
                </button>
                {!collapsedSections.tables && (
                  <div className="px-4 pb-3">
                    {agentData.tables!.map((t, i) => (
                      <div key={i}>
                        {(t.type === "epl_standings" || t.type === "serie_a_standings" || t.type === "la_liga_standings") && <ContextStandingsTable league={t.type} />}
                        {t.type === "player_form" && <ContextPlayerForm />}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {agentLoading && (
              <div className="px-4 py-3 flex items-center gap-2">
                <Loader2 className="w-3 h-3 animate-spin" style={{ color: `${modeColor}40` }} />
                <span className="text-[10px] text-white/20">updating context...</span>
              </div>
            )}
          </div>
        )}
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
  const [mode, setMode] = useState<"scout" | "moneyball" | "coach">("scout");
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
    "Which teams are the markets getting wrong right now? Show me the best value trades",
    "Is Arsenal a good trade to win the league at these odds? How much should I stake?",
    "If I wanted to trade on a top 4 finish, which team gives me the best return for my money?",
    "Which markets look good on paper but would be hard to actually trade at a decent price?",
  ];

  const COACH_PROMPTS = [
    "Which teams are on a hot streak and which ones are about to collapse?",
    "Look at my squad — who's likely to get rotated or benched soon?",
    "Who are the in-form players that will keep scoring, not just a lucky run?",
    "Which players have easy fixtures coming up that I should target?",
  ];

  useEffect(() => {
    if (mode === "coach") {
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
        "Who should I captain this gameweek and why?",
        "Which cheap players are worth bringing in right now?",
        "Compare Salah vs Saka — who's the better pick for the next few weeks?",
        "I'm thinking of using my wildcard — build me a strong team",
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
          <div className="flex items-center px-4 h-9" style={{ background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="flex items-center gap-1.5 mr-3">
              <button
                data-testid="btn-back-to-agents"
                onClick={() => setSelectedAgent(null)}
                className="w-2.5 h-2.5 rounded-full hover:brightness-125 transition-all"
                style={{ background: '#ff5f57' }}
                title="Back to agents"
              />
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#febc2e' }} />
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: '#28c840' }} />
            </div>
            <div className="flex-1 flex items-center justify-center gap-2">
              <span className="text-[10px] text-white/20" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                {mode === "moneyball" ? "quant" : mode} — intelligence
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                data-testid="btn-toggle-context-panels"
                onClick={() => setRightPanelOpen(!rightPanelOpen)}
                className="hidden lg:flex w-6 h-6 items-center justify-center rounded hover:bg-white/[0.06] transition-colors text-white/20 hover:text-white/50"
                title={rightPanelOpen ? "Hide context panels" : "Show context panels"}
              >
                {rightPanelOpen ? <PanelRightClose className="w-3 h-3" /> : <PanelRightOpen className="w-3 h-3" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between px-4 h-9" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <div
              data-testid="toggle-mode"
              className="flex items-center gap-0.5"
            >
              {(["scout", "coach", "moneyball"] as const).map((m) => {
                const label = m === "moneyball" ? "Quant" : m.charAt(0).toUpperCase() + m.slice(1);
                const activeColor = m === "moneyball" ? "rgba(245,158,11," : m === "coach" ? "rgba(16,185,129," : "rgba(99,102,241,";
                const isActive = mode === m;
                return (
                  <button
                    key={m}
                    className={cn(
                      "px-3 py-1.5 text-[10px] font-semibold transition-all duration-200",
                      isActive ? "text-white" : "text-white/25 hover:text-white/50"
                    )}
                    style={{
                      fontFamily: "'JetBrains Mono', monospace",
                      ...(isActive ? {
                        background: `${activeColor}0.08)`,
                        borderBottom: `1px solid ${activeColor}0.4)`,
                      } : {}),
                    }}
                    onClick={() => {
                      if (mode !== m) { setMode(m); setLocalMessages([]); setStreamingContent(""); setPromptsKey(k => k + 1); }
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2">
              {localMessages.length > 0 && (
                <button
                  data-testid="button-new-chat"
                  className="text-[10px] text-white/25 hover:text-white/55 transition-colors flex items-center gap-1"
                  style={{ fontFamily: "'JetBrains Mono', monospace" }}
                  onClick={() => { setLocalMessages([]); setStreamingContent(""); setPromptsKey(k => k + 1); }}
                >
                  <Plus className="w-3 h-3" />+ New
                </button>
              )}
              <div className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[9px] text-emerald-400/50" style={{ fontFamily: "'JetBrains Mono', monospace" }}>Live</span>
              </div>
            </div>
          </div>

          <div className="flex-1 flex overflow-hidden">

          <div className="flex-1 flex flex-col min-w-0" style={{ fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
          <div
            className="flex-1 overflow-y-auto p-4 sm:p-6"
            style={{
              background: mode === "moneyball"
                ? "radial-gradient(ellipse 80% 50% at 50% 20%, rgba(245,158,11,0.06) 0%, transparent 70%)"
                : mode === "coach"
                ? "radial-gradient(ellipse 80% 50% at 50% 20%, rgba(16,185,129,0.06) 0%, transparent 70%)"
                : "radial-gradient(ellipse 80% 50% at 50% 20%, rgba(99,102,241,0.06) 0%, transparent 70%)"
            }}
          >
            {localMessages.length === 0 && !isStreaming && (
              <div className="flex flex-col items-center justify-center h-full px-4">
                <div className="max-w-2xl w-full">
                  <div className="text-center mb-10 sm:mb-14">
                    <h1 className="font-bold text-white text-[1.75rem] sm:text-[2.25rem] tracking-[-0.02em] leading-[1.1]" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                      {mode === "moneyball" ? (
                        <>Where's the edge?</>
                      ) : mode === "coach" ? (
                        <>Read the game</>
                      ) : (
                        <>What do you want to know?</>
                      )}
                    </h1>
                    <p className="text-[14px] text-white/35 mt-3 leading-relaxed" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                      {mode === "moneyball"
                        ? "Find value trades, spot mispricings, and size your positions"
                        : mode === "coach"
                        ? "Read form, spot rotation risks, and find tactical edges"
                        : "Get transfer advice, captain picks, and squad analysis"}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {quickPrompts.map((prompt, i) => {
                      const icons = [<Radar key="r" className="w-4 h-4" />, <TrendingUp key="t" className="w-4 h-4" />, <Zap key="z" className="w-4 h-4" />, <Activity key="a" className="w-4 h-4" />];
                      const accentColor = mode === "moneyball" ? "rgba(245,158,11," : mode === "coach" ? "rgba(16,185,129," : "rgba(99,102,241,";
                      return (
                        <button
                          key={i}
                          data-testid={`quick-prompt-${i}`}
                          className="text-left p-4 transition-all duration-200 group cursor-pointer rounded-2xl border border-white/[0.06] hover:border-white/[0.12] relative overflow-hidden"
                          style={{
                            background: "linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)",
                          }}
                          onMouseEnter={(e) => {
                            e.currentTarget.style.background = `linear-gradient(135deg, ${accentColor}0.06) 0%, ${accentColor}0.02) 100%)`;
                            e.currentTarget.style.borderColor = `${accentColor}0.2)`;
                          }}
                          onMouseLeave={(e) => {
                            e.currentTarget.style.background = "linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)";
                            e.currentTarget.style.borderColor = "rgba(255,255,255,0.06)";
                          }}
                          onClick={(e) => { e.stopPropagation(); sendMessage(prompt); }}
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5" style={{ background: `${accentColor}0.08)`, color: `${accentColor}0.6)` }}>
                              {icons[i % icons.length]}
                            </div>
                            <p className="text-[13px] text-white/50 group-hover:text-white/80 transition-colors duration-200 leading-relaxed flex-1" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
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
              <div className="flex gap-3 mb-6">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{
                  background: "linear-gradient(135deg, rgba(99,102,241,0.15) 0%, rgba(79,70,229,0.08) 100%)",
                  border: "1px solid rgba(99,102,241,0.15)",
                }}>
                  <Radar className="w-4 h-4 text-indigo-300" />
                </div>
                <div className="flex items-center gap-2.5 py-2 px-3.5 rounded-xl" style={{
                  background: "rgba(99,102,241,0.04)",
                  border: "1px solid rgba(99,102,241,0.08)",
                }}>
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400/60" />
                  <span className="text-[12px] text-white/40" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                    {mode === "moneyball" ? "Running quantitative analysis..." : mode === "coach" ? "Reading the game..." : "Analyzing data..."}
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 sm:p-4 pb-[calc(0.75rem+56px)] md:pb-4 border-t border-white/[0.04]" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.3) 0%, transparent 100%)" }}>
            <div className="max-w-3xl mx-auto">
              {pendingImages.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2.5 p-2.5 bg-white/[0.04] rounded-2xl border border-white/[0.08]">
                  {pendingImages.map((img, i) => (
                    <div key={i} className="relative group">
                      <img src={img.preview} alt="Upload" className="h-16 w-auto rounded-xl border border-white/[0.08] object-contain" />
                      <button
                        data-testid={`button-remove-image-${i}`}
                        className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white shadow-lg"
                        onClick={() => setPendingImages(prev => prev.filter((_, j) => j !== i))}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                  <span className="text-[11px] text-white/30 self-end pb-1" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{pendingImages.length} screenshot{pendingImages.length > 1 ? "s" : ""}</span>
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
                <div className="flex items-center gap-2 w-full py-2.5 px-3" style={{
                  fontFamily: "'JetBrains Mono', monospace",
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid rgba(255,255,255,0.06)",
                }}>
                  <span className="text-emerald-400/40 text-[10px] select-none shrink-0">$</span>
                  <input
                    ref={inputRef}
                    data-testid="input-chat-message"
                    className="flex-1 bg-transparent text-[11px] text-white/80 outline-none placeholder:text-white/20"
                    style={{ fontFamily: "'JetBrains Mono', monospace" }}
                    placeholder={pendingImages.length > 0 ? "describe query..." : mode === "moneyball" ? "query --ev --kelly --projections" : mode === "coach" ? "query --momentum --form --matchups" : "query --players --markets --transfers"}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
                    onPaste={handlePaste}
                    disabled={isStreaming}
                  />
                  <button
                    data-testid="button-upload-image"
                    className="p-1 transition-colors text-white/20 hover:text-white/50"
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload screenshot"
                  >
                    <ImagePlus className="w-4 h-4" />
                  </button>
                  <button
                    data-testid="button-send-message"
                    className="transition-colors"
                    style={{ color: (input.trim() || pendingImages.length > 0) && !isStreaming
                      ? (mode === "moneyball" ? "#f59e0b" : mode === "coach" ? "#10b981" : "#6366f1")
                      : "rgba(255,255,255,0.1)"
                    }}
                    onClick={() => sendMessage(input)}
                    disabled={(!input.trim() && pendingImages.length === 0) || isStreaming}
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="text-[10px] text-center text-white/10 mt-2" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                paste screenshots or drag images to analyze your squad
              </p>
            </div>
          </div>
          </div>

          {rightPanelOpen && localMessages.length > 0 && (
            <div className="hidden lg:flex flex-col border-l border-white/[0.06] overflow-hidden min-h-0" style={{ width: "380px", minWidth: "380px" }} data-testid="context-panels">
              <AIContextPanel mode={mode} messages={localMessages} isStreaming={isStreaming} />
            </div>
          )}
          </div>
        </div>
      </div>

    </TerminalLayout>
  );
}
