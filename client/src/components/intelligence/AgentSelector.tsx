import React from "react";
import {
  Radar,
  Trophy,
  Dribbble,
  Swords,
  Lock,
  ArrowRight,
  Zap,
  TrendingUp,
  BarChart3,
  Brain,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface AgentConfig {
  id: string;
  name: string;
  sport: string;
  description: string;
  capabilities: string[];
  icon: React.ReactNode;
  accentColor: string;
  accentGlow: string;
  gradient: string;
  available: boolean;
}

const AGENTS: AgentConfig[] = [
  {
    id: "fpl",
    name: "FPL Agent",
    sport: "Fantasy Premier League",
    description: "Full-stack FPL intelligence — player analytics, transfer planning, market edges, and live GW simulation powered by real data.",
    capabilities: ["Player & Team Analysis", "Prediction Markets", "Transfer Planning", "GW Simulator"],
    icon: <Trophy className="w-6 h-6" />,
    accentColor: "#6366f1",
    accentGlow: "rgba(99,102,241,0.15)",
    gradient: "linear-gradient(145deg, #0f0f2e 0%, #131340 40%, #0d1030 100%)",
    available: true,
  },
  {
    id: "nba",
    name: "NBA Agent",
    sport: "National Basketball Association",
    description: "Player props, game predictions, injury impact analysis, and prediction market intelligence across the NBA season.",
    capabilities: ["Player Props", "Game Predictions", "Injury Analysis", "Prop Markets"],
    icon: <Dribbble className="w-6 h-6" />,
    accentColor: "#f97316",
    accentGlow: "rgba(249,115,22,0.15)",
    gradient: "linear-gradient(145deg, #1a1008 0%, #2a1a0a 40%, #1f1208 100%)",
    available: false,
  },
  {
    id: "nfl",
    name: "NFL Agent",
    sport: "National Football League",
    description: "Fantasy football projections, waiver wire intelligence, matchup analysis, and DFS lineup optimization.",
    capabilities: ["Fantasy Projections", "Waiver Analysis", "Matchup Grades", "DFS Optimizer"],
    icon: <Swords className="w-6 h-6" />,
    accentColor: "#22c55e",
    accentGlow: "rgba(34,197,94,0.15)",
    gradient: "linear-gradient(145deg, #081a0e 0%, #0a2a14 40%, #081f0e 100%)",
    available: false,
  },
  {
    id: "f1",
    name: "F1 Agent",
    sport: "Formula 1",
    description: "Race strategy simulation, driver performance models, constructor analysis, and futures market edges.",
    capabilities: ["Race Strategy", "Driver Models", "Constructor Analysis", "Futures Markets"],
    icon: <Zap className="w-6 h-6" />,
    accentColor: "#ef4444",
    accentGlow: "rgba(239,68,68,0.15)",
    gradient: "linear-gradient(145deg, #1a0808 0%, #2a0a0a 40%, #1f0808 100%)",
    available: false,
  },
];

export function AgentSelector({ onSelectAgent }: { onSelectAgent: (agent: AgentConfig) => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12 overflow-y-auto"
      style={{
        background: "radial-gradient(ellipse 80% 50% at 50% 20%, rgba(99,102,241,0.06) 0%, transparent 70%)",
      }}
    >
      <div className="max-w-4xl w-full">
        <div className="text-center mb-10 sm:mb-14">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 border border-white/[0.06] bg-white/[0.03] rounded-full mb-6">
            <Brain className="w-3 h-3 text-indigo-400" />
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/40">Intelligence Hub</span>
          </div>
          <h1
            data-testid="text-intelligence-title"
            className="font-bold text-white text-2xl sm:text-4xl md:text-[3rem] mb-4"
            style={{ fontFamily: "system-ui, -apple-system, sans-serif", letterSpacing: "-0.03em", lineHeight: "1.15" }}
          >
            Choose your agent
          </h1>
          <p className="text-white/30 text-sm max-w-md mx-auto" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
            Each agent is a specialized research environment built for deep analysis, real-time data, and execution.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:gap-5">
          {AGENTS.map((agent) => (
            <div
              key={agent.id}
              data-testid={`agent-card-${agent.id}`}
              onClick={agent.available ? () => onSelectAgent(agent) : undefined}
              role={agent.available ? "button" : undefined}
              tabIndex={agent.available ? 0 : undefined}
              onKeyDown={agent.available ? (e) => { if (e.key === 'Enter') onSelectAgent(agent); } : undefined}
              className={cn(
                "group relative w-full overflow-hidden transition-all duration-500 aspect-[2.5/1] sm:aspect-[4/1]",
                agent.available ? "cursor-pointer" : "cursor-default"
              )}
              style={{ borderRadius: "1rem" }}
            >
              <div
                className="absolute inset-0"
                style={{
                  background: `radial-gradient(ellipse at 70% 50%, ${agent.accentColor}18 0%, transparent 60%), ${agent.gradient}`,
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  background: agent.available
                    ? `linear-gradient(to right, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.3) 50%, rgba(0,0,0,0.1) 100%)`
                    : `linear-gradient(to right, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.7) 50%, rgba(0,0,0,0.5) 100%)`,
                }}
              />

              <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                style={{ background: `radial-gradient(ellipse at 30% 30%, ${agent.accentGlow} 0%, transparent 60%)` }}
              />

              {agent.available && (
                <div
                  className="absolute bottom-0 left-0 right-0 h-[2px] transition-all duration-300 group-hover:h-1"
                  style={{ background: `linear-gradient(to right, ${agent.accentColor}, ${agent.accentColor}60, transparent)` }}
                />
              )}

              <div className="relative h-full flex flex-col justify-between p-4 sm:p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 flex items-center justify-center rounded-xl shrink-0"
                      style={{
                        background: `${agent.accentColor}15`,
                        border: `1px solid ${agent.accentColor}25`,
                        color: agent.accentColor,
                      }}
                    >
                      {agent.icon}
                    </div>
                    <div>
                      <h2 className={cn("text-lg sm:text-xl font-bold leading-tight", agent.available ? "text-white" : "text-white/50")} data-testid={`text-agent-name-${agent.id}`}>
                        {agent.name}
                      </h2>
                      <p className={cn("text-[10px] mt-0.5", agent.available ? "text-white/40" : "text-white/25")}>{agent.sport}</p>
                    </div>
                  </div>
                  {!agent.available && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/[0.06] bg-white/[0.03] shrink-0">
                      <Lock className="w-2.5 h-2.5 text-white/25" />
                      <span className="text-[9px] font-bold uppercase tracking-wider text-white/25">Coming Soon</span>
                    </div>
                  )}
                </div>

                <div className="flex items-end justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-[11px] leading-relaxed mb-2 max-w-lg", agent.available ? "text-white/35" : "text-white/20")} style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                      {agent.description}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {agent.capabilities.map((cap) => (
                        <span
                          key={cap}
                          className="text-[9px] font-mono font-medium px-2 py-0.5 rounded-md"
                          style={{
                            background: `${agent.accentColor}08`,
                            border: `1px solid ${agent.accentColor}15`,
                            color: agent.available ? `${agent.accentColor}90` : `${agent.accentColor}50`,
                          }}
                        >
                          {cap}
                        </span>
                      ))}
                    </div>
                  </div>
                  {agent.available && (
                    <span
                      className="flex items-center gap-1 text-[11px] font-bold shrink-0 transition-all group-hover:gap-2"
                      style={{ color: agent.accentColor }}
                      data-testid={`button-enter-agent-${agent.id}`}
                    >
                      Enter
                      <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
