import React from "react";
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
    capabilities: ["player-stats", "transfer-planner", "market-analysis", "gw-simulator"],
    icon: null,
    accentColor: "#6366f1",
    accentGlow: "rgba(99,102,241,0.15)",
    gradient: "",
    available: true,
  },
  {
    id: "epl",
    name: "EPL Agent",
    sport: "English Premier League",
    description: "Match predictions, title race analysis, relegation odds, and real-time market intelligence across the Premier League.",
    capabilities: ["match-predictions", "title-race", "relegation-odds"],
    icon: null,
    accentColor: "#f97316",
    accentGlow: "rgba(249,115,22,0.15)",
    gradient: "",
    available: false,
  },
  {
    id: "nfl",
    name: "NFL Agent",
    sport: "National Football League",
    description: "Fantasy projections, waiver wire intelligence, matchup analysis, and DFS lineup optimization.",
    capabilities: ["fantasy-projections", "waiver-analysis", "matchup-grades"],
    icon: null,
    accentColor: "#22c55e",
    accentGlow: "rgba(34,197,94,0.15)",
    gradient: "",
    available: false,
  },
  {
    id: "f1",
    name: "F1 Agent",
    sport: "Formula 1",
    description: "Race strategy simulation, driver performance models, constructor analysis, and futures market edges.",
    capabilities: ["race-strategy", "driver-models", "constructor-analysis"],
    icon: null,
    accentColor: "#ef4444",
    accentGlow: "rgba(239,68,68,0.15)",
    gradient: "",
    available: false,
  },
];

const m = { fontFamily: "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace" } as const;

export function AgentSelector({ onSelectAgent }: { onSelectAgent: (agent: AgentConfig) => void }) {
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 sm:py-10 overflow-y-auto"
      style={{ background: 'radial-gradient(ellipse 50% 30% at 50% 40%, rgba(99,102,241,0.03) 0%, transparent 70%)' }}
    >
      <div className="w-full max-w-2xl">

        <div className="rounded-xl overflow-hidden" style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 25px 50px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.03)' }}>

          <div className="flex items-center px-4 h-10" style={{ background: 'rgba(255,255,255,0.03)', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <div className="flex items-center gap-2 mr-4">
              <div className="w-3 h-3 rounded-full" style={{ background: '#ff5f57' }} />
              <div className="w-3 h-3 rounded-full" style={{ background: '#febc2e' }} />
              <div className="w-3 h-3 rounded-full" style={{ background: '#28c840' }} />
            </div>
            <div className="flex-1 flex justify-center">
              <span className="text-[11px] text-white/25" style={m}>signal — intelligence</span>
            </div>
            <div className="w-16" />
          </div>

          <div className="p-5 sm:p-6">

            <div className="mb-6">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-emerald-400/70 text-xs" style={m}>~</span>
                <span className="text-white/50 text-xs" style={m}>signal</span>
                <span className="text-white/20 text-xs" style={m}>$</span>
                <span className="text-white/80 text-xs" style={m}>agents --list</span>
              </div>
              <p className="text-white/20 text-[10px] ml-4 mt-1" style={m}>
                4 agents registered · 1 online · 3 coming soon
              </p>
            </div>

            <div className="space-y-2">
              {AGENTS.map((agent, idx) => {
                const isHovered = hoveredId === agent.id;
                return (
                  <div
                    key={agent.id}
                    data-testid={`agent-card-${agent.id}`}
                    onClick={agent.available ? () => onSelectAgent(agent) : undefined}
                    role={agent.available ? "button" : undefined}
                    tabIndex={agent.available ? 0 : undefined}
                    onKeyDown={agent.available ? (e) => { if (e.key === 'Enter') onSelectAgent(agent); } : undefined}
                    onMouseEnter={() => setHoveredId(agent.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className={cn("transition-all duration-200", agent.available ? "cursor-pointer" : "cursor-default")}
                    style={{
                      padding: '12px 16px',
                      borderRadius: 8,
                      background: isHovered && agent.available ? 'rgba(255,255,255,0.03)' : 'transparent',
                      border: isHovered && agent.available ? '1px solid rgba(255,255,255,0.06)' : '1px solid transparent',
                    }}
                  >
                    <div className="flex items-start gap-3">
                      <div className="shrink-0 mt-0.5">
                        <span className="text-[10px]" style={{ ...m, color: agent.available ? '#34d399' : 'rgba(255,255,255,0.12)' }}>
                          {agent.available ? '▸' : '▹'}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-1">
                          <span
                            className="text-[13px] font-bold"
                            style={{ ...m, color: agent.available ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.25)' }}
                            data-testid={`text-agent-name-${agent.id}`}
                          >
                            {agent.name.toLowerCase().replace(/\s/g, '-')}
                          </span>
                          {agent.available ? (
                            <span className="text-[9px] px-1.5 py-0.5 rounded" style={{ ...m, color: '#34d399', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.12)' }}>
                              online
                            </span>
                          ) : (
                            <span className="text-[9px] px-1.5 py-0.5 rounded" style={{ ...m, color: 'rgba(255,255,255,0.15)', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.04)' }}>
                              soon
                            </span>
                          )}
                        </div>

                        <p className="text-[10px] leading-relaxed mb-2" style={{ ...m, color: agent.available ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.12)' }}>
                          # {agent.description}
                        </p>

                        <div className="flex items-center gap-2 flex-wrap">
                          {agent.capabilities.map((cap) => (
                            <span
                              key={cap}
                              className="text-[9px]"
                              style={{ ...m, color: agent.available ? `${agent.accentColor}80` : 'rgba(255,255,255,0.08)' }}
                            >
                              --{cap}
                            </span>
                          ))}
                        </div>

                        {agent.available && isHovered && (
                          <div className="mt-3 flex items-center gap-2">
                            <span className="text-emerald-400/50 text-[10px]" style={m}>$</span>
                            <span className="text-white/70 text-[10px]" style={m}>connect {agent.id}-agent</span>
                            <span className="text-[10px] animate-pulse" style={{ ...m, color: '#34d399' }}>█</span>
                            <span
                              className="ml-auto text-[10px] font-bold"
                              style={{ ...m, color: agent.accentColor }}
                              data-testid={`button-enter-agent-${agent.id}`}
                            >
                              enter →
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
              <div className="flex items-center gap-2">
                <span className="text-emerald-400/40 text-[10px]" style={m}>~</span>
                <span className="text-white/20 text-[10px]" style={m}>signal</span>
                <span className="text-white/10 text-[10px]" style={m}>$</span>
                <span className="text-white/15 text-[10px] animate-pulse" style={m}>█</span>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
