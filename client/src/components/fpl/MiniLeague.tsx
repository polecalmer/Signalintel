import React, { useState } from "react";
import { TrendingUp, TrendingDown, Minus, Crown, BarChart3, List } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";

const LEAGUE_DATA = [
  { rank: 1, name: "Slot Machine", manager: "Arne Slot", gw: 82, total: 1450, change: "up", exposure: "Haaland (C)", color: "#10b981" },
  { rank: 2, name: "Pep Roulette", manager: "Pep G.", gw: 65, total: 1442, change: "down", exposure: "Foden", color: "#3b82f6" },
  { rank: 3, name: "Arteta Ball", manager: "Mikel A.", gw: 78, total: 1435, change: "up", exposure: "Saka", color: "#f59e0b" },
  { rank: 4, name: "Ange Ball", manager: "Ange P.", gw: 95, total: 1420, change: "up", exposure: "Son (C)", color: "#8b5cf6" },
  { rank: 5, name: "Ten Hag's Eras", manager: "Erik tH", gw: 42, total: 1380, change: "down", exposure: "Onana", color: "#f43f5e" },
  { rank: 6, name: "Dyche Ball", manager: "Sean D.", gw: 55, total: 1350, change: "same", exposure: "Pickford", color: "#6b7280" },
];

function generateWinProbabilities() {
  const currentGW = 24;
  const teams = LEAGUE_DATA;
  const totalPoints = teams.map(t => t.total);
  const maxTotal = Math.max(...totalPoints);
  const gwData: Record<string, any>[] = [];

  const runningTotals = teams.map(() => 0);
  const avgPPG = teams.map(t => t.total / currentGW);

  for (let gw = 1; gw <= currentGW; gw++) {
    teams.forEach((team, idx) => {
      const base = avgPPG[idx];
      const variance = (Math.sin(gw * (idx + 1) * 0.7) * 0.3 + Math.cos(gw * 0.5 + idx) * 0.2) * base;
      runningTotals[idx] += base + variance;
    });

    const maxRunning = Math.max(...runningTotals);
    const minRunning = Math.min(...runningTotals);
    const range = maxRunning - minRunning || 1;
    const remainingGWs = 38 - gw;

    const rawProbs = teams.map((_, idx) => {
      const pointsAboveMin = runningTotals[idx] - minRunning;
      const normalized = pointsAboveMin / range;
      const momentum = gw > 1 ? (runningTotals[idx] / gw) : avgPPG[idx];
      const momentumFactor = momentum / (Math.max(...runningTotals.map((r, i) => r / gw)) || 1);
      const decayFactor = Math.max(0.2, 1 - (remainingGWs / 38) * 0.6);
      return Math.pow(normalized * 0.6 + momentumFactor * 0.4, 1 + decayFactor);
    });

    const totalProb = rawProbs.reduce((a, b) => a + b, 0) || 1;

    const entry: Record<string, any> = { gw: `GW${gw}` };
    teams.forEach((team, idx) => {
      entry[team.name] = parseFloat(((rawProbs[idx] / totalProb) * 100).toFixed(1));
    });
    gwData.push(entry);
  }

  return gwData;
}

const probData = generateWinProbabilities();

export function MiniLeague() {
  const [view, setView] = useState<"table" | "chart">("table");

  return (
    <div className="flex flex-col h-full bg-background border-t border-border overflow-hidden">
      <div className="p-3 border-b border-border bg-background flex justify-between items-center">
        <h2 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 font-serif text-foreground">
          <Crown className="w-3 h-3 text-foreground" /> BESPOKE INVITATIONAL
        </h2>
        <div className="flex items-center border border-border">
          <button
            data-testid="button-mini-league-table"
            className={cn("px-2 py-1 text-[10px] font-mono uppercase flex items-center gap-1 transition-colors", view === "table" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
            onClick={() => setView("table")}
          >
            <List className="w-3 h-3" />
            Table
          </button>
          <button
            data-testid="button-mini-league-chart"
            className={cn("px-2 py-1 text-[10px] font-mono uppercase flex items-center gap-1 transition-colors", view === "chart" ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
            onClick={() => setView("chart")}
          >
            <BarChart3 className="w-3 h-3" />
            Chart
          </button>
        </div>
      </div>

      {view === "table" ? (
        <>
          <div className="grid grid-cols-12 gap-2 px-3 py-2 border-b border-border bg-secondary/10 text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
            <div className="col-span-1 text-center">Rk</div>
            <div className="col-span-4">Team</div>
            <div className="col-span-2 text-right">GW</div>
            <div className="col-span-2 text-right">Tot</div>
            <div className="col-span-3 text-right">Win %</div>
          </div>

          <ScrollArea className="flex-1 custom-scrollbar bg-background">
            {LEAGUE_DATA.map((team) => {
              const latestProb = probData[probData.length - 1]?.[team.name] || 0;
              return (
                <div key={team.rank} data-testid={`row-mini-league-${team.rank}`} className={cn(
                  "grid grid-cols-12 gap-2 px-3 py-2.5 border-b border-border items-center hover:bg-secondary/5 transition-colors cursor-pointer group",
                  team.name === "Arteta Ball" && "bg-secondary/5"
                )}>
                  <div className="col-span-1 flex flex-col items-center justify-center">
                    <span className={cn("text-xs font-mono font-bold", team.rank === 1 ? "text-foreground" : "text-muted-foreground")}>{team.rank}</span>
                    <div className="mt-0.5">
                      {team.change === 'up' && <TrendingUp className="w-2 h-2 text-emerald-600" />}
                      {team.change === 'down' && <TrendingDown className="w-2 h-2 text-rose-600" />}
                      {team.change === 'same' && <Minus className="w-2 h-2 text-muted-foreground" />}
                    </div>
                  </div>

                  <div className="col-span-4 flex flex-col overflow-hidden">
                    <span className="text-xs font-bold text-foreground truncate group-hover:text-primary transition-colors font-serif">{team.name}</span>
                    <span className="text-[9px] text-muted-foreground truncate font-mono uppercase">{team.manager}</span>
                  </div>

                  <div className="col-span-2 text-right font-mono text-xs text-foreground/80">
                    {team.gw}
                  </div>

                  <div className="col-span-2 text-right font-mono text-xs font-bold text-foreground">
                    {team.total}
                  </div>

                  <div className="col-span-3 text-right flex justify-end items-center gap-1.5">
                    <div className="w-12 h-1.5 bg-secondary/30 overflow-hidden">
                      <div className="h-full" style={{ width: `${latestProb}%`, backgroundColor: team.color }} />
                    </div>
                    <span className="text-[10px] font-mono font-bold tabular-nums" style={{ color: team.color }}>
                      {latestProb}%
                    </span>
                  </div>
                </div>
              );
            })}
          </ScrollArea>
        </>
      ) : (
        <div className="flex-1 flex flex-col min-h-0">
          <div className="px-3 py-2 border-b border-border bg-secondary/10 flex items-center justify-between">
            <span className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">Win Probability by Gameweek</span>
            <div className="flex items-center gap-3 flex-wrap">
              {LEAGUE_DATA.map((team) => (
                <div key={team.name} className="flex items-center gap-1">
                  <div className="w-2 h-2" style={{ backgroundColor: team.color }} />
                  <span className="text-[9px] font-mono text-muted-foreground">{team.name.split(' ')[0]}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="flex-1 p-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={probData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} opacity={0.4} />
                <XAxis
                  dataKey="gw"
                  tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))', fontFamily: 'var(--font-mono)' }}
                  axisLine={{ stroke: 'hsl(var(--border))' }}
                  tickLine={false}
                  interval={3}
                  height={25}
                />
                <YAxis
                  domain={[0, 60]}
                  tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))', fontFamily: 'var(--font-mono)' }}
                  axisLine={false}
                  tickLine={false}
                  width={35}
                  tickFormatter={(value) => `${value}%`}
                />
                <Tooltip
                  contentStyle={{
                    background: 'hsl(var(--background))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '0px',
                    fontSize: '10px',
                    fontFamily: 'var(--font-mono)',
                    padding: '8px'
                  }}
                  labelStyle={{ fontWeight: 'bold', marginBottom: '4px' }}
                  formatter={(value: number, name: string) => [`${value}%`, name]}
                />
                {LEAGUE_DATA.map((team) => (
                  <Line
                    key={team.name}
                    type="monotone"
                    dataKey={team.name}
                    stroke={team.color}
                    strokeWidth={1.5}
                    dot={false}
                    name={team.name}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
