import React from "react";
import {
  Trophy,
  Dribbble,
  Swords,
  Lock,
  Zap,
  Brain,
  ChevronRight,
  Activity,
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
    description: "Player analytics, transfer planning, market edges, and live GW simulation powered by real data.",
    capabilities: ["Player & Team Analysis", "Prediction Markets", "Transfer Planning", "GW Simulator"],
    icon: <Trophy className="w-4 h-4" />,
    accentColor: "#6366f1",
    accentGlow: "rgba(99,102,241,0.15)",
    gradient: "linear-gradient(145deg, #0f0f2e 0%, #131340 40%, #0d1030 100%)",
    available: true,
  },
  {
    id: "nba",
    name: "NBA Agent",
    sport: "National Basketball Association",
    description: "Player props, game predictions, injury impact analysis, and market intelligence across the NBA.",
    capabilities: ["Player Props", "Game Predictions", "Injury Analysis", "Prop Markets"],
    icon: <Dribbble className="w-4 h-4" />,
    accentColor: "#f97316",
    accentGlow: "rgba(249,115,22,0.15)",
    gradient: "linear-gradient(145deg, #1a1008 0%, #2a1a0a 40%, #1f1208 100%)",
    available: false,
  },
  {
    id: "nfl",
    name: "NFL Agent",
    sport: "National Football League",
    description: "Fantasy projections, waiver wire intelligence, matchup analysis, and DFS lineup optimization.",
    capabilities: ["Fantasy Projections", "Waiver Analysis", "Matchup Grades", "DFS Optimizer"],
    icon: <Swords className="w-4 h-4" />,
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
    icon: <Zap className="w-4 h-4" />,
    accentColor: "#ef4444",
    accentGlow: "rgba(239,68,68,0.15)",
    gradient: "linear-gradient(145deg, #1a0808 0%, #2a0a0a 40%, #1f0808 100%)",
    available: false,
  },
];

const sf = { fontFamily: "system-ui, -apple-system, sans-serif" } as const;
const mono = { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" } as const;

export function AgentSelector({ onSelectAgent }: { onSelectAgent: (agent: AgentConfig) => void }) {
  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-10 overflow-y-auto"
      style={{ background: "radial-gradient(ellipse 60% 40% at 50% 30%, rgba(99,102,241,0.04) 0%, transparent 70%)" }}
    >
      <div className="max-w-3xl w-full">
        <div className="text-center mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 rounded-md" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
            <Activity className="w-3 h-3 text-indigo-400/60" />
            <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/30" style={mono}>Intelligence Hub</span>
          </div>
          <h1
            data-testid="text-intelligence-title"
            className="font-bold text-white text-xl sm:text-2xl mb-2"
            style={{ ...sf, letterSpacing: "-0.02em" }}
          >
            Select Agent
          </h1>
          <p className="text-white/25 text-xs max-w-sm mx-auto" style={sf}>
            Specialized research environments with real-time data and execution.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {AGENTS.map((agent) => (
            <div
              key={agent.id}
              data-testid={`agent-card-${agent.id}`}
              onClick={agent.available ? () => onSelectAgent(agent) : undefined}
              role={agent.available ? "button" : undefined}
              tabIndex={agent.available ? 0 : undefined}
              onKeyDown={agent.available ? (e) => { if (e.key === 'Enter') onSelectAgent(agent); } : undefined}
              className={cn(
                "group relative overflow-hidden transition-all duration-300",
                agent.available ? "cursor-pointer" : "cursor-default opacity-60"
              )}
              style={{
                borderRadius: '12px',
                background: 'rgba(255,255,255,0.015)',
                border: `1px solid ${agent.available ? agent.accentColor + '18' : 'rgba(255,255,255,0.04)'}`,
              }}
              onMouseEnter={(e) => {
                if (!agent.available) return;
                e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                e.currentTarget.style.borderColor = agent.accentColor + '30';
                e.currentTarget.style.boxShadow = `0 4px 24px ${agent.accentColor}10, 0 0 0 1px ${agent.accentColor}08`;
              }}
              onMouseLeave={(e) => {
                if (!agent.available) return;
                e.currentTarget.style.background = 'rgba(255,255,255,0.015)';
                e.currentTarget.style.borderColor = agent.accentColor + '18';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 flex items-center justify-center rounded-lg shrink-0"
                      style={{ background: `${agent.accentColor}12`, border: `1px solid ${agent.accentColor}20`, color: agent.accentColor }}
                    >
                      {agent.icon}
                    </div>
                    <div>
                      <h2 className="text-[13px] font-bold leading-tight text-white/90" data-testid={`text-agent-name-${agent.id}`} style={sf}>
                        {agent.name}
                      </h2>
                      <p className="text-[9px] text-white/25 font-medium" style={mono}>{agent.sport}</p>
                    </div>
                  </div>
                  {!agent.available ? (
                    <div className="flex items-center gap-1 px-2 py-0.5 rounded-md" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
                      <Lock className="w-2.5 h-2.5 text-white/20" />
                      <span className="text-[8px] font-bold uppercase tracking-wider text-white/20" style={mono}>Soon</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 px-2 py-0.5 rounded-md" style={{ background: `${agent.accentColor}08`, border: `1px solid ${agent.accentColor}15` }}>
                      <div className="w-1.5 h-1.5 rounded-full" style={{ background: agent.accentColor, boxShadow: `0 0 4px ${agent.accentColor}60` }} />
                      <span className="text-[8px] font-bold uppercase tracking-wider" style={{ ...mono, color: `${agent.accentColor}90` }}>Live</span>
                    </div>
                  )}
                </div>

                <p className="text-[10px] leading-relaxed text-white/30 mb-3 line-clamp-2" style={sf}>
                  {agent.description}
                </p>

                <div className="flex flex-wrap gap-1 mb-3">
                  {agent.capabilities.slice(0, 3).map((cap) => (
                    <span
                      key={cap}
                      className="text-[8px] font-medium px-1.5 py-0.5 rounded"
                      style={{
                        ...mono,
                        background: `${agent.accentColor}06`,
                        border: `1px solid ${agent.accentColor}10`,
                        color: `${agent.accentColor}70`,
                      }}
                    >
                      {cap}
                    </span>
                  ))}
                  {agent.capabilities.length > 3 && (
                    <span className="text-[8px] font-medium px-1.5 py-0.5 rounded text-white/15" style={mono}>
                      +{agent.capabilities.length - 3}
                    </span>
                  )}
                </div>

                {agent.available && (
                  <div
                    className="flex items-center justify-between pt-2.5 transition-colors"
                    style={{ borderTop: `1px solid ${agent.accentColor}10` }}
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <div className="w-1 h-1 rounded-full bg-emerald-400/60" />
                        <span className="text-[8px] text-white/20" style={mono}>4 tools</span>
                      </div>
                      <span className="text-[8px] text-white/15" style={mono}>Claude 4.6</span>
                    </div>
                    <span
                      className="flex items-center gap-0.5 text-[10px] font-bold transition-all group-hover:gap-1.5"
                      style={{ color: agent.accentColor }}
                      data-testid={`button-enter-agent-${agent.id}`}
                    >
                      Enter
                      <ChevronRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
