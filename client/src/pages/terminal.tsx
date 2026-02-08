import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Pitch } from "@/components/fpl/Pitch";
import { IntelligenceFeed } from "@/components/fpl/IntelligenceFeed";
import { MiniLeague } from "@/components/fpl/MiniLeague";
import { RankPanel } from "@/components/fpl/RankPanel";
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

function ScoutPanel({ teamData }: { teamData: any }) {
  const { toast } = useToast();
  const { data: allPlayers = [] } = useQuery<any[]>({ queryKey: ["/api/players"] });

  const playerStats = [...allPlayers]
    .sort((a: any, b: any) => b.total_points - a.total_points)
    .slice(0, 8)
    .map((p: any) => ({
      name: p.name,
      team: p.team,
      xG: p.xG.toFixed(2),
      xA: p.xA.toFixed(2),
      form: p.form.toFixed(1),
      price: "\u00A3" + p.price.toFixed(1),
      own: Math.round(p.ownership_pct) + "%",
    }));

  const firstLeague = teamData?.leagues?.[0];

  const picks = teamData?.picks || [];
  const starters = picks.filter((p: any) => p.position <= 11);
  const playersPlayed = starters.filter((p: any) => p.has_played && p.minutes > 0).length;
  const playersLeft = starters.length - playersPlayed;
  const totalBonus = starters.reduce((sum: number, p: any) => sum + (p.bonus || 0) * (p.multiplier || 1), 0);
  const currentPoints = teamData?.gw_history?.points || 0;
  const transferCost = teamData?.gw_history?.event_transfers_cost || 0;
  const avgPtsPerPlayer = starters.length > 0 && playersPlayed > 0 ? currentPoints / Math.max(playersPlayed, 1) : 4;
  const estFinalScore = playersLeft > 0 ? currentPoints + Math.round(avgPtsPerPlayer * playersLeft) : currentPoints;

  const gwStatusRows = [
    { label: "Players Played", value: `${playersPlayed} / ${starters.length}`, highlight: playersPlayed === starters.length },
    { label: "Players Left to Play", value: playersLeft.toString(), highlight: playersLeft > 0 },
    { label: "Est. Bonus Points", value: `+${totalBonus}`, highlight: totalBonus > 0 },
    { label: "Est. Final GW Score", value: estFinalScore.toString(), highlight: true },
  ];

  return (
    <div className="flex flex-col h-full bg-background border-r border-border min-w-[300px] max-w-[350px]">
      
      <div className="p-3 bg-secondary/10 border-b border-border">
         <RankPanel 
           overallRank={teamData?.entry?.overall_rank}
           gwRank={teamData?.entry?.gw_rank}
           gwPoints={teamData?.entry?.gw_points}
           overallPoints={teamData?.entry?.overall_points}
         />
      </div>

      <div className="p-3 border-b border-border">
        <div className="flex justify-between items-center mb-2">
          <span className="text-[10px] font-mono uppercase text-muted-foreground tracking-wider">GW {teamData?.entry?.current_event || "—"} Status</span>
          <span className="text-[10px] font-mono text-muted-foreground">{transferCost > 0 ? `−${transferCost} hit` : ""}</span>
        </div>
        <div className="space-y-0">
          {gwStatusRows.map((row, i) => (
            <div key={i} className="flex items-center justify-between text-xs py-1.5 px-1 border-b border-border/30 last:border-0">
              <span className="text-muted-foreground font-mono text-[10px] uppercase">{row.label}</span>
              <span className={cn(
                "font-mono text-sm font-bold tabular-nums",
                row.highlight ? "text-foreground" : "text-muted-foreground"
              )}>{row.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar border-b border-border">
        <div className="sticky top-0 bg-background z-10 p-3 border-b border-border flex justify-between items-center">
           <span className="text-[10px] font-mono uppercase text-muted-foreground">xStats Leaderboard</span>
           <span className="text-[10px] text-primary cursor-pointer hover:underline font-mono uppercase" onClick={() => { toast({ title: "Full Leaderboard", description: "The complete xStats leaderboard with advanced sorting and filtering is planned for a future release." }); }}>View All</span>
        </div>
        <table className="w-full text-left border-collapse">
           <thead className="bg-secondary/20 sticky top-9 z-10">
              <tr>
                 <th className="p-2 text-[10px] font-mono text-muted-foreground font-normal uppercase">Player</th>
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

  if (isLoading) {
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

  return (
    <TerminalLayout>
      <div className="flex h-full overflow-hidden bg-background text-foreground transition-colors duration-300">
        
        <div className="hidden lg:block shrink-0">
           <ScoutPanel teamData={teamData} />
        </div>

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative bg-secondary/5">
           
           <div className="flex-1 overflow-y-auto custom-scrollbar">
              <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border px-6 py-4 flex justify-between items-center">
                <div>
                   <h1 className="text-lg font-bold font-serif uppercase tracking-wider text-foreground">
                     Gameweek {currentGW || "—"}
                   </h1>
                   <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground mt-1">
                      <span>{teamData?.entry?.name || "Loading..."}</span>
                      <span className="text-primary">{"\u2022"}</span>
                      <span>Rank: {teamData?.entry?.overall_rank ? formatRankShort(teamData.entry.overall_rank) : "—"}</span>
                      <span className="text-primary">{"\u2022"}</span>
                      <span>Value: {"\u00A3"}{teamValue.toFixed(1)}m</span>
                   </div>
                </div>
                <div className="flex gap-2">
                   <Button variant="outline" size="sm" className="h-7 border-border text-xs rounded-none font-mono uppercase hover:bg-secondary text-muted-foreground hover:text-foreground" onClick={onLogout}>
                      <LogOut className="w-3 h-3 mr-2" /> Change Team
                   </Button>
                </div>
             </div>

             <div className="p-6 flex flex-col items-center">
                <div className="w-full max-w-3xl bg-background border border-border shadow-sm p-1">
                   <Pitch picks={picks} />
                </div>

                <div className="mt-6 w-full max-w-3xl bg-background border border-border p-3 shadow-sm">
                   <div className="text-[10px] font-mono uppercase text-muted-foreground mb-2 flex justify-between border-b border-border pb-1">
                      <span>Substitutes</span>
                      <span>Bank: {"\u00A3"}{bank.toFixed(1)}m</span>
                   </div>
                   <div className="flex justify-between gap-2 pt-1">
                      {bench.length > 0 ? bench.map((p: any) => (
                         <div key={p.element} className="flex-1 flex items-center gap-2 bg-background border border-border px-2 py-2 opacity-60 hover:opacity-100 transition-opacity cursor-pointer hover:border-foreground group hover:shadow-sm">
                            <div className="w-6 h-6 bg-secondary flex items-center justify-center text-[10px] font-bold font-mono group-hover:bg-foreground group-hover:text-background transition-colors border border-border">
                               {p.element_type === "GKP" ? "GK" : p.element_type}
                            </div>
                            <div className="flex flex-col overflow-hidden">
                               <span className="text-xs font-bold leading-none truncate font-serif">{p.name}</span>
                               <span className="text-[10px] font-mono text-muted-foreground uppercase">{p.team_short}</span>
                            </div>
                         </div>
                      )) : [1,2,3,4].map(i => (
                         <div key={i} className="flex-1 flex items-center gap-2 bg-background border border-border px-2 py-2 opacity-40">
                            <div className="w-6 h-6 bg-secondary flex items-center justify-center text-[10px] font-bold font-mono border border-border">—</div>
                            <span className="text-xs text-muted-foreground font-mono">Empty</span>
                         </div>
                      ))}
                   </div>
                </div>
             </div>
           </div>

           <div className="h-48 shrink-0 border-t border-border z-30 bg-background">
              <IntelligenceFeed />
           </div>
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
