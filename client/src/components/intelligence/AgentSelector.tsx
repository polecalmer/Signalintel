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
    description: "Player props, game predictions, injury impact analysis, and betting market intelligence across the NBA season.",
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {AGENTS.map((agent) => (
            <button
              key={agent.id}
              data-testid={`agent-card-${agent.id}`}
              disabled={!agent.available}
              onClick={() => agent.available && onSelectAgent(agent)}
              className={cn(
                "text-left p-5 sm:p-6 transition-all duration-300 group relative overflow-hidden",
                agent.available
                  ? "cursor-pointer hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/50 active:scale-[0.99]"
                  : "cursor-not-allowed opacity-50"
              )}
              style={{
                background: agent.gradient,
                borderRadius: "1rem",
                border: `1px solid ${agent.accentColor}20`,
              }}
            >
              <div className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                style={{ background: `radial-gradient(ellipse at 30% 20%, ${agent.accentGlow} 0%, transparent 60%)` }}
              />

              <div className="relative z-10">
                <div className="flex items-start justify-between mb-4">
                  <div className="w-11 h-11 flex items-center justify-center rounded-xl"
                    style={{
                      background: `${agent.accentColor}15`,
                      border: `1px solid ${agent.accentColor}25`,
                      color: agent.accentColor,
                    }}
                  >
                    {agent.icon}
                  </div>
                  {!agent.available ? (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/[0.06] bg-white/[0.03]">
                      <Lock className="w-2.5 h-2.5 text-white/25" />
                      <span className="text-[9px] font-bold uppercase tracking-wider text-white/25">Coming Soon</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <span className="text-[10px] font-medium" style={{ color: agent.accentColor }}>Open</span>
                      <ArrowRight className="w-3.5 h-3.5" style={{ color: agent.accentColor }} />
                    </div>
                  )}
                </div>

                <div className="mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/25">{agent.sport}</span>
                </div>
                <h3 className="text-base font-bold text-white mb-2" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                  {agent.name}
                </h3>
                <p className="text-[11px] text-white/35 leading-relaxed mb-4" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                  {agent.description}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {agent.capabilities.map((cap) => (
                    <span
                      key={cap}
                      className="text-[9px] font-mono font-medium px-2 py-1 rounded-md"
                      style={{
                        background: `${agent.accentColor}08`,
                        border: `1px solid ${agent.accentColor}15`,
                        color: `${agent.accentColor}90`,
                      }}
                    >
                      {cap}
                    </span>
                  ))}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
