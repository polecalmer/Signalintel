import React, { useState, useMemo, useEffect } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { 
  ArrowRightLeft,
  Calculator,
  Droplets,
  Filter,
  Users,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import GWSimulator from "@/components/simulations/GWSimulator";
import TransferPlanner from "@/components/simulations/TransferPlanner";
import LeakageDetector from "@/components/simulations/LeakageDetector";
import SquadTestMode from "@/components/simulations/SquadTestMode";
import { useUserProfile } from "@/hooks/use-user-profile";

interface SimFixture {
  id: number;
  gameweek: number;
  home_team: string;
  away_team: string;
  home_short: string;
  away_short: string;
  kickoff_time: string;
  home_win_pct: number;
  draw_pct: number;
  away_win_pct: number;
  predicted_home_goals: number;
  predicted_away_goals: number;
  predicted_score: string;
  confidence: string;
  finished: boolean;
  actual_score: string | null;
  home_defcon: number;
  away_defcon: number;
  home_cs_pct: number;
  away_cs_pct: number;
}

interface PlayerProjection {
  id: number;
  name: string;
  team: string;
  team_short: string;
  position: string;
  price: number;
  form: number;
  ownership_pct: number;
  xG: number;
  xA: number;
  xGI: number;
  ppg: number;
  minutes: number;
  starts: number;
  total_points: number;
  projected_pts: number;
  projected_3gw: number;
  floor: number;
  ceiling: number;
  prob_return: number;
  fixture_difficulty: number;
  opponent: string;
  fixtures_3gw: string[];
  availability: number;
  defcon: number;
}

type DefconRating = 1 | 2 | 3 | 4 | 5;

interface SimulationData {
  gameweek: number;
  gameweeks: number[];
  fixtures: SimFixture[];
  fixtures_by_gw?: Record<number, SimFixture[]>;
  player_projections: PlayerProjection[];
  gw_avg_projected: number;
}

type SimTab = "projections" | "transfers" | "leakage" | "squad";

const TEAM_ID_KEY = "bespoke-fpl-team-id";

function SimulationsLoginGate() {
  const [, navigate] = useLocation();
  return (
    <TerminalLayout>
      <div className="flex items-center justify-center h-full bg-background">
        <div className="w-full max-w-md text-center" style={{
          background: "linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))",
          borderRadius: "1.25rem",
          border: "1px solid rgba(255,255,255,0.1)",
          padding: "2.5rem 2rem",
        }}>
          <div className="w-14 h-14 flex items-center justify-center mx-auto mb-5" style={{
            background: "linear-gradient(135deg, rgba(139,92,246,0.2), rgba(59,130,246,0.15))",
            borderRadius: "1rem",
            border: "1px solid rgba(139,92,246,0.2)",
          }}>
            <Calculator className="w-7 h-7 text-purple-400" />
          </div>
          <h1 className="text-xl font-bold text-white mb-2" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Transfers & Squad</h1>
          <p className="text-xs text-white/40 font-mono mb-6">Login required to access transfer planning and squad tools</p>
          <div className="p-5 mb-6" style={{
            background: "rgba(139,92,246,0.06)",
            border: "1px solid rgba(139,92,246,0.12)",
            borderRadius: "0.75rem",
          }}>
            <p className="text-[11px] text-white/50 font-mono leading-relaxed mb-4">
              Connect your FPL team on the Terminal page to unlock transfer planning, squad testing, leakage detection, and player projections.
            </p>
            <button
              data-testid="button-goto-terminal"
              onClick={() => navigate("/")}
              className="w-full py-2.5 text-sm font-medium flex items-center justify-center gap-2 transition-all cursor-pointer"
              style={{
                background: "linear-gradient(135deg, rgba(139,92,246,0.85), rgba(99,102,241,0.85))",
                borderRadius: "0.625rem",
                color: "white",
                border: "1px solid rgba(139,92,246,0.3)",
              }}
            >
              Go to Terminal to Login
            </button>
          </div>
        </div>
      </div>
    </TerminalLayout>
  );
}

function useTeamId() {
  const { teamId: linkedTeamId, profileLoading } = useUserProfile();
  const [teamId, setTeamId] = useState<number | null>(() => {
    const stored = localStorage.getItem(TEAM_ID_KEY);
    if (stored) {
      const id = parseInt(stored);
      if (!isNaN(id) && id > 0) return id;
    }
    return null;
  });

  useEffect(() => {
    if (linkedTeamId) {
      setTeamId(linkedTeamId);
      localStorage.setItem(TEAM_ID_KEY, String(linkedTeamId));
      return;
    }
    const checkStorage = () => {
      const stored = localStorage.getItem(TEAM_ID_KEY);
      if (stored) {
        const id = parseInt(stored);
        if (!isNaN(id) && id > 0) setTeamId(prev => prev === id ? prev : id);
      }
    };
    checkStorage();
    window.addEventListener("storage", checkStorage);
    window.addEventListener("focus", checkStorage);
    const interval = setInterval(checkStorage, 2000);
    return () => {
      window.removeEventListener("storage", checkStorage);
      window.removeEventListener("focus", checkStorage);
      clearInterval(interval);
    };
  }, [linkedTeamId]);

  return [teamId, setTeamId, profileLoading] as const;
}

export default function Simulations() {
  const [teamId, setTeamId, profileLoading] = useTeamId();

  if (profileLoading) {
    return (
      <TerminalLayout>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      </TerminalLayout>
    );
  }

  if (!teamId) {
    return <SimulationsLoginGate />;
  }

  return <SimulationsInner teamId={teamId} />;
}

function SimulationsInner({ teamId }: { teamId: number }) {
  const { data, isLoading, error } = useQuery<SimulationData>({
    queryKey: ["/api/simulations"],
  });
  const [selectedGw, setSelectedGw] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<SimTab>("squad");
  const activeGw = selectedGw ?? data?.gameweek ?? 0;

  const displayFixtures = data?.fixtures_by_gw?.[activeGw] || data?.fixtures || [];

  const { data: teamData } = useQuery<any>({
    queryKey: [`/api/fpl/team/${teamId}`],
  });

  const userSquadPlayerIds = useMemo(() => {
    if (!teamData?.picks) return undefined;
    return (teamData.picks as any[]).map((p: any) => p.element);
  }, [teamData]);

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden transition-colors duration-300">
        
        <div className="border-b border-border bg-background shrink-0 px-3 sm:px-6 py-2 sm:py-0 sm:h-12 sm:flex sm:items-center sm:justify-between space-y-2 sm:space-y-0">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="p-1 sm:p-1.5 bg-secondary border border-border">
              <Calculator className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-foreground" />
            </div>
            <div>
              <h1 className="text-xs sm:text-sm font-semibold text-foreground font-mono uppercase tracking-wider">GW Simulator</h1>
              <p className="text-[8px] sm:text-[9px] text-muted-foreground font-mono uppercase">
                {data ? `GW${data.gameweeks?.[0] ?? ""}–${data.gameweeks?.[data.gameweeks.length - 1] ?? ""} · ${data.player_projections.length} players` : "Loading..."}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar">
            <div className="flex border border-border shrink-0">
              <button
                data-testid="tab-projections"
                className={cn(
                  "text-[8px] sm:text-[9px] font-mono px-2 sm:px-3 py-1.5 transition-colors uppercase tracking-wider flex items-center gap-1 sm:gap-1.5 whitespace-nowrap",
                  activeTab === "projections"
                    ? "bg-secondary/50 text-foreground"
                    : "text-muted-foreground/50 hover:text-muted-foreground hover:bg-secondary/20"
                )}
                onClick={() => setActiveTab("projections")}
              >
                <Filter className="w-3 h-3" />
                <span className="hidden sm:inline">Projections</span>
                <span className="sm:hidden">Proj</span>
              </button>
              <button
                data-testid="tab-transfers"
                className={cn(
                  "text-[8px] sm:text-[9px] font-mono px-2 sm:px-3 py-1.5 transition-colors uppercase tracking-wider border-l border-border flex items-center gap-1 sm:gap-1.5 whitespace-nowrap",
                  activeTab === "transfers"
                    ? "bg-secondary/50 text-foreground"
                    : "text-muted-foreground/50 hover:text-muted-foreground hover:bg-secondary/20"
                )}
                onClick={() => setActiveTab("transfers")}
              >
                <ArrowRightLeft className="w-3 h-3" />
                <span className="hidden sm:inline">Transfer Planner</span>
                <span className="sm:hidden">Transfers</span>
              </button>
              <button
                data-testid="tab-leakage"
                className={cn(
                  "text-[8px] sm:text-[9px] font-mono px-2 sm:px-3 py-1.5 transition-colors uppercase tracking-wider border-l border-border flex items-center gap-1 sm:gap-1.5 whitespace-nowrap",
                  activeTab === "leakage"
                    ? "bg-secondary/50 text-foreground"
                    : "text-muted-foreground/50 hover:text-muted-foreground hover:bg-secondary/20"
                )}
                onClick={() => setActiveTab("leakage")}
              >
                <Droplets className="w-3 h-3" />
                Leakage
              </button>
              <button
                data-testid="tab-squad"
                className={cn(
                  "text-[8px] sm:text-[9px] font-mono px-2 sm:px-3 py-1.5 transition-colors uppercase tracking-wider border-l border-border flex items-center gap-1 sm:gap-1.5 whitespace-nowrap",
                  activeTab === "squad"
                    ? "bg-secondary/50 text-foreground"
                    : "text-muted-foreground/50 hover:text-muted-foreground hover:bg-secondary/20"
                )}
                onClick={() => setActiveTab("squad")}
              >
                <Users className="w-3 h-3" />
                <span className="hidden sm:inline">Squad Test</span>
                <span className="sm:hidden">Squad</span>
              </button>
            </div>
            {data && activeTab === "projections" && (
              <div className="hidden sm:flex items-center gap-2 bg-secondary/30 border border-border px-3 py-1 shrink-0">
                <span className="text-[9px] text-muted-foreground font-mono uppercase">Top 15 Avg:</span>
                <span className="text-sm font-mono font-bold text-foreground tabular-nums">{data.gw_avg_projected}</span>
                <span className="text-[9px] text-muted-foreground font-mono">pts</span>
              </div>
            )}
          </div>
        </div>

        {isLoading ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-5 h-5 border border-foreground/30 border-t-foreground animate-spin" />
              <span className="text-[10px] font-mono text-muted-foreground uppercase">Running simulations...</span>
            </div>
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center">
            <span className="text-[10px] font-mono text-red-400">Failed to load simulation data</span>
          </div>
        ) : data ? (
          <div className="flex flex-col sm:flex-row flex-1 overflow-hidden">
            
            {activeTab === "projections" ? (
              <GWSimulator
                fixtures={displayFixtures}
                gameweeks={data.gameweeks}
                activeGw={activeGw}
                onSelectGw={setSelectedGw}
                players={data.player_projections}
              />
            ) : activeTab === "transfers" ? (
              <TransferPlanner players={data.player_projections} userSquadPlayerIds={userSquadPlayerIds} />
            ) : activeTab === "squad" ? (
              <SquadTestMode players={data.player_projections} />
            ) : (
              <LeakageDetector players={data.player_projections} />
            )}

          </div>
        ) : null}
      </div>
    </TerminalLayout>
  );
}
