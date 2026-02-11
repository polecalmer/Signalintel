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
  Check,
  ArrowRight,
  TrendingUp,
  ExternalLink,
  ImagePlus,
  BarChart3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts";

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
        className="bg-background border border-border w-full max-w-md mx-4 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-foreground" />
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">Execute Trade</span>
          </div>
          <button data-testid="button-close-trade-panel" onClick={onClose} className="p-1 hover:bg-secondary transition-colors">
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
            <div className="space-y-2 bg-secondary/30 border border-border p-3">
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-muted-foreground">Market</span>
                <span className="text-foreground font-medium truncate max-w-[60%] text-right">{result.market_name}</span>
              </div>
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-muted-foreground">Side</span>
                <span className={cn("font-bold uppercase", result.side === "yes" ? "text-emerald-400" : "text-red-400")}>{result.side}</span>
              </div>
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-muted-foreground">Amount</span>
                <span className="text-foreground font-medium">${result.amount}</span>
              </div>
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-muted-foreground">Est. Payout</span>
                <span className="text-emerald-400 font-bold">${result.est_payout}</span>
              </div>
              {result.edge && (
                <div className="flex justify-between text-[11px] font-mono">
                  <span className="text-muted-foreground">Edge</span>
                  <span className="text-foreground font-medium">{result.edge}</span>
                </div>
              )}
            </div>
            <Button
              data-testid="button-trade-done"
              className="w-full bg-foreground text-background hover:bg-foreground/90 font-mono uppercase text-xs h-9"
              onClick={onClose}
            >
              Done
            </Button>
          </div>
        ) : (
          <div className="p-4 space-y-4">
            <div className={cn(
              "border p-3",
              side === "yes" ? "border-emerald-500/30 bg-emerald-500/5" : "border-red-500/30 bg-red-500/5"
            )}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] font-mono uppercase font-bold text-foreground">{intentType.replace("_", " ")}</span>
                <span className={cn("text-[10px] font-mono font-bold",
                  intent.confidence.toUpperCase() === "HIGH" ? "text-emerald-400" :
                  intent.confidence.toUpperCase() === "MEDIUM" ? "text-yellow-400" : "text-red-400"
                )}>
                  {intent.confidence.toUpperCase()}
                </span>
              </div>
              <div className="text-xs font-medium text-foreground">{intent.market}</div>
              {intent.edge && (
                <div className="text-[10px] font-mono text-muted-foreground mt-1">
                  Edge: <span className="text-foreground font-bold">{intent.edge}</span>
                </div>
              )}
              {intent.reasoning && (
                <div className="text-[10px] text-muted-foreground mt-1 italic">{intent.reasoning}</div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex justify-between text-[11px] font-mono text-muted-foreground">
                <span className="uppercase">Position Size</span>
                <span>Balance: <span className="text-foreground">$2,450</span></span>
              </div>
              <div className="bg-background border border-border px-3 py-2.5 flex items-center justify-between">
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
                      "py-1.5 text-[10px] font-mono border transition-colors",
                      amount === amt
                        ? "bg-foreground text-background border-foreground"
                        : "bg-background text-muted-foreground border-border hover:bg-secondary hover:text-foreground"
                    )}
                  >
                    ${amt}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 bg-secondary/30 border border-border p-3">
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-muted-foreground">Side</span>
                <span className={cn("font-bold uppercase", side === "yes" ? "text-emerald-400" : "text-red-400")}>{side}</span>
              </div>
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-muted-foreground">Est. Payout</span>
                <span className="text-emerald-400 font-bold">${estPayout.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-[11px] font-mono">
                <span className="text-muted-foreground">Potential Profit</span>
                <span className="text-emerald-400 font-bold">+${(estPayout - amount).toFixed(2)}</span>
              </div>
            </div>

            <Button
              data-testid="button-execute-trade"
              className={cn(
                "w-full font-mono uppercase text-xs h-10 font-bold",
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

            <p className="text-[8px] text-center text-muted-foreground font-mono">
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
  const marketId = data.market_id || "";
  const yesPrice = parseFloat(data.yes_price) || 0;
  const noPrice = parseFloat(data.no_price) || 0;
  const [priceHistory, setPriceHistory] = useState<Array<{ t: number; p: number }>>([]);
  const [loadingChart, setLoadingChart] = useState(false);
  const [betAmount, setBetAmount] = useState(100);
  const [showBetPanel, setShowBetPanel] = useState<"yes" | "no" | null>(null);
  const { toast } = useToast();
  const [isExecuting, setIsExecuting] = useState(false);

  useEffect(() => {
    if (!marketId) return;
    setLoadingChart(true);
    fetch(`/api/markets/${marketId}/price-history?interval=1W`)
      .then(r => r.json())
      .then(d => { if (Array.isArray(d)) setPriceHistory(d); })
      .catch(() => {})
      .finally(() => setLoadingChart(false));
  }, [marketId]);

  const confColors: Record<string, string> = {
    HIGH: "text-emerald-400",
    MEDIUM: "text-yellow-400",
    LOW: "text-red-400",
  };

  const chartData = priceHistory.map(p => ({ t: p.t, price: Math.round(p.p * 100) }));
  const lastPrice = chartData.length > 0 ? chartData[chartData.length - 1].price : 0;
  const firstPrice = chartData.length > 0 ? chartData[0].price : 0;
  const priceUp = lastPrice >= firstPrice;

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
      const result = await res.json();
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
    <div data-testid="market-card" className="border border-border bg-background my-3 overflow-hidden">
      <div className="px-3 py-2 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-3.5 h-3.5 text-foreground" />
          <span className="text-[10px] font-mono uppercase font-bold text-foreground tracking-wider">{intentType.replace("_", " ")}</span>
        </div>
        <div className="flex items-center gap-2">
          {data.edge && (
            <span className="text-[9px] font-mono text-muted-foreground">
              Edge: <span className="text-foreground font-bold">{data.edge}</span>
            </span>
          )}
          <span className={cn("text-[9px] font-mono font-bold px-1.5 py-0.5 border border-current/20", confColors[confidence] || "text-muted-foreground")}>
            {confidence}
          </span>
        </div>
      </div>

      <div className="px-3 pt-2 pb-1">
        <div className="text-xs font-medium text-foreground leading-tight">{data.market}</div>
        {data.reasoning && (
          <div className="text-[10px] text-muted-foreground mt-1 font-mono italic">{data.reasoning}</div>
        )}
      </div>

      {(chartData.length > 2 || loadingChart) && (
        <div className="px-3 py-1">
          {loadingChart ? (
            <div className="h-[60px] flex items-center justify-center">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="h-[60px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id={`mcGrad-${marketId}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={priceUp ? "#10b981" : "#ef4444"} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={priceUp ? "#10b981" : "#ef4444"} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <YAxis domain={["dataMin - 2", "dataMax + 2"]} hide />
                  <Area
                    type="monotone"
                    dataKey="price"
                    stroke={priceUp ? "#10b981" : "#ef4444"}
                    strokeWidth={1.5}
                    fill={`url(#mcGrad-${marketId})`}
                    dot={false}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      <div className="px-3 pb-2">
        <div className="flex items-center gap-2 mb-2">
          <div className="flex-1 text-center py-1 border border-border bg-secondary/30">
            <div className="text-[8px] font-mono text-muted-foreground uppercase">YES</div>
            <div className="text-sm font-mono font-bold text-emerald-400">
              {yesPrice > 0 ? `${(yesPrice * 100).toFixed(0)}¢` : `${lastPrice || "—"}¢`}
            </div>
          </div>
          <div className="flex-1 text-center py-1 border border-border bg-secondary/30">
            <div className="text-[8px] font-mono text-muted-foreground uppercase">NO</div>
            <div className="text-sm font-mono font-bold text-red-400">
              {noPrice > 0 ? `${(noPrice * 100).toFixed(0)}¢` : `${100 - (lastPrice || 0) || "—"}¢`}
            </div>
          </div>
        </div>

        {showBetPanel === null ? (
          <div className="flex gap-1.5">
            <button
              data-testid="button-bet-yes"
              className="flex-1 py-2 text-[10px] font-mono uppercase font-bold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors flex items-center justify-center gap-1.5"
              onClick={() => setShowBetPanel("yes")}
            >
              <TrendingUp className="w-3 h-3" /> Bet YES
            </button>
            <button
              data-testid="button-bet-no"
              className="flex-1 py-2 text-[10px] font-mono uppercase font-bold bg-red-600 hover:bg-red-700 text-white transition-colors flex items-center justify-center gap-1.5"
              onClick={() => setShowBetPanel("no")}
            >
              <TrendingUp className="w-3 h-3 rotate-180" /> Bet NO
            </button>
          </div>
        ) : (
          <div className="border border-border p-2 space-y-2">
            <div className="flex items-center justify-between">
              <span className={cn("text-[10px] font-mono uppercase font-bold", showBetPanel === "yes" ? "text-emerald-400" : "text-red-400")}>
                {showBetPanel === "yes" ? "BUY YES" : "BUY NO"}
              </span>
              <button onClick={() => setShowBetPanel(null)} className="text-muted-foreground hover:text-foreground">
                <X className="w-3 h-3" />
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="flex-1 flex items-center bg-background border border-border px-2 py-1">
                <span className="text-[10px] font-mono text-muted-foreground">$</span>
                <input
                  data-testid="input-bet-amount"
                  type="number"
                  value={betAmount}
                  onChange={(e) => setBetAmount(Math.max(0, parseInt(e.target.value) || 0))}
                  className="flex-1 bg-transparent text-right text-[11px] font-mono text-foreground outline-none ml-1 w-16"
                />
              </div>
              {[25, 50, 100].map(amt => (
                <button
                  key={amt}
                  data-testid={`button-quick-bet-${amt}`}
                  onClick={() => setBetAmount(amt)}
                  className={cn(
                    "px-2 py-1 text-[9px] font-mono border transition-colors",
                    betAmount === amt
                      ? "bg-foreground text-background border-foreground"
                      : "bg-background text-muted-foreground border-border hover:bg-secondary"
                  )}
                >
                  ${amt}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between text-[9px] font-mono text-muted-foreground">
              <span>Est. payout</span>
              <span className="text-foreground font-bold">
                ${showBetPanel === "yes"
                  ? (yesPrice > 0 ? (betAmount / yesPrice).toFixed(2) : "—")
                  : (noPrice > 0 ? (betAmount / noPrice).toFixed(2) : "—")}
              </span>
            </div>
            <button
              data-testid="button-confirm-bet"
              className={cn(
                "w-full py-1.5 text-[10px] font-mono uppercase font-bold text-white transition-colors flex items-center justify-center gap-1.5",
                showBetPanel === "yes" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-600 hover:bg-red-700"
              )}
              onClick={() => handleBet(showBetPanel)}
              disabled={isExecuting || betAmount <= 0}
            >
              {isExecuting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
              {isExecuting ? "Executing..." : `Confirm ${showBetPanel.toUpperCase()} — $${betAmount}`}
            </button>
            <p className="text-[7px] text-center text-muted-foreground font-mono">Simulated trading. No real funds.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function renderMarkdown(text: string) {
  const lines = text.split("\n");
  const elements: React.ReactNode[] = [];
  let inList = false;
  let listItems: string[] = [];

  const flushList = () => {
    if (listItems.length > 0) {
      elements.push(
        <ul key={`list-${elements.length}`} className="list-disc list-inside space-y-0.5 my-1">
          {listItems.map((item, i) => (
            <li key={i} className="text-xs text-foreground/90">{item}</li>
          ))}
        </ul>
      );
      listItems = [];
      inList = false;
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const bulletMatch = line.match(/^[\s]*[-*]\s+(.*)/);
    const headerMatch = line.match(/^(#{1,3})\s+(.*)/);
    const boldLine = line.replace(/\*\*(.*?)\*\*/g, "<<BOLD>>$1<<ENDBOLD>>");

    if (bulletMatch) {
      inList = true;
      listItems.push(bulletMatch[1]);
      continue;
    }

    flushList();

    if (headerMatch) {
      const level = headerMatch[1].length;
      const cls = level === 1 ? "text-sm font-bold" : level === 2 ? "text-xs font-bold uppercase tracking-wide" : "text-xs font-semibold";
      elements.push(
        <div key={i} className={cn(cls, "text-foreground mt-3 mb-1 font-mono flex items-center gap-2")}>
          <div className="w-1 h-3 bg-foreground" />
          {headerMatch[2]}
        </div>
      );
    } else if (line.trim() === "") {
      elements.push(<div key={i} className="h-2" />);
    } else {
      const parts = boldLine.split(/(<<BOLD>>.*?<<ENDBOLD>>)/);
      elements.push(
        <p key={i} className="text-xs text-foreground/90 leading-relaxed">
          {parts.map((part, j) => {
            if (part.startsWith("<<BOLD>>")) {
              return <strong key={j} className="text-foreground font-semibold">{part.replace("<<BOLD>>", "").replace("<<ENDBOLD>>", "")}</strong>;
            }
            return part;
          })}
        </p>
      );
    }
  }
  flushList();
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
    <div className="flex flex-wrap gap-1.5 mt-3 pt-3 border-t border-border/30">
      {actions.map((action, i) => (
        <a
          key={i}
          href={action.url}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={`scout-fpl-action-${i}`}
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-[9px] font-mono uppercase tracking-wider transition-all cursor-pointer group",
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
  const parsed = parseIntentBlocks(msg.content);

  return (
    <div data-testid={`message-${msg.role}`} className={cn("flex gap-3 mb-4", msg.role === "user" ? "flex-row-reverse" : "")}>
      <div className={cn(
        "w-7 h-7 flex items-center justify-center shrink-0 border border-border",
        msg.role === "assistant" ? "bg-secondary text-foreground" : "bg-foreground text-background"
      )}>
        {msg.role === "assistant" ? <Bot className="w-4 h-4" /> : <span className="text-[9px] font-mono font-bold">YOU</span>}
      </div>

      <div className={cn("flex-1 max-w-[85%]", msg.role === "user" ? "text-right" : "")}>
        {msg.role === "user" ? (
          <div className="bg-secondary border border-border text-xs p-3 inline-block text-left text-foreground">
            {msg.images && msg.images.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-2">
                {msg.images.map((src, i) => (
                  <img key={i} src={src} alt="Screenshot" className="max-w-[200px] max-h-[150px] border border-border object-contain" />
                ))}
              </div>
            )}
            {msg.content}
          </div>
        ) : (
          <div className="space-y-0.5">
            {parsed.map((part, i) =>
              part.type === "intent" ? (
                <MarketCard key={i} data={part.data} onExecute={onExecuteIntent} />
              ) : (
                <div key={i}>{renderMarkdown(part.content)}</div>
              )
            )}
            {isStreaming && (
              <span className="inline-block w-2 h-4 bg-foreground animate-pulse ml-0.5" />
            )}
            {!isStreaming && msg.role === "assistant" && (
              <FplScoutActionCards content={msg.content} />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function Scout() {
  const { toast } = useToast();
  const [input, setInput] = useState("");
  const [streamingContent, setStreamingContent] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [localMessages, setLocalMessages] = useState<Array<{ role: string; content: string; images?: string[] }>>([]);
  const [tradeIntent, setTradeIntent] = useState<TradeIntent | null>(null);
  const [pendingImages, setPendingImages] = useState<Array<{ data: string; mediaType: string; preview: string }>>([]);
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
      const storedTeamId = localStorage.getItem("bespoke-fpl-team-id");
      const response = await fetch("/api/scout/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          teamId: storedTeamId || undefined,
          images: imagePayload.length > 0 ? imagePayload : undefined,
          history: historyForServer,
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
            setLocalMessages(prev => [...prev, { role: "assistant", content: fullText }]);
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
              setLocalMessages(prev => [...prev, { role: "assistant", content: json.text }]);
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
  }, [isStreaming, localMessages, pendingImages]);

  const handleExecuteIntent = useCallback((intent: TradeIntent) => {
    setTradeIntent(intent);
  }, []);

  const quickPrompts = [
    "Which prediction markets have edge right now?",
    "Compare Salah vs Palmer for the next 3 gameweeks",
    "Best differentials under 10% ownership to target?",
    "Build me a wildcard team for the next 5 GWs",
  ];

  return (
    <TerminalLayout>
      <div className="flex h-full overflow-hidden bg-background">
        <div className="flex-1 flex flex-col min-w-0">
          <div className="h-10 border-b border-border flex items-center px-4 justify-between">
            <div className="flex items-center gap-2">
              <Radar className="w-4 h-4 text-foreground" />
              <span className="font-bold text-sm text-foreground">Scout AI</span>
              <span className="text-[9px] font-mono text-muted-foreground border border-border px-1.5 py-0.5">CLAUDE</span>
            </div>
            <div className="flex items-center gap-2">
              {localMessages.length > 0 && (
                <Button
                  data-testid="button-new-chat"
                  size="sm"
                  variant="ghost"
                  className="h-6 px-2 text-[9px] font-mono text-muted-foreground hover:text-foreground"
                  onClick={() => { setLocalMessages([]); setStreamingContent(""); }}
                >
                  <Plus className="w-3 h-3 mr-1" /> NEW
                </Button>
              )}
              <div className="flex items-center gap-1 text-[9px] font-mono text-muted-foreground">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                LIVE DATA
              </div>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {localMessages.length === 0 && !isStreaming && (
              <div className="flex flex-col items-center justify-center h-full max-w-lg mx-auto">
                <div className="w-12 h-12 border border-border flex items-center justify-center mb-4 bg-secondary">
                  <Bot className="w-6 h-6 text-foreground" />
                </div>
                <h2 className="text-sm font-bold text-foreground mb-1">Scout AI Terminal</h2>
                <p className="text-[11px] text-muted-foreground text-center mb-4 font-mono leading-relaxed">
                  FPL analysis + prediction market intelligence. Ask about players, fixtures, markets, or express trading intent to get actionable trade cards.
                </p>
                {!localStorage.getItem("bespoke-fpl-team-id") && (
                  <div className="border border-amber-500/30 bg-amber-500/5 px-3 py-2 mb-4 text-center">
                    <p className="text-[10px] font-mono text-amber-400/90">
                      Login on Terminal to get personalised analysis on your team and mini-leagues, and your unique FPL style
                    </p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2 w-full">
                  {quickPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      data-testid={`quick-prompt-${i}`}
                      className="text-left p-2.5 border border-border hover:bg-secondary/50 transition-colors text-[10px] text-muted-foreground hover:text-foreground"
                      onClick={() => sendMessage(prompt)}
                    >
                      <MessageSquare className="w-3 h-3 mb-1 text-foreground" />
                      {prompt}
                    </button>
                  ))}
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
                <div className="w-7 h-7 flex items-center justify-center shrink-0 border border-border bg-secondary">
                  <Bot className="w-4 h-4 text-foreground" />
                </div>
                <div className="flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  Analyzing data...
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 border-t border-border">
            <div className="max-w-3xl mx-auto">
              {pendingImages.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-2 p-2 border border-border bg-secondary/20">
                  {pendingImages.map((img, i) => (
                    <div key={i} className="relative group">
                      <img src={img.preview} alt="Upload" className="h-16 w-auto border border-border object-contain" />
                      <button
                        data-testid={`button-remove-image-${i}`}
                        className="absolute -top-1 -right-1 w-4 h-4 bg-background border border-border flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:border-red-500 hover:text-white"
                        onClick={() => setPendingImages(prev => prev.filter((_, j) => j !== i))}
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ))}
                  <span className="text-[9px] font-mono text-muted-foreground self-end pb-1">{pendingImages.length} screenshot{pendingImages.length > 1 ? "s" : ""}</span>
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
                  className="w-full bg-background border border-border py-2.5 pl-10 pr-10 text-xs text-foreground outline-none focus:border-foreground transition-colors placeholder:text-muted-foreground/50 font-mono"
                  placeholder={pendingImages.length > 0 ? "Describe what you'd like to discuss about this screenshot..." : "Ask about players, markets, or paste/upload a screenshot..."}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(input); } }}
                  onPaste={handlePaste}
                  disabled={isStreaming}
                />
                <button
                  data-testid="button-upload-image"
                  className="absolute left-1.5 top-1.5 p-1.5 transition-colors text-muted-foreground hover:text-foreground"
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload FPL screenshot"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                </button>
                <button
                  data-testid="button-send-message"
                  className={cn(
                    "absolute right-1.5 top-1.5 p-1.5 transition-colors border",
                    (input.trim() || pendingImages.length > 0) && !isStreaming
                      ? "bg-foreground text-background border-foreground hover:opacity-80"
                      : "bg-secondary text-muted-foreground border-border cursor-not-allowed"
                  )}
                  onClick={() => sendMessage(input)}
                  disabled={(!input.trim() && pendingImages.length === 0) || isStreaming}
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <div className="text-[9px] text-center text-muted-foreground mt-1.5 font-mono">
              Powered by live FPL data + Polymarket odds. Upload screenshots or paste images to discuss transfers.
            </div>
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
