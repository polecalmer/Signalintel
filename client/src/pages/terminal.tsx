import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Pitch } from "@/components/fpl/Pitch";
import { IntelligenceFeed } from "@/components/fpl/IntelligenceFeed";
import { MiniLeague } from "@/components/fpl/MiniLeague";
import { Button } from "@/components/ui/button";
import { 
  Users, 
  LogOut,
  Loader2,
  AlertTriangle
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const TEAM_ID_KEY = "bespoke-fpl-team-id";

function computeAutoSubs(starters: any[], bench: any[]): Set<number> {
  const comingOn = new Set<number>();
  if (!starters.length || !bench.length) return comingOn;

  const startersMut = starters.map(s => ({ ...s }));
  const benchMut = bench.map(b => ({ ...b }));

  const didntPlay = startersMut.filter(s => s.fixture_finished && s.minutes === 0);
  if (didntPlay.length === 0) return comingOn;

  const posMap: Record<string, string> = { GKP: "GKP", DEF: "DEF", MID: "MID", FWD: "FWD" };
  const countPos = (players: any[]) => {
    const counts: Record<string, number> = { GKP: 0, DEF: 0, MID: 0, FWD: 0 };
    players.forEach(p => { counts[posMap[p.element_type] || p.element_type] = (counts[posMap[p.element_type] || p.element_type] || 0) + 1; });
    return counts;
  };

  const activeStarters = startersMut.filter(s => !(s.fixture_finished && s.minutes === 0));
  const usedBench = new Set<number>();

  for (const missing of didntPlay) {
    const missingPos = posMap[missing.element_type] || missing.element_type;

    if (missingPos === "GKP") {
      const gkSub = benchMut.find(b => (posMap[b.element_type] || b.element_type) === "GKP" && b.minutes > 0 && !usedBench.has(b.element));
      if (gkSub) {
        comingOn.add(gkSub.element);
        usedBench.add(gkSub.element);
        activeStarters.push(gkSub);
      }
      continue;
    }

    const benchOutfield = benchMut.filter(b => (posMap[b.element_type] || b.element_type) !== "GKP" && !usedBench.has(b.element));

    for (const sub of benchOutfield) {
      if (sub.minutes === 0 && sub.has_played) continue;
      if (!sub.has_played) continue;

      const testActive = [...activeStarters, sub];
      const counts = countPos(testActive);
      if (counts.DEF >= 3 && counts.MID >= 2 && counts.FWD >= 1) {
        comingOn.add(sub.element);
        usedBench.add(sub.element);
        activeStarters.push(sub);
        break;
      }
    }
  }

  return comingOn;
}


function TeamIdGate({ onLogin }: { onLogin: (id: number) => void }) {
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseInt(inputValue.trim());
    if (isNaN(id) || id < 1) {
      setError("Please enter a valid FPL Team ID (a number).");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/fpl/team/${id}`);
      if (!res.ok) {
        const data = await res.json();
        setError(data.message || "Team not found. Check your ID and try again.");
        setLoading(false);
        return;
      }
      localStorage.setItem(TEAM_ID_KEY, id.toString());
      onLogin(id);
    } catch {
      setError("Failed to connect. Please try again.");
    }
    setLoading(false);
  };

  return (
    <TerminalLayout>
      <div className="flex items-center justify-center h-full bg-background">
        <div className="w-full max-w-md p-8 border border-border bg-background">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold font-serif text-foreground mb-2">BESPOKE TERMINAL</h1>
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">FPL Analytics Dashboard</p>
          </div>
          
          <div className="border border-border p-6 mb-6">
            <div className="text-[10px] font-mono uppercase text-muted-foreground mb-4 tracking-wider">Enter your FPL Team ID to continue</div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-mono uppercase text-muted-foreground mb-1.5 block">Team ID</label>
                <input
                  data-testid="input-team-id"
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="e.g. 1234567"
                  className="w-full bg-background border border-border px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-foreground transition-colors"
                  autoFocus
                />
              </div>
              {error && (
                <div className="flex items-center gap-2 text-destructive text-xs font-mono">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  {error}
                </div>
              )}
              <Button
                data-testid="button-login"
                type="submit"
                disabled={loading}
                className="w-full bg-foreground text-background hover:bg-foreground/90 font-bold h-10 rounded-none text-sm font-mono uppercase"
              >
                {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Connecting...</> : "Connect"}
              </Button>
            </form>
          </div>

          <div className="text-[10px] font-mono text-muted-foreground text-center space-y-1">
            <p>Find your Team ID in the FPL app URL:</p>
            <p className="text-foreground">fantasy.premierleague.com/entry/<span className="text-primary">YOUR_ID</span>/event/25</p>
          </div>
        </div>
      </div>
    </TerminalLayout>
  );
}

function formatRankShort(rank: number): string {
  if (rank >= 1000000) return (rank / 1000000).toFixed(1) + "M";
  if (rank >= 1000) return Math.round(rank / 1000) + "k";
  return rank.toLocaleString();
}

function getPercentile(rank: number): string {
  const totalPlayers = 11_500_000;
  const pct = (rank / totalPlayers) * 100;
  if (pct < 0.1) return "Top 0.1%";
  if (pct < 1) return `Top ${pct.toFixed(1)}%`;
  if (pct < 10) return `Top ${pct.toFixed(0)}%`;
  return `Top ${Math.round(pct)}%`;
}

function ScoutPanel({ teamData }: { teamData: any }) {
  const { toast } = useToast();
  const { data: fplData } = useQuery<any>({ queryKey: ["/api/fpl/players"] });
  const allPlayers = fplData?.players || [];

  const playerStats = [...allPlayers]
    .sort((a: any, b: any) => b.total_points - a.total_points)
    .slice(0, 12)
    .map((p: any) => ({
      name: p.name,
      team: p.team_short,
      xG: p.xG.toFixed(2),
      xA: p.xA.toFixed(2),
      form: p.form.toFixed(1),
      price: "\u00A3" + p.price.toFixed(1),
      own: p.ownership_pct.toFixed(1) + "%",
      pts: p.total_points,
    }));

  const firstLeague = teamData?.leagues?.[0];

  return (
    <div className="flex flex-col h-full bg-background border-r border-border min-w-[280px] max-w-[320px]">

      <div className="flex-1 overflow-auto custom-scrollbar border-b border-border">
        <div className="sticky top-0 bg-background z-10 p-3 border-b border-border flex justify-between items-center">
           <span className="text-[10px] font-mono uppercase text-muted-foreground">xStats Leaderboard</span>
           <span className="text-[10px] text-primary cursor-pointer hover:underline font-mono uppercase" onClick={() => { toast({ title: "Full Leaderboard", description: "The complete xStats leaderboard with advanced sorting and filtering is planned for a future release." }); }}>View All</span>
        </div>
        <table className="w-full text-left border-collapse">
           <thead className="bg-secondary/20 sticky top-9 z-10">
              <tr>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal uppercase">Player</th>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal text-right uppercase">Pts</th>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal text-right uppercase">xG</th>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal text-right uppercase">xA</th>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal text-right uppercase">Own%</th>
              </tr>
           </thead>
           <tbody>
              {playerStats.map((p: any, i: number) => (
                 <tr key={i} className="border-b border-border/50 hover:bg-secondary/10 group cursor-pointer transition-colors">
                    <td className="p-2">
                       <div className="flex flex-col">
                          <span className="text-xs font-bold group-hover:text-primary transition-colors font-serif">{p.name}</span>
                          <span className="text-[10px] text-muted-foreground font-mono uppercase">{p.team} {"\u2022"} {p.price}</span>
                       </div>
                    </td>
                    <td className="p-2 text-xs font-mono text-right font-bold">{p.pts}</td>
                    <td className="p-2 text-xs font-mono text-right">{p.xG}</td>
                    <td className="p-2 text-xs font-mono text-right">{p.xA}</td>
                    <td className="p-2 text-xs font-mono text-right text-muted-foreground">{p.own}</td>
                 </tr>
              ))}
           </tbody>
        </table>
      </div>

      <div className="h-[320px] border-t border-border">
         <MiniLeague leagueId={firstLeague?.id} leagues={teamData?.leagues} />
      </div>
    </div>
  );
}

function TerminalDashboard({ teamId, onLogout }: { teamId: number; onLogout: () => void }) {
  const { toast } = useToast();

  const { data: teamData, isLoading, error } = useQuery<any>({
    queryKey: [`/api/fpl/team/${teamId}`],
  });

  const { data: fplPlayers } = useQuery<any>({
    queryKey: ["/api/fpl/players"],
  });

  const currentGW = teamData?.entry?.current_event;
  const nextGW = fplPlayers?.currentGW;

  const deadline = fplPlayers?.players ? null : null;

  const picks = teamData?.picks || [];
  const starters = picks.filter((p: any) => p.position <= 11);
  const bench = picks.filter((p: any) => p.position > 11);
  const bank = teamData?.gw_history?.bank ?? teamData?.entry?.bank ?? 0;
  const teamValue = teamData?.gw_history?.value ?? teamData?.entry?.team_value ?? 0;

  const autoSubResults = computeAutoSubs(starters, bench);

  if (isLoading || !teamData) {
    return (
      <TerminalLayout>
        <div className="flex items-center justify-center h-full bg-background">
          <div className="flex items-center gap-3 text-muted-foreground">
            <Loader2 className="w-5 h-5 animate-spin" />
            <span className="font-mono text-sm">Loading your FPL data...</span>
          </div>
        </div>
      </TerminalLayout>
    );
  }

  const gwPicks = teamData?.picks || [];
  const gwStarters = gwPicks.filter((p: any) => p.position <= 11);
  const gwBench = gwPicks.filter((p: any) => p.position > 11);

  const gwPlayersPlayed = gwStarters.filter((p: any) => p.minutes > 0).length;
  const gwPlayersFixtureStarted = gwStarters.filter((p: any) => p.has_played).length;
  const gwPlayersLeft = gwStarters.length - gwPlayersFixtureStarted;
  const gwLivePoints = gwStarters.reduce((sum: number, p: any) => sum + (p.event_points || 0) * (p.multiplier || 1), 0);
  const gwAutoSubs = computeAutoSubs(gwStarters, gwBench);
  const gwAutoSubPoints = gwBench.filter((p: any) => gwAutoSubs.has(p.element)).reduce((sum: number, p: any) => sum + (p.event_points || 0), 0);
  const gwTotalBonus = gwStarters.reduce((sum: number, p: any) => sum + (p.bonus || 0) * (p.multiplier || 1), 0);
  const gwTransferCost = teamData?.gw_history?.event_transfers_cost || 0;
  const gwCurrentLiveScore = gwLivePoints - gwTransferCost;
  const gwAvgPts = gwPlayersPlayed > 0 ? gwLivePoints / gwPlayersPlayed : 4;
  const gwEstRemaining = gwPlayersLeft > 0 ? Math.round(gwAvgPts * gwPlayersLeft) : 0;
  const gwEstFinal = gwCurrentLiveScore + gwAutoSubPoints + gwEstRemaining;

  const gwStatusRows = [
    { label: "Players Played", value: `${gwPlayersPlayed} / ${gwStarters.length}`, sub: gwPlayersLeft > 0 ? `${gwPlayersLeft} yet to play` : "all played", highlight: gwPlayersPlayed === gwStarters.length },
    { label: "Live GW Score", value: gwCurrentLiveScore.toString(), sub: gwTransferCost > 0 ? `incl. −${gwTransferCost} hit` : undefined, highlight: true },
    { label: "Bonus (confirmed)", value: `+${gwTotalBonus}`, sub: gwTotalBonus === 0 ? "awarded after match" : "included in score", highlight: gwTotalBonus > 0 },
    ...(gwAutoSubs.size > 0 ? [{ label: "Auto-Sub Points", value: `+${gwAutoSubPoints}`, sub: `${gwAutoSubs.size} sub${gwAutoSubs.size > 1 ? 's' : ''} coming on`, highlight: true }] : []),
    ...(gwPlayersLeft > 0 || gwAutoSubs.size > 0 ? [{ label: "Est. Final Score", value: `~${gwEstFinal}`, sub: gwPlayersLeft > 0 ? `+${gwAutoSubPoints > 0 ? gwAutoSubPoints + ' subs, ' : ''}${gwEstRemaining} est. from ${gwPlayersLeft} remaining` : undefined, highlight: true }] : []),
  ];

  return (
    <TerminalLayout>
      <div className="flex h-full overflow-hidden bg-background text-foreground transition-colors duration-300">
        
        <div className="hidden lg:block shrink-0">
           <ScoutPanel teamData={teamData} />
        </div>

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-secondary/5">
           
           <div className="flex-1 overflow-y-auto custom-scrollbar">
              <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border px-4 py-3">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <h1 className="text-base font-bold font-serif uppercase tracking-wider text-foreground">
                      GW {currentGW || "—"}
                    </h1>
                    <span className="text-muted-foreground/30 font-mono">|</span>
                    <span className="text-xs font-mono text-muted-foreground">{teamData?.entry?.name || "Loading..."}</span>
                  </div>
                  <Button variant="outline" size="sm" className="h-6 border-border text-[10px] rounded-none font-mono uppercase hover:bg-secondary text-muted-foreground hover:text-foreground px-2" onClick={onLogout}>
                    <LogOut className="w-3 h-3 mr-1.5" /> Change Team
                  </Button>
                </div>
                <div className="flex items-center gap-0 mt-2">
                  <div className="flex-1 flex items-center gap-2 px-2 py-1.5 border border-border bg-secondary/5">
                    <span className="text-[9px] font-mono uppercase text-muted-foreground">Overall</span>
                    <span className="text-sm font-serif font-bold text-foreground tabular-nums">{teamData?.entry?.overall_rank ? formatRankShort(teamData.entry.overall_rank) : "—"}</span>
                    <span className="text-[9px] font-mono text-muted-foreground">{teamData?.entry?.overall_points ?? "—"} pts</span>
                    {teamData?.entry?.overall_rank && <span className="text-[8px] font-mono text-muted-foreground/70">{getPercentile(teamData.entry.overall_rank)}</span>}
                  </div>
                  <div className="flex-1 flex items-center gap-2 px-2 py-1.5 border border-border border-l-0 bg-secondary/5">
                    <span className="text-[9px] font-mono uppercase text-muted-foreground">GW</span>
                    <span className="text-sm font-serif font-bold text-foreground tabular-nums">{teamData?.entry?.gw_rank ? formatRankShort(teamData.entry.gw_rank) : "—"}</span>
                    <span className="text-[9px] font-mono text-muted-foreground">{teamData?.entry?.gw_points ?? "—"} pts</span>
                    {teamData?.entry?.gw_rank && <span className="text-[8px] font-mono text-emerald-500/80">{getPercentile(teamData.entry.gw_rank)}</span>}
                  </div>
                  <div className="flex items-center gap-2 px-2 py-1.5 border border-border border-l-0 bg-secondary/5">
                    <span className="text-[9px] font-mono uppercase text-muted-foreground">Value</span>
                    <span className="text-sm font-serif font-bold text-foreground tabular-nums">{"\u00A3"}{teamValue.toFixed(1)}m</span>
                  </div>
                </div>
             </div>

             <div className="p-6 flex flex-col items-center">
                <div className="w-full max-w-3xl bg-background border border-border shadow-sm p-1">
                   <Pitch picks={picks} />
                </div>

                <div className="mt-6 w-full max-w-3xl bg-background border border-border p-3 shadow-sm">
                   <div className="text-[10px] font-mono uppercase text-muted-foreground mb-2 flex justify-between border-b border-border pb-1">
                      <span>Substitutes</span>
                      <div className="flex items-center gap-3">
                        {autoSubResults.size > 0 && (
                          <span className="text-emerald-400 font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                            {autoSubResults.size} AUTO-SUB{autoSubResults.size > 1 ? 'S' : ''}
                          </span>
                        )}
                        <span>Bank: {"\u00A3"}{bank.toFixed(1)}m</span>
                      </div>
                   </div>
                   <div className="flex justify-between gap-2 pt-1">
                      {bench.length > 0 ? bench.map((p: any) => {
                         const isComingOn = autoSubResults.has(p.element);
                         return (
                           <div key={p.element} className={cn(
                             "flex-1 flex items-center gap-2 px-2 py-2 transition-all cursor-pointer group hover:shadow-sm relative",
                             isComingOn
                               ? "bg-emerald-500/10 border-2 border-emerald-500 opacity-100 shadow-[0_0_12px_rgba(16,185,129,0.15)]"
                               : "bg-background border border-border opacity-60 hover:opacity-100 hover:border-foreground"
                           )}>
                              {isComingOn && (
                                <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-emerald-500 text-black text-[7px] font-bold font-mono px-1.5 py-0.5 uppercase tracking-wider">
                                  Coming On
                                </div>
                              )}
                              <div className={cn(
                                "w-6 h-6 flex items-center justify-center text-[10px] font-bold font-mono transition-colors border",
                                isComingOn
                                  ? "bg-emerald-500 text-black border-emerald-500"
                                  : "bg-secondary border-border group-hover:bg-foreground group-hover:text-background"
                              )}>
                                 {p.element_type === "GKP" ? "GK" : p.element_type}
                              </div>
                              <div className="flex flex-col overflow-hidden flex-1">
                                 <span className={cn("text-xs font-bold leading-none truncate font-serif", isComingOn && "text-emerald-400")}>{p.name}</span>
                                 <span className="text-[10px] font-mono text-muted-foreground uppercase">{p.team_short}</span>
                              </div>
                              {isComingOn && (
                                <div className="flex flex-col items-end">
                                  <span className="text-sm font-bold font-mono text-emerald-400">{p.event_points}</span>
                                  <span className="text-[8px] font-mono text-emerald-400/70 uppercase">pts</span>
                                </div>
                              )}
                           </div>
                         );
                      }) : [1,2,3,4].map(i => (
                         <div key={i} className="flex-1 flex items-center gap-2 bg-background border border-border px-2 py-2 opacity-40">
                            <div className="w-6 h-6 bg-secondary flex items-center justify-center text-[10px] font-bold font-mono border border-border">---</div>
                            <span className="text-xs text-muted-foreground font-mono">Empty</span>
                         </div>
                      ))}
                   </div>
                </div>

                <div className="mt-6 w-full max-w-3xl bg-background border border-border shadow-sm">
                  <div className="px-4 py-3 border-b border-border bg-secondary/10 flex justify-between items-center">
                    <span className="text-[10px] font-mono uppercase text-muted-foreground tracking-wider font-bold">GW {teamData?.entry?.current_event || "—"} Status</span>
                    {gwTransferCost > 0 && <span className="text-[10px] font-mono text-red-400">−{gwTransferCost} hit</span>}
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-0">
                    {gwStatusRows.map((row, i) => (
                      <div key={i} className="p-3 border-r border-b border-border/30 last:border-r-0 flex flex-col items-center text-center">
                        <span className="text-muted-foreground font-mono text-[9px] uppercase mb-1">{row.label}</span>
                        <span className={cn(
                          "font-mono text-lg font-bold tabular-nums",
                          row.highlight ? "text-foreground" : "text-muted-foreground"
                        )}>{row.value}</span>
                        {row.sub && <span className="text-muted-foreground/50 font-mono text-[8px] mt-0.5">{row.sub}</span>}
                      </div>
                    ))}
                  </div>
                </div>
             </div>
           </div>
        </div>

        <div className="hidden xl:flex shrink-0 w-[280px] flex-col border-l border-border bg-background">
           <IntelligenceFeed />
        </div>
      </div>
    </TerminalLayout>
  );
}

export default function Terminal() {
  const [teamId, setTeamId] = useState<number | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(TEAM_ID_KEY);
    if (stored) {
      const id = parseInt(stored);
      if (!isNaN(id) && id > 0) setTeamId(id);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem(TEAM_ID_KEY);
    setTeamId(null);
  };

  if (!teamId) {
    return <TeamIdGate onLogin={(id) => setTeamId(id)} />;
  }

  return <TerminalDashboard teamId={teamId} onLogout={handleLogout} />;
}
