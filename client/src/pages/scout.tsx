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
  Lock,
  FlaskConical,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Area, AreaChart, ResponsiveContainer, YAxis } from "recharts";
import { useUserProfile } from "@/hooks/use-user-profile";
import { TeamIdModal } from "@/components/TeamIdModal";
import { PromptPaywall } from "@/components/PromptPaywall";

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

  const displayYes = yesPrice > 0 ? (yesPrice * 100).toFixed(0) : (lastPrice || "—");
  const displayNo = noPrice > 0 ? (noPrice * 100).toFixed(0) : (100 - (lastPrice || 0) || "—");
  const pctChange = chartData.length > 1 ? lastPrice - firstPrice : 0;

  return (
    <div data-testid="market-card" className="my-3 rounded-xl overflow-hidden relative group max-w-full" style={{
      background: "linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)",
      backdropFilter: "blur(20px)",
      border: "1px solid rgba(255,255,255,0.08)",
      boxShadow: "0 4px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)",
    }}>
      <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" style={{
        background: "linear-gradient(135deg, rgba(16,185,129,0.04) 0%, rgba(59,130,246,0.04) 50%, rgba(168,85,247,0.04) 100%)",
      }} />

      <div className="relative z-10">
        <div className="px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2" style={{ borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-6 h-6 rounded-lg flex items-center justify-center" style={{
              background: intentType.includes("YES") ? "linear-gradient(135deg, rgba(16,185,129,0.2), rgba(16,185,129,0.05))" :
                          intentType.includes("NO") ? "linear-gradient(135deg, rgba(239,68,68,0.2), rgba(239,68,68,0.05))" :
                          "linear-gradient(135deg, rgba(59,130,246,0.2), rgba(59,130,246,0.05))",
              border: "1px solid rgba(255,255,255,0.1)",
            }}>
              <BarChart3 className="w-3 h-3 text-foreground/80" />
            </div>
            <span className="text-[10px] font-semibold uppercase text-foreground/70 tracking-[0.15em]">{intentType.replace("_", " ")}</span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {data.edge && (
              <span className="text-[10px] font-mono hidden sm:inline" style={{ color: "rgba(255,255,255,0.4)" }}>
                Edge <span className="text-emerald-400 font-bold">{data.edge}</span>
              </span>
            )}
            <span className={cn(
              "text-[9px] font-bold px-2 py-0.5 rounded-full",
              confidence === "HIGH" ? "bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30" :
              confidence === "MEDIUM" ? "bg-yellow-500/15 text-yellow-400 ring-1 ring-yellow-500/30" :
              "bg-red-500/15 text-red-400 ring-1 ring-red-500/30"
            )}>
              {confidence}
            </span>
          </div>
        </div>

        <div className="px-4 pt-3 pb-1.5">
          <div className="text-[13px] font-semibold text-foreground/90 leading-snug tracking-tight">{data.market}</div>
          {data.reasoning && (
            <div className="text-[10px] mt-1.5 leading-relaxed" style={{ color: "rgba(255,255,255,0.35)" }}>{data.reasoning}</div>
          )}
        </div>

        {(chartData.length > 2 || loadingChart) && (
          <div className="px-4 pt-1 pb-0.5">
            {loadingChart ? (
              <div className="h-[56px] flex items-center justify-center">
                <Loader2 className="w-4 h-4 animate-spin text-foreground/20" />
              </div>
            ) : (
              <div className="h-[56px] relative">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id={`mcGrad-${marketId}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={priceUp ? "#10b981" : "#ef4444"} stopOpacity={0.25} />
                        <stop offset="100%" stopColor={priceUp ? "#10b981" : "#ef4444"} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <YAxis domain={["dataMin - 2", "dataMax + 2"]} hide />
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke={priceUp ? "#34d399" : "#f87171"}
                      strokeWidth={2}
                      fill={`url(#mcGrad-${marketId})`}
                      dot={false}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
                {pctChange !== 0 && (
                  <div className={cn("absolute top-0 right-0 text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md", priceUp ? "text-emerald-400 bg-emerald-500/10" : "text-red-400 bg-red-500/10")}>
                    {priceUp ? "+" : ""}{pctChange}¢
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <div className="px-4 pb-3 pt-1.5">
          <div className="flex items-stretch gap-2 mb-2.5">
            <div className="flex-1 rounded-lg py-2 px-3 text-center relative overflow-hidden" style={{
              background: "linear-gradient(135deg, rgba(16,185,129,0.08) 0%, rgba(16,185,129,0.02) 100%)",
              border: "1px solid rgba(16,185,129,0.15)",
            }}>
              <div className="text-[8px] font-semibold uppercase tracking-[0.2em] text-emerald-400/60 mb-0.5">Yes</div>
              <div className="text-lg font-bold text-emerald-400 font-mono tabular-nums leading-none">
                {displayYes}<span className="text-[10px] font-normal text-emerald-400/50 ml-0.5">¢</span>
              </div>
            </div>
            <div className="flex-1 rounded-lg py-2 px-3 text-center relative overflow-hidden" style={{
              background: "linear-gradient(135deg, rgba(239,68,68,0.08) 0%, rgba(239,68,68,0.02) 100%)",
              border: "1px solid rgba(239,68,68,0.15)",
            }}>
              <div className="text-[8px] font-semibold uppercase tracking-[0.2em] text-red-400/60 mb-0.5">No</div>
              <div className="text-lg font-bold text-red-400 font-mono tabular-nums leading-none">
                {displayNo}<span className="text-[10px] font-normal text-red-400/50 ml-0.5">¢</span>
              </div>
            </div>
          </div>

          {showBetPanel === null ? (
            <div className="flex gap-2">
              <button
                data-testid="button-bet-yes"
                className="flex-1 py-2.5 rounded-lg text-[11px] font-semibold uppercase tracking-wider text-white transition-all duration-200 flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-emerald-500/20 hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: "linear-gradient(135deg, #059669, #10b981)" }}
                onClick={() => setShowBetPanel("yes")}
              >
                <TrendingUp className="w-3.5 h-3.5" /> Bet Yes
              </button>
              <button
                data-testid="button-bet-no"
                className="flex-1 py-2.5 rounded-lg text-[11px] font-semibold uppercase tracking-wider text-white transition-all duration-200 flex items-center justify-center gap-2 hover:shadow-lg hover:shadow-red-500/20 hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: "linear-gradient(135deg, #dc2626, #ef4444)" }}
                onClick={() => setShowBetPanel("no")}
              >
                <TrendingUp className="w-3.5 h-3.5 rotate-180" /> Bet No
              </button>
            </div>
          ) : (
            <div className="rounded-lg p-3 space-y-2.5" style={{
              background: "rgba(255,255,255,0.02)",
              border: "1px solid rgba(255,255,255,0.08)",
            }}>
              <div className="flex items-center justify-between">
                <span className={cn("text-[11px] font-bold uppercase tracking-wider", showBetPanel === "yes" ? "text-emerald-400" : "text-red-400")}>
                  {showBetPanel === "yes" ? "Buy Yes" : "Buy No"}
                </span>
                <button onClick={() => setShowBetPanel(null)} className="w-5 h-5 rounded-full flex items-center justify-center text-foreground/30 hover:text-foreground/60 hover:bg-white/5 transition-all">
                  <X className="w-3 h-3" />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center rounded-lg px-3 py-1.5" style={{
                  background: "rgba(0,0,0,0.3)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}>
                  <span className="text-[11px] font-mono text-foreground/30">$</span>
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
                      "px-2.5 py-1.5 text-[10px] font-mono font-bold rounded-md transition-all duration-150",
                      betAmount === amt
                        ? "bg-foreground/90 text-background shadow-md"
                        : "text-foreground/40 hover:text-foreground/70 hover:bg-white/5"
                    )}
                    style={betAmount !== amt ? { border: "1px solid rgba(255,255,255,0.08)" } : undefined}
                  >
                    ${amt}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between text-[10px] px-1" style={{ color: "rgba(255,255,255,0.35)" }}>
                <span>Est. payout</span>
                <span className="text-foreground/80 font-bold">
                  ${showBetPanel === "yes"
                    ? (yesPrice > 0 ? (betAmount / yesPrice).toFixed(2) : "—")
                    : (noPrice > 0 ? (betAmount / noPrice).toFixed(2) : "—")}
                </span>
              </div>
              <button
                data-testid="button-confirm-bet"
                className={cn(
                  "w-full py-2 rounded-lg text-[11px] font-bold uppercase tracking-wider text-white transition-all duration-200 flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99]",
                  isExecuting && "opacity-70 cursor-not-allowed"
                )}
                style={{
                  background: showBetPanel === "yes"
                    ? "linear-gradient(135deg, #059669, #10b981)"
                    : "linear-gradient(135deg, #dc2626, #ef4444)",
                  boxShadow: showBetPanel === "yes"
                    ? "0 4px 16px rgba(16,185,129,0.25)"
                    : "0 4px 16px rgba(239,68,68,0.25)",
                }}
                onClick={() => handleBet(showBetPanel)}
                disabled={isExecuting || betAmount <= 0}
              >
                {isExecuting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                {isExecuting ? "Executing..." : `Confirm ${showBetPanel === "yes" ? "Yes" : "No"} — $${betAmount}`}
              </button>
              <p className="text-[8px] text-center" style={{ color: "rgba(255,255,255,0.2)" }}>Simulated trading. No real funds.</p>
            </div>
          )}
        </div>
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
      const cls = level === 1 ? "text-sm font-bold" : level === 2 ? "text-xs font-bold" : "text-xs font-semibold";
      elements.push(
        <div key={i} className={cn(cls, "text-foreground mt-3 mb-1 flex items-center gap-2")}>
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
  const parsed = parseIntentBlocks(msg.content);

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
  const [mode, setMode] = useState<"scout" | "moneyball">("scout");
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

    if (!canPrompt) {
      toast({
        title: "Prompt limit reached",
        description: "Upgrade to Premium for unlimited Intelligence access.",
        variant: "destructive",
      });
      return;
    }

    try {
      await incrementPrompt();
    } catch {
      toast({
        title: "Prompt limit reached",
        description: "Upgrade to Premium for unlimited Intelligence access.",
        variant: "destructive",
      });
      return;
    }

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

  useEffect(() => {
    if (mode === "moneyball") {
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

  if (promptStatus && !canPrompt) {
    return (
      <TerminalLayout>
        <PromptPaywall
          promptCount={promptStatus.promptCount}
          limit={promptStatus.limit}
        />
      </TerminalLayout>
    );
  }

  return (
    <TerminalLayout>
      <div className="flex h-full overflow-hidden bg-background">
        <div className="flex-1 flex flex-col min-w-0">
          <div className="h-10 border-b border-white/[0.04] flex items-center px-4 justify-between">
            <div className="flex items-center gap-2">
              {mode === "scout" ? (
                <Radar className="w-4 h-4 text-foreground" />
              ) : (
                <FlaskConical className="w-4 h-4 text-amber-400" />
              )}
              <span className="font-bold text-sm text-foreground">
                {mode === "scout" ? "Intelligence" : "Moneyball"}
              </span>
              <div
                data-testid="toggle-moneyball-mode"
                className="flex items-center h-6 rounded-full p-0.5 cursor-pointer transition-all duration-300 border"
                style={{
                  background: mode === "moneyball"
                    ? "linear-gradient(135deg, rgba(245,158,11,0.2), rgba(217,119,6,0.15))"
                    : "rgba(255,255,255,0.04)",
                  borderColor: mode === "moneyball" ? "rgba(245,158,11,0.3)" : "rgba(255,255,255,0.06)",
                }}
                onClick={() => {
                  setMode(prev => prev === "scout" ? "moneyball" : "scout");
                  setLocalMessages([]);
                  setStreamingContent("");
                  setPromptsKey(k => k + 1);
                }}
              >
                <div className={cn(
                  "px-2 py-0.5 text-[9px] font-bold rounded-full transition-all duration-200",
                  mode === "scout" ? "bg-foreground text-background" : "text-muted-foreground"
                )}>
                  SCOUT
                </div>
                <div className={cn(
                  "px-2 py-0.5 text-[9px] font-bold rounded-full transition-all duration-200",
                  mode === "moneyball" ? "bg-amber-500 text-black" : "text-muted-foreground"
                )}>
                  QUANT
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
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

          <div
            className="flex-1 overflow-y-auto p-3 sm:p-4"
            style={{ background: mode === "moneyball"
              ? "radial-gradient(ellipse 80% 60% at 50% 30%, rgba(245,158,11,0.10) 0%, transparent 60%), radial-gradient(ellipse 60% 50% at 20% 80%, rgba(217,119,6,0.06) 0%, transparent 60%), radial-gradient(ellipse 50% 40% at 80% 50%, rgba(234,179,8,0.05) 0%, transparent 60%)"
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
                      ) : (
                        <>What do you want<br />to know?</>
                      )}
                    </h1>
                    {mode === "moneyball" ? (
                      <p className="text-amber-400/50" style={{ fontFamily: "system-ui, -apple-system, sans-serif", fontSize: "0.875rem", marginTop: "1.5rem" }}>
                        Quantitative analysis mode — EV calculations, Kelly sizing, Monte Carlo projections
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
                      const gradients = mode === "moneyball" ? moneyballGradients : scoutGradients;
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
                      const glows = mode === "moneyball" ? moneyballGlows : scoutGlows;
                      const accents = mode === "moneyball"
                        ? ["#f59e0b", "#d97706", "#eab308", "#fbbf24"]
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
                  {mode === "moneyball" ? "Running quantitative analysis..." : "Analyzing data..."}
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
                  placeholder={pendingImages.length > 0 ? "Describe what you'd like to discuss about this screenshot..." : mode === "moneyball" ? "Ask about EV, Kelly sizing, correlations, Monte Carlo projections..." : "Ask about players, markets, or paste/upload a screenshot..."}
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
