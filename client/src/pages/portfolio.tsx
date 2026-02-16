import React, { useMemo } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  Wallet,
  TrendingUp,
  BarChart3,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRight,
  Loader2,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import type { Trade, Market } from "@shared/schema";

function formatCurrency(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1000) return `$${(value / 1000).toFixed(1)}k`;
  return `$${value.toFixed(2)}`;
}

function formatDate(date: string | Date): string {
  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  subValue,
  positive,
  testId,
}: {
  icon: React.ElementType;
  label: string;
  value: string;
  subValue?: string;
  positive?: boolean | null;
  testId: string;
}) {
  return (
    <div
      className="border border-white/[0.08] p-5 rounded-xl flex flex-col gap-2"
      style={{ background: "linear-gradient(145deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))" }}
      data-testid={testId}
    >
      <div className="flex items-center justify-between">
        <span className="text-[10px] text-white/40">
          {label}
        </span>
        <Icon className="w-4 h-4 text-muted-foreground" />
      </div>
      <div className="text-xl font-bold font-mono tabular-nums text-foreground">{value}</div>
      {subValue && (
        <span
          className={`text-xs font-mono tabular-nums ${
            positive === true
              ? "text-green-500"
              : positive === false
                ? "text-red-500"
                : "text-muted-foreground"
          }`}
        >
          {positive === true && "▲ "}
          {positive === false && "▼ "}
          {subValue}
        </span>
      )}
    </div>
  );
}

function EquityCurveTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="border border-white/[0.08] rounded-lg backdrop-blur-md p-2 text-xs"
      style={{ background: "rgba(10,10,15,0.9)" }}
    >
      <p className="text-muted-foreground">{label}</p>
      <p className="text-foreground font-bold font-mono tabular-nums">
        P&L: {formatCurrency(payload[0].value)}
      </p>
    </div>
  );
}

export default function Portfolio() {
  const { data: trades = [], isLoading: tradesLoading } = useQuery<Trade[]>({
    queryKey: ["/api/trades"],
  });

  const { data: markets = [], isLoading: marketsLoading } = useQuery<Market[]>({
    queryKey: ["/api/markets"],
  });

  const marketMap = useMemo(() => {
    const map = new Map<string, Market>();
    markets.forEach((m) => map.set(m.id, m));
    return map;
  }, [markets]);

  const { totalTrades, totalPnL, portfolioValue, positionsMap, equityCurve } =
    useMemo(() => {
      if (!trades.length)
        return {
          totalTrades: 0,
          totalPnL: 0,
          portfolioValue: 0,
          positionsMap: new Map<
            string,
            {
              market_id: string;
              side: string;
              shares: number;
              avgPrice: number;
              totalCost: number;
            }
          >(),
          equityCurve: [] as { date: string; pnl: number }[],
        };

      const posMap = new Map<
        string,
        {
          market_id: string;
          side: string;
          shares: number;
          avgPrice: number;
          totalCost: number;
        }
      >();

      const sortedTrades = [...trades].sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      );

      let cumPnL = 0;
      const curve: { date: string; pnl: number }[] = [];

      sortedTrades.forEach((trade) => {
        const key = `${trade.market_id}-${trade.side}`;
        const existing = posMap.get(key);
        if (existing) {
          const newShares = existing.shares + trade.amount;
          const newCost = existing.totalCost + trade.total;
          posMap.set(key, {
            market_id: trade.market_id,
            side: trade.side,
            shares: newShares,
            avgPrice: newCost / newShares,
            totalCost: newCost,
          });
        } else {
          posMap.set(key, {
            market_id: trade.market_id,
            side: trade.side,
            shares: trade.amount,
            avgPrice: trade.price,
            totalCost: trade.total,
          });
        }

        const market = marketMap.get(trade.market_id);
        if (market) {
          const currentPrice =
            trade.side === "yes" ? market.yes_price : market.no_price;
          const tradePnL = (currentPrice - trade.price) * trade.amount;
          cumPnL += tradePnL;
        }

        curve.push({
          date: formatDate(trade.created_at),
          pnl: parseFloat(cumPnL.toFixed(2)),
        });
      });

      let portValue = 0;
      let totalPnLCalc = 0;
      posMap.forEach((pos) => {
        const market = marketMap.get(pos.market_id);
        if (market) {
          const currentPrice =
            pos.side === "yes" ? market.yes_price : market.no_price;
          const currentVal = currentPrice * pos.shares;
          portValue += currentVal;
          totalPnLCalc += currentVal - pos.totalCost;
        }
      });

      return {
        totalTrades: trades.length,
        totalPnL: totalPnLCalc,
        portfolioValue: portValue,
        positionsMap: posMap,
        equityCurve: curve,
      };
    }, [trades, marketMap]);

  const positions = useMemo(() => {
    return Array.from(positionsMap.entries()).map(([key, pos]) => {
      const market = marketMap.get(pos.market_id);
      const currentPrice = market
        ? pos.side === "yes"
          ? market.yes_price
          : market.no_price
        : 0;
      const currentValue = currentPrice * pos.shares;
      const pnl = currentValue - pos.totalCost;
      return {
        key,
        marketName: market?.name || pos.market_id,
        side: pos.side,
        shares: pos.shares,
        avgPrice: pos.avgPrice,
        currentValue,
        pnl,
      };
    });
  }, [positionsMap, marketMap]);

  const isLoading = tradesLoading || marketsLoading;
  const isEmpty = !isLoading && trades.length === 0;

  if (isLoading) {
    return (
      <TerminalLayout>
        <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden transition-colors duration-300">
          <div className="h-12 border-b border-white/[0.06] flex items-center px-6 bg-background shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-1.5 bg-white/[0.03] border border-white/[0.06] rounded-lg">
                <Wallet className="w-4 h-4 text-foreground" />
              </div>
              <h1 className="text-sm font-semibold text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                Portfolio
              </h1>
            </div>
          </div>
          <div
            className="flex-1 flex items-center justify-center"
            data-testid="loading-portfolio"
          >
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        </div>
      </TerminalLayout>
    );
  }

  if (isEmpty) {
    return (
      <TerminalLayout>
        <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden transition-colors duration-300">
          <div className="h-12 border-b border-white/[0.06] flex items-center px-6 bg-background shrink-0">
            <div className="flex items-center gap-3">
              <div className="p-1.5 bg-white/[0.03] border border-white/[0.06] rounded-lg">
                <Wallet className="w-4 h-4 text-foreground" />
              </div>
              <h1 className="text-sm font-semibold text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                Portfolio
              </h1>
            </div>
          </div>
          <div className="flex-1 flex items-center justify-center p-6">
            <div
              className="border border-white/[0.08] p-8 text-center max-w-md rounded-xl"
              style={{ background: "linear-gradient(145deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))" }}
              data-testid="empty-portfolio"
            >
              <div className="p-4 border border-white/[0.06] bg-white/[0.03] inline-block mb-4 rounded-lg">
                <Activity className="w-8 h-8 text-muted-foreground" />
              </div>
              <h2 className="text-lg font-bold text-foreground mb-2" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                No Trade Activity Yet
              </h2>
              <p className="text-sm text-muted-foreground leading-relaxed mb-6">
                Your portfolio will populate once you start trading. Use Scout
                AI to discover edge and execute trades on prediction markets.
              </p>
              <Link href="/markets" data-testid="link-markets-cta">
                <span className="inline-flex items-center gap-2 px-4 py-2 bg-foreground text-background text-xs font-bold cursor-pointer hover:bg-foreground/90 transition-colors rounded-lg">
                  Browse Markets <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </TerminalLayout>
    );
  }

  const sortedTradesDesc = [...trades].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
  );

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden transition-colors duration-300">
        <div className="h-12 border-b border-white/[0.06] flex items-center justify-between px-6 bg-background shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-white/[0.03] border border-white/[0.06] rounded-lg">
              <Wallet className="w-4 h-4 text-foreground" />
            </div>
            <h1 className="text-sm font-semibold text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
              Portfolio
            </h1>
          </div>
          <span className="text-[10px] text-white/40">
            Live
          </span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 custom-scrollbar space-y-6">
          <div
            className="grid grid-cols-2 lg:grid-cols-4 gap-3"
            data-testid="summary-cards"
          >
            <SummaryCard
              icon={BarChart3}
              label="Total Trades"
              value={totalTrades.toString()}
              testId="card-total-trades"
            />
            <SummaryCard
              icon={Activity}
              label="Active Positions"
              value={positions.length.toString()}
              testId="card-active-positions"
            />
            <SummaryCard
              icon={Wallet}
              label="Portfolio Value"
              value={formatCurrency(portfolioValue)}
              testId="card-portfolio-value"
            />
            <SummaryCard
              icon={TrendingUp}
              label="P&L"
              value={formatCurrency(totalPnL)}
              subValue={
                portfolioValue > 0
                  ? `${((totalPnL / portfolioValue) * 100).toFixed(1)}%`
                  : "0%"
              }
              positive={totalPnL > 0 ? true : totalPnL < 0 ? false : null}
              testId="card-pnl"
            />
          </div>

          {equityCurve.length > 1 && (
            <div
              className="border border-white/[0.08] p-5 rounded-xl"
              style={{ background: "linear-gradient(145deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))" }}
              data-testid="equity-curve"
            >
              <h2 className="text-xs text-white/40 mb-4">
                Equity Curve — Cumulative P&L
              </h2>
              <div className="h-48 sm:h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={equityCurve}>
                    <defs>
                      <linearGradient
                        id="pnlGradient"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="5%"
                          stopColor={totalPnL >= 0 ? "#22c55e" : "#ef4444"}
                          stopOpacity={0.3}
                        />
                        <stop
                          offset="95%"
                          stopColor={totalPnL >= 0 ? "#22c55e" : "#ef4444"}
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="hsl(var(--border))"
                      opacity={0.3}
                    />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                      axisLine={{ stroke: "hsl(var(--border))" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                      axisLine={{ stroke: "hsl(var(--border))" }}
                      tickLine={false}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <Tooltip content={<EquityCurveTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="pnl"
                      stroke={totalPnL >= 0 ? "#22c55e" : "#ef4444"}
                      strokeWidth={2}
                      fill="url(#pnlGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {positions.length > 0 && (
            <div
              className="border border-white/[0.08] rounded-xl overflow-hidden"
              style={{ background: "linear-gradient(145deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))" }}
              data-testid="positions-table"
            >
              <div className="px-5 py-3 border-b border-white/[0.06]">
                <h2 className="text-xs text-white/40">
                  Open Positions
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-white/[0.06] text-white/40">
                      <th className="text-left px-4 py-2">
                        Market
                      </th>
                      <th className="text-left px-4 py-2">
                        Side
                      </th>
                      <th className="text-right px-4 py-2">
                        Shares
                      </th>
                      <th className="text-right px-4 py-2">
                        Avg Price
                      </th>
                      <th className="text-right px-4 py-2">
                        Value
                      </th>
                      <th className="text-right px-4 py-2">
                        P&L
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map((pos, i) => (
                      <tr
                        key={pos.key}
                        className="border-b border-white/[0.06] hover:bg-white/[0.06] transition-colors"
                        data-testid={`row-position-${i}`}
                      >
                        <td className="px-4 py-2.5 text-foreground max-w-[200px] truncate">
                          {pos.marketName}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`uppercase font-bold ${pos.side === "yes" ? "text-green-500" : "text-red-500"}`}
                          >
                            {pos.side}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right text-foreground font-mono tabular-nums">
                          {pos.shares}
                        </td>
                        <td className="px-4 py-2.5 text-right text-foreground font-mono tabular-nums">
                          ${pos.avgPrice.toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-foreground font-mono tabular-nums">
                          {formatCurrency(pos.currentValue)}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <span
                            className={`inline-flex items-center gap-1 font-mono tabular-nums ${pos.pnl >= 0 ? "text-green-500" : "text-red-500"}`}
                          >
                            {pos.pnl >= 0 ? (
                              <ArrowUpRight className="w-3 h-3" />
                            ) : (
                              <ArrowDownRight className="w-3 h-3" />
                            )}
                            {formatCurrency(pos.pnl)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div
            className="border border-white/[0.08] rounded-xl overflow-hidden"
            style={{ background: "linear-gradient(145deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))" }}
            data-testid="trades-table"
          >
            <div className="px-5 py-3 border-b border-white/[0.06]">
              <h2 className="text-xs text-white/40">
                Trade History
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/[0.06] text-white/40">
                    <th className="text-left px-4 py-2">
                      Market
                    </th>
                    <th className="text-left px-4 py-2">
                      Side
                    </th>
                    <th className="text-right px-4 py-2">
                      Price
                    </th>
                    <th className="text-right px-4 py-2">
                      Amount
                    </th>
                    <th className="text-right px-4 py-2">
                      Total
                    </th>
                    <th className="text-right px-4 py-2">
                      Date
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedTradesDesc.map((trade, i) => {
                    const market = marketMap.get(trade.market_id);
                    return (
                      <tr
                        key={trade.id}
                        className="border-b border-white/[0.06] hover:bg-white/[0.06] transition-colors"
                        data-testid={`row-trade-${i}`}
                      >
                        <td className="px-4 py-2.5 text-foreground max-w-[200px] truncate">
                          {market?.name || trade.market_id}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`uppercase font-bold ${trade.side === "yes" ? "text-green-500" : "text-red-500"}`}
                          >
                            {trade.side}
                          </span>
                        </td>
                        <td className="px-4 py-2.5 text-right text-foreground font-mono tabular-nums">
                          ${trade.price.toFixed(2)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-foreground font-mono tabular-nums">
                          {trade.amount}
                        </td>
                        <td className="px-4 py-2.5 text-right text-foreground font-mono tabular-nums">
                          {formatCurrency(trade.total)}
                        </td>
                        <td className="px-4 py-2.5 text-right text-muted-foreground font-mono tabular-nums">
                          {formatDate(trade.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </TerminalLayout>
  );
}
