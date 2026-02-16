import { usePrivy } from "@privy-io/react-auth";
import { 
  TrendingUp, 
  Radar, 
  BarChart3, 
  Shield, 
  Zap,
  ArrowRight,
  Wallet,
} from "lucide-react";

export default function LandingPage() {
  const { login } = usePrivy();

  return (
    <div className="min-h-screen bg-background text-foreground overflow-auto" style={{
      background: "linear-gradient(135deg, #0a0a0f 0%, #0d0d18 40%, #0f0a1a 70%, #0a0a0f 100%)",
    }}>
      <div style={{
        position: "fixed",
        inset: 0,
        background: "radial-gradient(ellipse at 30% 20%, rgba(139,92,246,0.06) 0%, transparent 50%), radial-gradient(ellipse at 70% 80%, rgba(59,130,246,0.04) 0%, transparent 50%)",
        pointerEvents: "none",
      }} />

      <div className="relative z-10">
        <header className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 border border-white/80 rounded-md flex items-center justify-center">
              <div className="w-4 h-4 bg-white/80 transform rotate-45 rounded-sm" />
            </div>
            <span className="font-medium text-lg tracking-tight text-white/90" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Signal</span>
            <span className="text-[9px] uppercase border border-white/30 px-1.5 py-0.5 rounded-md font-mono text-white/50">Beta</span>
          </div>
          <button
            onClick={() => login()}
            className="flex items-center gap-2 px-4 py-2 text-xs font-medium transition-all border border-white/10 rounded-lg hover:bg-white/5"
            style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
            data-testid="button-header-login"
          >
            Sign In
          </button>
        </header>

        <main className="max-w-6xl mx-auto px-6 pt-16 sm:pt-24 pb-20">
          <div className="text-center max-w-3xl mx-auto mb-20">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-purple-500/20 bg-purple-500/5 mb-8">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-mono text-purple-300/80">675+ live prediction markets</span>
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight mb-6 leading-[1.1]" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
              <span className="text-white">The Intelligence</span>
              <br />
              <span style={{
                background: "linear-gradient(135deg, #a855f7, #6366f1, #3b82f6)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}>Platform for FPL</span>
            </h1>

            <p className="text-base sm:text-lg text-white/40 max-w-xl mx-auto mb-10 leading-relaxed" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
              AI-powered analytics, live prediction markets, and squad intelligence. 
              Create your wallet to start trading insights.
            </p>

            <button
              onClick={() => login()}
              className="inline-flex items-center gap-3 px-8 py-4 text-sm font-semibold transition-all cursor-pointer group"
              style={{
                background: "linear-gradient(135deg, rgba(139,92,246,0.9), rgba(99,102,241,0.9))",
                borderRadius: "0.875rem",
                color: "white",
                border: "1px solid rgba(139,92,246,0.3)",
                fontFamily: "system-ui, -apple-system, sans-serif",
              }}
              data-testid="button-create-wallet"
            >
              <Wallet className="w-5 h-5" />
              Create Wallet & Get Started
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>

            <p className="text-[11px] text-white/25 mt-4 font-mono">
              Email or crypto wallet. Free to start — 5 AI prompts included.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {[
              {
                icon: Radar,
                title: "Scout AI",
                description: "Ask anything about FPL — player comparisons, transfer targets, captain picks. Powered by live data.",
                accent: "#a855f7",
              },
              {
                icon: TrendingUp,
                title: "Prediction Markets",
                description: "Scope title races, relegation battles, and Champions League odds. Trade on Polymarket.",
                accent: "#3b82f6",
              },
              {
                icon: BarChart3,
                title: "Live Analytics",
                description: "Real-time GW projections, mini-league rankings, edge signals, and fixture difficulty.",
                accent: "#10b981",
              },
              {
                icon: Shield,
                title: "Squad Intelligence",
                description: "Test formations, simulate transfers, detect leakage, and optimize your squad.",
                accent: "#f59e0b",
              },
              {
                icon: Zap,
                title: "Edge Signals",
                description: "Automated alerts on price changes, ownership shifts, and emerging differentials.",
                accent: "#ef4444",
              },
              {
                icon: Wallet,
                title: "Embedded Wallet",
                description: "Secure wallet created on sign-up. Ready for prediction market trading and vault access.",
                accent: "#8b5cf6",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                className="relative overflow-hidden p-5 transition-all hover:-translate-y-0.5"
                style={{
                  background: `linear-gradient(135deg, ${feature.accent}08, ${feature.accent}04, rgba(20,20,30,0.8))`,
                  borderRadius: "1rem",
                  border: `1px solid ${feature.accent}15`,
                }}
                data-testid={`card-feature-${feature.title.toLowerCase().replace(/\s/g, "-")}`}
              >
                <div className="absolute inset-0 opacity-20 pointer-events-none" style={{
                  background: `radial-gradient(ellipse at 80% 20%, ${feature.accent}20 0%, transparent 60%)`,
                }} />
                <div className="relative z-10">
                  <div className="w-9 h-9 flex items-center justify-center rounded-lg mb-3" style={{
                    background: `${feature.accent}15`,
                    border: `1px solid ${feature.accent}20`,
                  }}>
                    <feature.icon className="w-4.5 h-4.5" style={{ color: feature.accent }} />
                  </div>
                  <h3 className="text-sm font-semibold text-white/80 mb-1.5" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                    {feature.title}
                  </h3>
                  <p className="text-[11px] text-white/30 leading-relaxed" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="text-center mt-16">
            <button
              onClick={() => login()}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium transition-all cursor-pointer border border-white/10 rounded-xl hover:bg-white/5 hover:border-white/20"
              style={{ fontFamily: "system-ui, -apple-system, sans-serif", color: "white" }}
              data-testid="button-bottom-login"
            >
              <Wallet className="w-4 h-4" />
              Sign In or Create Wallet
            </button>
          </div>
        </main>

        <footer className="border-t border-white/[0.04] py-6 text-center">
          <p className="text-[10px] font-mono text-white/15">
            Signal Beta — Analytics-only. Not financial advice.
          </p>
        </footer>
      </div>
    </div>
  );
}
