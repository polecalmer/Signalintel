import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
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
  Check,
  ArrowRight,
  TrendingUp,
  ExternalLink,
  ImagePlus,
  Lock,
  FlaskConical,
  Megaphone,
  Target,
  Crosshair,
  Shield,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  ChevronLeft,
  BarChart3,
  FileText,
  Users,
  Layers,
  PanelRightOpen,
  PanelRightClose,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useUserProfile } from "@/hooks/use-user-profile";
import { TeamIdModal } from "@/components/TeamIdModal";
import { PromptPaywall } from "@/components/PromptPaywall";
import { AgentSelector, type AgentConfig } from "@/components/intelligence/AgentSelector";
import { DataPanel } from "@/components/intelligence/DataPanel";

interface TradeIntent {
  type: string;
  market: string;
  confidence: string;
  edge: string;
  reasoning: string;
}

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

function TradePanel({
  intent,
  conversationId,
  onClose,
  onSuccess,
}: {
  intent: TradeIntent;
  conversationId: number | null;
  onClose: () => void;
  onSuccess: (result: any) => void;
}) {
  const [amount, setAmount] = useState(100);
  const [isExecuting, setIsExecuting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const { toast } = useToast();

  const intentType = intent.type.toUpperCase();
  const side = intentType.includes("NO") || intentType === "SELL" ? "no" : "yes";
  const price = 0.5;
  const estPayout = side === "yes" ? amount / price : amount / (1 - price);

  const handleExecute = async () => {
    if (amount <= 0) return;
    setIsExecuting(true);
    try {
      const res = await apiRequest("POST", "/api/scout/execute-trade", {
        market_name: intent.market,
        side,
        amount,
        edge: intent.edge,
        confidence: intent.confidence,
        source_conversation_id: conversationId,
      });
      const data = await res.json();
      setResult(data);
      onSuccess(data);
      toast({ title: "Trade Executed", description: `${side.toUpperCase()} position opened on "${intent.market}" for $${amount}` });
    } catch (error: any) {
      toast({ title: "Trade Failed", description: error.message || "Could not execute trade", variant: "destructive" });
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="bg-white/[0.04] border border-white/[0.04] w-full max-w-md mx-4 flex flex-col rounded-xl backdrop-blur-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-foreground" />
            <span className="text-xs font-bold text-foreground">Execute Trade</span>
          </div>
          <button data-testid="button-close-trade-panel" onClick={onClose} className="p-1 hover:bg-white/[0.06] transition-colors rounded-lg">
            <X className="w-4 h-4 text-muted-foreground" />
          </button>
        </div>

        {result ? (
          <div className="p-6 space-y-4">
            <div className="flex items-center gap-3 justify-center">
              <div className="w-10 h-10 border-2 border-emerald-500 flex items-center justify-center bg-emerald-500/10">
                <Check className="w-5 h-5 text-emerald-500" />
              </div>
            </div>
            <div className="text-center">
              <div className="text-sm font-bold text-foreground mb-1">Trade Confirmed</div>
              <div className="text-[10px] font-mono text-muted-foreground">ID: {result.trade?.id?.slice(0, 8) || "---"}</div>
            </div>
            <div className="space-y-2 bg-white/[0.04] border border-white/[0.04] p-3 rounded-lg">
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">Market</span>
                <span className="text-foreground font-medium truncate max-w-[60%] text-right">{result.market_name}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">Side</span>
                <span className={cn("font-bold uppercase", result.side === "yes" ? "text-emerald-400" : "text-red-400")}>{result.side}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">Amount</span>
                <span className="text-foreground font-medium font-mono tabular-nums">${result.amount}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">Est. Payout</span>
                <span className="text-emerald-400 font-bold font-mono tabular-nums">${result.est_payout}</span>
              </div>
              {result.edge && (
                <div className="flex justify-between text-[11px]">
                  <span className="text-muted-foreground">Edge</span>
                  <span className="text-foreground font-medium">{result.edge}</span>
                </div>
              )}
            </div>
            <Button
              data-testid="button-trade-done"
              className="w-full bg-foreground text-background hover:bg-foreground/90 text-xs h-9 rounded-lg"
              onClick={onClose}
            >
              Done
            </Button>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            <div className={cn(
              "border p-3 rounded-lg",
              side === "yes" ? "border-emerald-500/30 bg-emerald-500/5" : "border-red-500/30 bg-red-500/5"
            )}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] uppercase font-bold text-foreground">{intentType.replace("_", " ")}</span>
                <span className={cn("text-[10px] font-bold",
                  intent.confidence.toUpperCase() === "HIGH" ? "text-emerald-400" :
                  intent.confidence.toUpperCase() === "MEDIUM" ? "text-yellow-400" : "text-red-400"
                )}>
                  {intent.confidence.toUpperCase()}
                </span>
              </div>
              <div className="text-xs font-medium text-foreground">{intent.market}</div>
              {intent.edge && (
                <div className="text-[10px] text-muted-foreground mt-1">
                  Edge: <span className="text-foreground font-bold">{intent.edge}</span>
                </div>
              )}
              {intent.reasoning && (
                <div className="text-[10px] text-muted-foreground mt-1 italic">{intent.reasoning}</div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>Position Size</span>
                <span>Balance: <span className="text-foreground font-mono tabular-nums">$2,450</span></span>
              </div>
              <div className="bg-white/[0.04] border border-white/[0.04] px-3 py-2.5 flex items-center justify-between rounded-lg">
                <span className="text-sm font-mono text-foreground">$</span>
                <input
                  data-testid="input-trade-amount"
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(Math.max(0, parseInt(e.target.value) || 0))}
                  className="flex-1 bg-transparent text-right text-sm font-mono text-foreground outline-none ml-2"
                />
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[25, 50, 100, 250].map(amt => (
                  <button
                    key={amt}
                    data-testid={`button-quick-amount-${amt}`}
                    onClick={() => setAmount(amt)}
                    className={cn(
                      "py-1.5 text-[10px] font-mono tabular-nums border transition-colors rounded-lg",
                      amount === amt
                        ? "bg-foreground text-background border-foreground"
                        : "bg-white/[0.03] text-muted-foreground border-white/[0.04] hover:bg-white/[0.06] hover:text-foreground"
                    )}
                  >
                    ${amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 bg-white/[0.04] border border-white/[0.04] p-3 rounded-lg">
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">Side</span>
                <span className={cn("font-bold uppercase", side === "yes" ? "text-emerald-400" : "text-red-400")}>{side}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">Est. Payout</span>
                <span className="text-emerald-400 font-bold font-mono tabular-nums">${estPayout.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[11px]">
                <span className="text-muted-foreground">Potential Profit</span>
                <span className="text-emerald-400 font-bold font-mono tabular-nums">+${(estPayout - amount).toFixed(2)}</span>
              </div>
            </div>

            <Button
              data-testid="button-execute-trade"
              className={cn(
                "w-full text-xs h-10 font-bold rounded-lg",
                side === "yes"
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                  : "bg-red-600 hover:bg-red-700 text-white"
              )}
              onClick={handleExecute}
              disabled={isExecuting || amount <= 0}
            >
              {isExecuting ? (
                <><Loader2 className="w-3.5 h-3.5 animate-spin mr-2" /> Executing...</>
              ) : (
                <>{side === "yes" ? "Buy YES" : "Buy NO"} — ${amount}</>
              )}
            </Button>

            <p className="text-[8px] text-center text-muted-foreground">
              Simulated trading. No real funds involved.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function MarketCard({
  data,
  onExecute,
}: {
  data: Record<string, string>;
  onExecute: (intent: TradeIntent) => void;
}) {
  const intentType = (data.type || "").toUpperCase();
  const confidence = (data.confidence || "").toUpperCase();
  const yesPrice = parseFloat(data.yes_price) || 0;
  const noPrice = parseFloat(data.no_price) || 0;
  const [betAmount, setBetAmount] = useState(100);
  const [showBetPanel, setShowBetPanel] = useState<"yes" | "no" | null>(null);
  const { toast } = useToast();
  const [isExecuting, setIsExecuting] = useState(false);

  const isBullish = intentType.includes("YES") || intentType === "BUY";
  const isBearish = intentType.includes("NO") || intentType === "SELL";
  const isAvoid = intentType === "AVOID";

  const signalIcon = isAvoid ? AlertTriangle : isBearish ? ArrowDownRight : isBullish ? ArrowUpRight : Target;
  const SignalIcon = signalIcon;

  const accentColor = isAvoid ? { h: 0, s: 80, l: 60 }
    : isBearish ? { h: 0, s: 70, l: 55 }
    : { h: 160, s: 70, l: 50 };

  const accentHsl = `hsl(${accentColor.h}, ${accentColor.s}%, ${accentColor.l}%)`;
  const accentGlow = `hsl(${accentColor.h}, ${accentColor.s}%, ${accentColor.l}%, 0.15)`;

  const displayYes = yesPrice > 0 ? (yesPrice * 100).toFixed(0) : "—";
  const displayNo = noPrice > 0 ? (noPrice * 100).toFixed(0) : "—";

  const mispricingVerdict = (data.mispricing || "").toUpperCase();
  const tradeType = (data.trade_type || "").replace(/_/g, " ");
  const entryPrice = data.entry_price ? parseFloat(data.entry_price) : null;
  const stopLoss = data.stop_loss || "";
  const exitTargets = data.exit_targets || "";
  const catalysts = data.catalysts || "";

  const handleBet = async (side: "yes" | "no") => {
    if (betAmount <= 0) return;
    setIsExecuting(true);
    try {
      const res = await apiRequest("POST", "/api/scout/execute-trade", {
        market_name: data.market || "",
        side,
        amount: betAmount,
        edge: data.edge || "",
        confidence: data.confidence || "",
        source_conversation_id: null,
      });
      await res.json();
      toast({ title: "Trade Executed", description: `${side.toUpperCase()} position on "${data.market}" for $${betAmount}` });
      onExecute({
        type: side === "yes" ? "BUY_YES" : "BUY_NO",
        market: data.market || "",
        confidence: data.confidence || "",
        edge: data.edge || "",
        reasoning: data.reasoning || "",
      });
      setShowBetPanel(null);
    } catch (error: any) {
      toast({ title: "Trade Failed", description: error.message || "Could not execute", variant: "destructive" });
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div data-testid="market-card" className="my-3 max-w-full rounded-none overflow-hidden relative group" style={{
      background: "rgba(255,255,255,0.02)",
      border: "1px solid rgba(255,255,255,0.06)",
    }}>
      <div className="absolute top-0 left-0 w-full h-[2px]" style={{ background: `linear-gradient(90deg, ${accentHsl}, transparent 80%)` }} />

      <div className="relative z-10">
        <div className="px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2" style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 flex items-center justify-center" style={{
              background: accentGlow,
              border: `1px solid ${accentHsl}40`,
            }}>
              <SignalIcon className="w-3.5 h-3.5" style={{ color: accentHsl }} />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-[0.15em]" style={{ color: accentHsl }}>
                {intentType.replace("_", " ")}
              </span>
              {tradeType && (
                <span className="text-[8px] font-mono uppercase tracking-wider text-foreground/30">{tradeType}</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {data.edge && (
              <div className="flex items-center gap-1 px-2 py-1" style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" }}>
                <Crosshair className="w-2.5 h-2.5 text-foreground/30" />
                <span className="text-[9px] font-mono font-bold" style={{ color: accentHsl }}>{data.edge}</span>
              </div>
            )}
            <div className={cn(
              "text-[9px] font-bold px-2 py-1 font-mono",
              confidence === "HIGH" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
              confidence === "MEDIUM" ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20" :
              "bg-red-500/10 text-red-400 border border-red-500/20"
            )}>
              {confidence}
            </div>
          </div>
        </div>

        <div className="px-3 sm:px-4 py-3">
          <div className="text-[13px] font-semibold text-foreground leading-snug tracking-tight">{data.market}</div>

          {mispricingVerdict && (
            <div className="mt-2 flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full" style={{
                background: mispricingVerdict === "MISPRICED" ? "#10b981" : mispricingVerdict === "GENEROUS" ? "#f59e0b" : "#6b7280",
                boxShadow: mispricingVerdict === "MISPRICED" ? "0 0 6px #10b981" : "none",
              }} />
              <span className="text-[9px] font-mono font-bold uppercase tracking-wider" style={{
                color: mispricingVerdict === "MISPRICED" ? "#10b981" : mispricingVerdict === "GENEROUS" ? "#f59e0b" : "#6b7280",
              }}>
                {mispricingVerdict}
              </span>
            </div>
          )}

          {data.reasoning && (
            <div className="text-[10px] mt-2 leading-relaxed text-foreground/40">{data.reasoning}</div>
          )}
        </div>

        <div className="px-3 sm:px-4 pb-3">
          <div className="flex gap-[1px] mb-3">
            <div className="flex-1 py-2.5 px-3 text-center" style={{
              background: "rgba(16,185,129,0.06)",
              borderLeft: "2px solid rgba(16,185,129,0.3)",
            }}>
              <div className="text-[7px] font-bold uppercase tracking-[0.25em] text-emerald-400/50 mb-1">Yes</div>
              <div className="text-xl font-black text-emerald-400 font-mono tabular-nums leading-none">
                {displayYes}<span className="text-[9px] font-normal text-emerald-400/40 ml-0.5">¢</span>
              </div>
            </div>
            <div className="flex-1 py-2.5 px-3 text-center" style={{
              background: "rgba(239,68,68,0.06)",
              borderLeft: "2px solid rgba(239,68,68,0.3)",
            }}>
              <div className="text-[7px] font-bold uppercase tracking-[0.25em] text-red-400/50 mb-1">No</div>
              <div className="text-xl font-black text-red-400 font-mono tabular-nums leading-none">
                {displayNo}<span className="text-[9px] font-normal text-red-400/40 ml-0.5">¢</span>
              </div>
            </div>
          </div>

          {(entryPrice || stopLoss || exitTargets || catalysts) && (
            <div className="mb-3 space-y-1.5 py-2.5 px-3" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }}>
              {entryPrice && (
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-foreground/30 font-mono">ENTRY</span>
                  <span className="text-foreground font-mono font-bold">{(entryPrice * 100).toFixed(0)}¢</span>
                </div>
              )}
              {exitTargets && (
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-foreground/30 font-mono">EXIT</span>
                  <span className="text-emerald-400/80 font-mono text-[9px]">{exitTargets}</span>
                </div>
              )}
              {stopLoss && (
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-foreground/30 font-mono flex items-center gap-1"><Shield className="w-2.5 h-2.5" />STOP</span>
                  <span className="text-red-400/80 font-mono text-[9px]">{stopLoss}</span>
                </div>
              )}
              {catalysts && (
                <div className="flex items-start justify-between text-[10px] pt-1" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                  <span className="text-foreground/30 font-mono">CATALYSTS</span>
                  <span className="text-foreground/50 font-mono text-[9px] text-right max-w-[70%]">{catalysts}</span>
                </div>
              )}
            </div>
          )}

          {showBetPanel === null ? (
            <div className="flex gap-[1px]">
              <button
                data-testid="button-bet-yes"
                className="flex-1 py-2.5 text-[10px] font-bold uppercase tracking-[0.15em] text-emerald-400 transition-all duration-150 flex items-center justify-center gap-1.5 hover:bg-emerald-500/10 active:scale-[0.98]"
                style={{ background: "rgba(16,185,129,0.05)", borderTop: "1px solid rgba(16,185,129,0.15)" }}
                onClick={() => setShowBetPanel("yes")}
              >
                <ArrowUpRight className="w-3 h-3" /> Buy Yes
              </button>
              <button
                data-testid="button-bet-no"
                className="flex-1 py-2.5 text-[10px] font-bold uppercase tracking-[0.15em] text-red-400 transition-all duration-150 flex items-center justify-center gap-1.5 hover:bg-red-500/10 active:scale-[0.98]"
                style={{ background: "rgba(239,68,68,0.05)", borderTop: "1px solid rgba(239,68,68,0.15)" }}
                onClick={() => setShowBetPanel("no")}
              >
                <ArrowDownRight className="w-3 h-3" /> Buy No
              </button>
            </div>
          ) : (
            <div className="p-3 space-y-2.5" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="flex items-center justify-between">
                <span className={cn("text-[10px] font-bold uppercase tracking-[0.15em] font-mono", showBetPanel === "yes" ? "text-emerald-400" : "text-red-400")}>
                  {showBetPanel === "yes" ? "Buy Yes" : "Buy No"}
                </span>
                <button onClick={() => setShowBetPanel(null)} className="w-5 h-5 flex items-center justify-center text-foreground/20 hover:text-foreground/50 transition-colors">
                  <X className="w-3 h-3" />
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="flex-1 flex items-center px-2.5 py-1.5" style={{ background: "rgba(0,0,0,0.3)", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <span className="text-[10px] font-mono text-foreground/20">$</span>
                  <input
                    data-testid="input-bet-amount"
                    type="number"
                    value={betAmount}
                    onChange={(e) => setBetAmount(Math.max(0, parseInt(e.target.value) || 0))}
                    className="flex-1 bg-transparent text-right text-sm font-mono font-bold text-foreground outline-none ml-1 w-16"
                  />
                </div>
                {[25, 50, 100].map(amt => (
                  <button
                    key={amt}
                    data-testid={`button-quick-bet-${amt}`}
                    onClick={() => setBetAmount(amt)}
                    className={cn(
                      "px-2 py-1.5 text-[9px] font-mono font-bold transition-all",
                      betAmount === amt
                        ? "bg-foreground text-background"
                        : "text-foreground/30 hover:text-foreground/60 border border-white/[0.06] hover:bg-white/[0.04]"
                    )}
                  >
                    ${amt}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between text-[9px] font-mono px-0.5 text-foreground/25">
                <span>EST. PAYOUT</span>
                <span className="text-foreground/60 font-bold">
                  ${showBetPanel === "yes"
                    ? (yesPrice > 0 ? (betAmount / yesPrice).toFixed(2) : "—")
                    : (noPrice > 0 ? (betAmount / noPrice).toFixed(2) : "—")}
                </span>
              </div>
              <button
                data-testid="button-confirm-bet"
                className={cn(
                  "w-full py-2 text-[10px] font-bold uppercase tracking-[0.15em] text-white transition-all duration-150 flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.99]",
                  isExecuting && "opacity-60 cursor-not-allowed"
                )}
                style={{
                  background: showBetPanel === "yes"
                    ? "linear-gradient(90deg, #059669, #10b981)"
                    : "linear-gradient(90deg, #dc2626, #ef4444)",
                }}
                onClick={() => handleBet(showBetPanel)}
                disabled={isExecuting || betAmount <= 0}
              >
                {isExecuting ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                {isExecuting ? "Executing..." : `Confirm — $${betAmount}`}
              </button>
              <p className="text-[7px] text-center font-mono text-foreground/15 uppercase tracking-wider">Simulated trading</p>
            </div>
          )}
        </div>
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
  onExecuteIntent,
}: {
  msg: { role: string; content: string; images?: string[] };
  isStreaming?: boolean;
  onExecuteIntent: (intent: TradeIntent) => void;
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
                <MarketCard key={i} data={part.data} onExecute={onExecuteIntent} />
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

interface ExtractedProposal {
  type: "transfer" | "market" | "captain" | "chip";
  title: string;
  detail: string;
  confidence?: string;
  edge?: string;
  yesPrice?: string;
  noPrice?: string;
  accentColor: string;
}

function extractProposalsFromMessages(messages: Array<{ role: string; content: string }>): ExtractedProposal[] {
  const proposals: ExtractedProposal[] = [];
  const seen = new Set<string>();

  for (const msg of messages) {
    if (msg.role !== "assistant") continue;
    const content = stripThinkingMarkers(msg.content);
    const parsed = parseIntentBlocks(content);

    for (const part of parsed) {
      if (part.type === "intent") {
        const d = part.data;
        const key = d.market || d.type || "";
        if (seen.has(key)) continue;
        seen.add(key);
        const isBullish = (d.type || "").toUpperCase().includes("YES") || (d.type || "").toUpperCase() === "BUY";
        proposals.push({
          type: "market",
          title: d.market || "Unknown Market",
          detail: d.reasoning || "",
          confidence: d.confidence,
          edge: d.edge,
          yesPrice: d.yes_price ? `${(parseFloat(d.yes_price) * 100).toFixed(0)}¢` : undefined,
          noPrice: d.no_price ? `${(parseFloat(d.no_price) * 100).toFixed(0)}¢` : undefined,
          accentColor: isBullish ? "#10b981" : "#ef4444",
        });
      }
    }
  }

  return proposals.slice(-8);
}

function ProposalCardPanel({ proposals, mode, messages }: { proposals: ExtractedProposal[]; mode: string; messages: Array<{ role: string; content: string }> }) {
  const modeColor = mode === "moneyball" ? "#f59e0b" : mode === "coach" ? "#10b981" : "#6366f1";
  const [topPlayers, setTopPlayers] = useState<Array<{ name: string; team: string; form: number; price: number; position: string; points: number }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/fpl/players")
      .then((r) => r.json())
      .then((data) => {
        const raw = Array.isArray(data) ? data : data?.elements || [];
        const posMap: Record<number, string> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };
        const items = raw
          .map((p: any) => ({
            name: p.web_name || p.second_name || "Unknown",
            team: p.team_short_name || `T${p.team}`,
            position: posMap[p.element_type] || "MID",
            form: parseFloat(p.form) || 0,
            price: (p.now_cost || 0) / 10,
            points: p.total_points || 0,
          }))
          .sort((a: any, b: any) => b.form - a.form)
          .slice(0, 10);
        setTopPlayers(items);
      })
      .catch(() => setTopPlayers([]))
      .finally(() => setLoading(false));
  }, []);

  const hasProposals = proposals.length > 0;

  return (
    <div data-testid="panel-proposals" className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-white/[0.04]">
        <FileText className="w-3 h-3" style={{ color: modeColor }} />
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/60">
          {hasProposals ? "Proposals" : "Top Form"}
        </span>
        <span className="ml-auto text-[9px] font-mono px-1.5 py-0.5 rounded" style={{ background: `${modeColor}15`, color: `${modeColor}aa` }}>
          {hasProposals ? proposals.length : topPlayers.length}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {hasProposals ? (
          <div className="p-2 space-y-1.5">
            {proposals.map((proposal, i) => (
              <div
                key={i}
                data-testid={`proposal-card-${i}`}
                className="group relative overflow-hidden transition-all duration-200 hover:bg-white/[0.03]"
                style={{
                  background: "rgba(255,255,255,0.02)",
                  border: "1px solid rgba(255,255,255,0.04)",
                  borderRadius: "0.5rem",
                }}
              >
                <div className="absolute top-0 left-0 w-full h-[2px]" style={{ background: `linear-gradient(90deg, ${proposal.accentColor}60, transparent 70%)` }} />
                <div className="px-3 py-2">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[8px] font-bold uppercase tracking-[0.15em]" style={{ color: `${proposal.accentColor}cc` }}>
                      {proposal.type}
                    </span>
                    {proposal.confidence && (
                      <span className={cn(
                        "text-[7px] font-bold px-1.5 py-0.5 font-mono ml-auto",
                        proposal.confidence.toUpperCase() === "HIGH" ? "text-emerald-400/70 bg-emerald-500/10" :
                        proposal.confidence.toUpperCase() === "MEDIUM" ? "text-yellow-400/70 bg-yellow-500/10" :
                        "text-red-400/70 bg-red-500/10"
                      )}>
                        {proposal.confidence}
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] font-semibold text-white/80 leading-snug truncate">{proposal.title}</p>
                  {(proposal.yesPrice || proposal.edge) && (
                    <div className="flex items-center gap-2 mt-1">
                      {proposal.yesPrice && (
                        <span className="text-[9px] font-mono text-emerald-400/60">{proposal.yesPrice}</span>
                      )}
                      {proposal.edge && (
                        <span className="text-[8px] font-mono text-white/30">{proposal.edge}</span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-4 h-4 animate-spin text-white/20" />
          </div>
        ) : (
          <div className="divide-y divide-white/[0.03]">
            {topPlayers.map((p, i) => (
              <div key={i} className="px-3 py-2 hover:bg-white/[0.02] transition-colors flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-medium text-white/70 truncate">{p.name}</span>
                    <span className="text-[8px] font-mono text-white/20 shrink-0">{p.team}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[8px] font-mono text-white/20">{p.position}</span>
                    <span className="text-[8px] font-mono text-white/20">£{p.price.toFixed(1)}m</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className={cn(
                    "text-[10px] font-mono font-bold tabular-nums",
                    p.form >= 7 ? "text-emerald-400/80" : p.form >= 5 ? "text-yellow-400/80" : "text-white/40"
                  )}>
                    {p.form.toFixed(1)}
                  </div>
                  <div className="text-[8px] font-mono text-white/20">{p.points}pts</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function extractMarketIdsFromMessages(messages: Array<{ role: string; content: string }>, streamingContent: string): string[] {
  const ordered: string[] = [];
  const seen = new Set<string>();
  const assistantMessages = messages.filter(m => m.role === "assistant").map(m => m.content);
  if (streamingContent) assistantMessages.push(streamingContent);

  for (const content of assistantMessages) {
    const idPattern = /\[ID:\s*([a-zA-Z0-9_-]+)\]/g;
    let match;
    while ((match = idPattern.exec(content)) !== null) {
      const id = match[1];
      if (id && id.length >= 10 && !seen.has(id)) {
        seen.add(id);
        ordered.push(id);
      }
    }
  }

  if (ordered.length === 0) {
    for (const content of assistantMessages) {
      const hexPattern = /(?:market_?id|marketId|condition_?id)[:\s="']+([0-9a-fA-Fx]{20,})/gi;
      let match;
      while ((match = hexPattern.exec(content)) !== null) {
        const id = match[1];
        if (id && !seen.has(id)) {
          seen.add(id);
          ordered.push(id);
        }
      }
    }
  }

  return ordered;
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

function ContextMarketPanel({ mode, messages, streamingContent }: { mode: string; messages: Array<{ role: string; content: string }>; streamingContent: string }) {
  const modeColor = mode === "moneyball" ? "#f59e0b" : mode === "coach" ? "#10b981" : "#6366f1";

  const detectedIds = useMemo(() => extractMarketIdsFromMessages(messages, streamingContent), [messages, streamingContent]);
  const activeMarketId = detectedIds.length > 0 ? detectedIds[detectedIds.length - 1] : null;

  const [market, setMarket] = useState<any>(null);
  const [priceHistory, setPriceHistory] = useState<Array<{ t: number; p: number }>>([]);
  const [loading, setLoading] = useState(false);
  const [fallbackMarkets, setFallbackMarkets] = useState<Array<{ id: string; question: string; yesPrice: number; volume: number }>>([]);
  const [fallbackLoading, setFallbackLoading] = useState(true);

  useEffect(() => {
    fetch("/api/markets")
      .then(r => r.json())
      .then(data => {
        const items = (data || []).slice(0, 12).map((m: any) => {
          let yesPrice = 0;
          if (m.outcomePrices) {
            try {
              const prices = typeof m.outcomePrices === "string" ? JSON.parse(m.outcomePrices) : m.outcomePrices;
              yesPrice = parseFloat(prices[0]) || 0;
            } catch { yesPrice = 0; }
          } else if (m.yes_price) {
            yesPrice = m.yes_price;
          }
          return { id: m.id || m.condition_id || "", question: m.question || m.name || "", yesPrice, volume: parseFloat(m.volume) || 0 };
        });
        setFallbackMarkets(items);
      })
      .catch(() => setFallbackMarkets([]))
      .finally(() => setFallbackLoading(false));
  }, []);

  useEffect(() => {
    if (!activeMarketId) { setMarket(null); setPriceHistory([]); return; }
    setLoading(true);
    Promise.all([
      fetch(`/api/markets/${activeMarketId}`).then(r => r.ok ? r.json() : null),
      fetch(`/api/markets/${activeMarketId}/price-history?interval=ALL`).then(r => r.ok ? r.json() : []),
    ]).then(([mData, phData]) => {
      setMarket(mData);
      setPriceHistory(Array.isArray(phData) ? phData : []);
    }).catch(() => { setMarket(null); setPriceHistory([]); })
    .finally(() => setLoading(false));
  }, [activeMarketId]);

  const renderFallbackList = () => (
    <div data-testid="panel-market-context" className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-white/[0.04]">
        <Layers className="w-3 h-3" style={{ color: modeColor }} />
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/60">Markets</span>
        <span className="ml-auto text-[9px] font-mono px-1.5 py-0.5 rounded" style={{ background: `${modeColor}15`, color: `${modeColor}aa` }}>
          {fallbackMarkets.length}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto">
        {fallbackLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-4 h-4 animate-spin text-white/20" />
          </div>
        ) : (
          <div className="divide-y divide-white/[0.03]">
            {fallbackMarkets.map((m) => {
              const pct = m.yesPrice > 1 ? m.yesPrice : m.yesPrice * 100;
              const volStr = m.volume >= 1e6 ? `$${(m.volume / 1e6).toFixed(1)}M` : m.volume >= 1e3 ? `$${(m.volume / 1e3).toFixed(0)}K` : `$${m.volume}`;
              return (
                <div key={m.id} className="px-3 py-2 hover:bg-white/[0.02] transition-colors cursor-pointer">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] text-white/60 leading-tight flex-1 truncate">
                      {m.question.length > 50 ? m.question.slice(0, 50) + "..." : m.question}
                    </span>
                    <span className={cn(
                      "text-[10px] font-mono font-bold shrink-0 tabular-nums",
                      pct >= 50 ? "text-emerald-400/80" : "text-red-400/80"
                    )}>
                      {pct.toFixed(0)}¢
                    </span>
                  </div>
                  <span className="text-[8px] font-mono text-white/15">{volStr} vol</span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  if (!activeMarketId || (!loading && !market)) return renderFallbackList();

  const yesPrice = market?.yes_price || 0;
  const noPrice = market?.no_price || 0;
  const yesPct = yesPrice > 1 ? yesPrice : Math.round(yesPrice * 100);
  const noPct = noPrice > 1 ? noPrice : Math.round(noPrice * 100);
  const volume = parseFloat(market?.volume) || 0;
  const volStr = volume >= 1e6 ? `$${(volume / 1e6).toFixed(1)}M` : volume >= 1e3 ? `$${(volume / 1e3).toFixed(0)}K` : `$${Math.round(volume)}`;
  const rawChange = market?.change_pct;
  const changeVal = typeof rawChange === "number" ? rawChange : parseFloat(String(rawChange || "0").replace('%', '')) || 0;
  const changeStr = `${changeVal > 0 ? "+" : ""}${changeVal.toFixed(1)}%`;

  return (
    <div data-testid="panel-market-context" className="flex flex-col h-full">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-white/[0.04]">
        <Layers className="w-3 h-3" style={{ color: modeColor }} />
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-white/60">Market</span>
        <span className="ml-auto text-[8px] font-mono text-white/20">Auto-detected</span>
      </div>

      {loading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-4 h-4 animate-spin text-white/20" />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto">
          <div className="px-3 pt-3 pb-2">
            <div className="text-[11px] font-semibold text-white/80 leading-tight">{market.event_title || market.name}</div>
            {market.event_title && market.name !== market.event_title && (
              <div className="text-[9px] text-white/30 mt-0.5">{market.name}</div>
            )}
          </div>

          <div className="px-3 pb-2 flex items-end gap-3">
            <div>
              <div className="text-[9px] text-white/25 uppercase">Yes</div>
              <div className={cn("text-lg font-bold font-mono tabular-nums", yesPct >= 50 ? "text-emerald-400" : "text-white/70")}>{yesPct}¢</div>
            </div>
            <div>
              <div className="text-[9px] text-white/25 uppercase">No</div>
              <div className="text-sm font-mono tabular-nums text-white/40">{noPct}¢</div>
            </div>
            <div className="ml-auto text-right">
              <div className={cn("text-[10px] font-mono font-bold", changeVal > 0 ? "text-emerald-400/70" : changeVal < 0 ? "text-red-400/70" : "text-white/30")}>
                {changeStr}
              </div>
              <div className="text-[8px] font-mono text-white/15">{volStr} vol</div>
            </div>
          </div>

          <div className="px-1">
            <MarketMiniChart priceHistory={priceHistory} color={yesPct >= 50 ? "#10b981" : "#ef4444"} />
          </div>

          <div className="px-3 pt-2 flex items-center justify-between text-[8px] font-mono text-white/15">
            <span>ALL</span>
            <span>{priceHistory.length} data points</span>
          </div>

          {market.description && (
            <div className="px-3 pt-3 pb-2 border-t border-white/[0.04] mt-2">
              <div className="text-[9px] text-white/25 uppercase mb-1">Description</div>
              <div className="text-[9px] text-white/40 leading-relaxed line-clamp-4">{market.description}</div>
            </div>
          )}

          <div className="px-3 py-2 border-t border-white/[0.04]">
            <a
              href={`https://polymarket.com/event/${market.event_slug || market.condition_id || activeMarketId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-[9px] font-mono text-indigo-400/60 hover:text-indigo-400 transition-colors"
              data-testid="link-trade-polymarket"
            >
              <ExternalLink className="w-3 h-3" />
              Trade on Polymarket
            </a>
          </div>

          {detectedIds.length > 1 && (
            <div className="px-3 py-2 border-t border-white/[0.04]">
              <div className="text-[8px] text-white/20 mb-1">{detectedIds.length - 1} other market{detectedIds.length > 2 ? "s" : ""} mentioned</div>
            </div>
          )}
        </div>
      )}
    </div>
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
  const [tradeIntent, setTradeIntent] = useState<TradeIntent | null>(null);
  const [pendingImages, setPendingImages] = useState<Array<{ data: string; mediaType: string; preview: string }>>([]);
  const [mode, setMode] = useState<"scout" | "moneyball" | "coach">("scout");
  const [selectedAgent, setSelectedAgent] = useState<AgentConfig | null>(null);
  const [dataPanelCollapsed, setDataPanelCollapsed] = useState(false);
  const [mobileDataOpen, setMobileDataOpen] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(true);

  const extractedProposals = useMemo(() => extractProposalsFromMessages(localMessages), [localMessages]);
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

  const handleExecuteIntent = useCallback((intent: TradeIntent) => {
    setTradeIntent(intent);
  }, []);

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
        <div className="hidden md:flex">
          <DataPanel
            collapsed={dataPanelCollapsed}
            onToggle={() => setDataPanelCollapsed(!dataPanelCollapsed)}
          />
        </div>

        {mobileDataOpen && (
          <div className="fixed inset-0 z-40 md:hidden">
            <div className="absolute inset-0 bg-black/60" onClick={() => setMobileDataOpen(false)} />
            <div className="absolute left-0 top-0 bottom-0 w-72 bg-background border-r border-white/[0.06] z-50 animate-in slide-in-from-left duration-200">
              <DataPanel collapsed={false} onToggle={() => setMobileDataOpen(false)} />
            </div>
          </div>
        )}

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
              {mode === "scout" ? (
                <Radar className="w-4 h-4 text-foreground" />
              ) : mode === "coach" ? (
                <Megaphone className="w-4 h-4 text-emerald-400" />
              ) : (
                <FlaskConical className="w-4 h-4 text-amber-400" />
              )}
              <span className="font-bold text-sm text-foreground hidden lg:inline">
                {mode === "scout" ? "Intelligence" : mode === "coach" ? "Coach" : "Moneyball"}
              </span>
              <div
                data-testid="toggle-mode"
                className="flex items-center h-6 rounded-full p-0.5 cursor-pointer transition-all duration-300 border"
                style={{
                  background: mode === "moneyball"
                    ? "linear-gradient(135deg, rgba(245,158,11,0.2), rgba(217,119,6,0.15))"
                    : mode === "coach"
                    ? "linear-gradient(135deg, rgba(16,185,129,0.2), rgba(5,150,105,0.15))"
                    : "rgba(255,255,255,0.04)",
                  borderColor: mode === "moneyball" ? "rgba(245,158,11,0.3)" : mode === "coach" ? "rgba(16,185,129,0.3)" : "rgba(255,255,255,0.06)",
                }}
              >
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
                data-testid="btn-mobile-data"
                onClick={() => setMobileDataOpen(true)}
                className="md:hidden w-6 h-6 flex items-center justify-center rounded-lg hover:bg-white/[0.06] transition-colors text-white/30 hover:text-white/60"
                title="Open data panel"
              >
                <BarChart3 className="w-3.5 h-3.5" />
              </button>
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
            style={{ background: mode === "moneyball"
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
                      {mode === "moneyball" ? (
                        <>Where's the<br />edge?</>
                      ) : mode === "coach" ? (
                        <>Read the<br />game</>
                      ) : (
                        <>What do you want<br />to know?</>
                      )}
                    </h1>
                    {mode === "moneyball" ? (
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
                      const gradients = mode === "moneyball" ? moneyballGradients : mode === "coach" ? coachGradients : scoutGradients;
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
                      const glows = mode === "moneyball" ? moneyballGlows : mode === "coach" ? coachGlows : scoutGlows;
                      const accents = mode === "moneyball"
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
              <MessageBubble key={i} msg={msg} onExecuteIntent={handleExecuteIntent} />
            ))}

            {isStreaming && streamingContent && (
              <MessageBubble msg={{ role: "assistant", content: streamingContent }} isStreaming onExecuteIntent={handleExecuteIntent} />
            )}

            {isStreaming && !streamingContent && (
              <div className="flex gap-3 mb-4">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-white/[0.04] bg-white/[0.04]">
                  <Bot className="w-4 h-4 text-foreground" />
                </div>
                <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  {mode === "moneyball" ? "Running quantitative analysis..." : mode === "coach" ? "Reading the game..." : "Analyzing data..."}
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
                  placeholder={pendingImages.length > 0 ? "Describe what you'd like to discuss about this screenshot..." : mode === "moneyball" ? "Ask about EV, Kelly sizing, correlations, Monte Carlo projections..." : mode === "coach" ? "Ask about momentum, form shifts, tactical matchups, squad balance..." : "Ask about players, markets, or paste/upload a screenshot..."}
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

          {rightPanelOpen && (
            <div className="hidden lg:flex flex-col w-[320px] border-l border-white/[0.04] shrink-0" data-testid="context-panels">
              <div className="flex-1 border-b border-white/[0.04] overflow-hidden">
                <ProposalCardPanel proposals={extractedProposals} mode={mode} messages={localMessages} />
              </div>
              <div className="flex-1 overflow-hidden">
                <ContextMarketPanel mode={mode} messages={localMessages} streamingContent={streamingContent} />
              </div>
            </div>
          )}
          </div>
        </div>
      </div>

      {tradeIntent && (
        <TradePanel
          intent={tradeIntent}
          conversationId={null}
          onClose={() => setTradeIntent(null)}
          onSuccess={(result) => {
            setLocalMessages(prev => [...prev, {
              role: "assistant",
              content: `Trade executed: **${result.side.toUpperCase()}** on "${result.market_name}" for **$${result.amount}**. Est. payout: **$${result.est_payout}**. Position tracked in Portfolio.`
            }]);
          }}
        />
      )}
    </TerminalLayout>
  );
}
