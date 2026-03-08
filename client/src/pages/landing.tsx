import { useState, useEffect, useRef, useMemo } from "react";
import { usePrivy } from "@privy-io/react-auth";
import {
  TrendingUp,
  Radar,
  BarChart3,
  ArrowRight,
  Activity,
  Zap,
  Check,
  Terminal,
  Brain,
  Wallet,
  ChevronDown,
} from "lucide-react";

const WORDS = [
  { text: "FPL", color: "#818cf8" },
  { text: "UCL", color: "#818cf8" },
  { text: "World Cup", color: "#fbbf24" },
  { text: "La Liga", color: "#f87171" },
  { text: "Serie A", color: "#34d399" },
  { text: "NBA", color: "#fb923c" },
];

function useTypewriter(words: { text: string; color: string }[]) {
  const [text, setText] = useState(words[0].text);
  const [wordIndex, setWordIndex] = useState(0);
  const [phase, setPhase] = useState<"typing" | "pausing" | "deleting" | "waiting">("pausing");

  useEffect(() => {
    const currentWord = words[wordIndex].text;
    let timeout: ReturnType<typeof setTimeout>;
    switch (phase) {
      case "pausing":
        timeout = setTimeout(() => setPhase("deleting"), 2200);
        break;
      case "deleting":
        if (text.length > 0) {
          timeout = setTimeout(() => setText(text.slice(0, -1)), 50);
        } else {
          timeout = setTimeout(() => {
            setWordIndex((prev) => (prev + 1) % words.length);
            setPhase("typing");
          }, 300);
        }
        break;
      case "typing":
        if (text.length < currentWord.length) {
          timeout = setTimeout(() => setText(currentWord.slice(0, text.length + 1)), 90);
        } else {
          setPhase("pausing");
        }
        break;
      case "waiting":
        timeout = setTimeout(() => setPhase("typing"), 300);
        break;
    }
    return () => clearTimeout(timeout);
  }, [text, wordIndex, phase, words]);

  return { text, color: words[wordIndex].color };
}

function ScanlineOverlay() {
  return (
    <div className="fixed inset-0 pointer-events-none z-[1]" style={{
      background: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.03) 2px, rgba(0,0,0,0.03) 4px)",
    }} />
  );
}

function GridBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden">
      <div className="absolute inset-0" style={{
        backgroundImage: `
          linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)
        `,
        backgroundSize: "60px 60px",
      }} />
      <div className="absolute inset-0" style={{
        background: "radial-gradient(ellipse 800px 600px at 50% 20%, rgba(99,102,241,0.08) 0%, transparent 70%)",
      }} />
      <div className="absolute inset-0" style={{
        background: "radial-gradient(ellipse 400px 400px at 80% 70%, rgba(16,185,129,0.04) 0%, transparent 70%)",
      }} />
    </div>
  );
}

function LiveTicker() {
  const markets = useMemo(() => [
    { name: "ARS", label: "Title", price: 28, change: +2.1 },
    { name: "LIV", label: "Top 4", price: 89, change: +0.5 },
    { name: "CHE", label: "Top 4", price: 45, change: -1.2 },
    { name: "MCI", label: "Title", price: 35, change: -3.4 },
    { name: "TOT", label: "Top 4", price: 36, change: +1.8 },
    { name: "NEW", label: "Top 4", price: 41, change: -0.7 },
    { name: "AVL", label: "Top 4", price: 23, change: +0.9 },
    { name: "MUN", label: "Top 4", price: 12, change: -2.1 },
    { name: "BOS", label: "NBA", price: 42, change: +1.4 },
    { name: "OKC", label: "NBA", price: 31, change: +0.8 },
  ], []);

  return (
    <div className="relative overflow-hidden border-b border-white/[0.04]" style={{ background: "rgba(0,0,0,0.3)" }}>
      <div className="flex items-center">
        <div className="shrink-0 px-3 py-2 border-r border-white/[0.06] flex items-center gap-1.5" style={{ background: "rgba(16,185,129,0.05)" }}>
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[9px] font-bold text-emerald-400/80 uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>LIVE</span>
        </div>
        <div className="flex-1 overflow-hidden">
          <div className="flex animate-scroll gap-0" style={{ width: "max-content" }}>
            {[...markets, ...markets, ...markets].map((m, i) => (
              <div key={i} className="flex items-center gap-1.5 px-4 py-2 border-r border-white/[0.03] shrink-0">
                <span className="text-[10px] font-bold text-white/50" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{m.name}</span>
                <span className="text-[9px] text-white/20">{m.label}</span>
                <span className="text-[11px] font-bold text-white/70 tabular-nums" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{m.price}¢</span>
                <span className={`text-[10px] font-bold tabular-nums ${m.change > 0 ? "text-emerald-400" : "text-red-400"}`} style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                  {m.change > 0 ? "+" : ""}{m.change}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function FloatingTradeCard() {
  const [pulse, setPulse] = useState(false);
  useEffect(() => {
    const interval = setInterval(() => {
      setPulse(true);
      setTimeout(() => setPulse(false), 600);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-2">
      <div
        className="border border-white/[0.08] p-4 transition-all duration-300"
        style={{
          background: "linear-gradient(135deg, rgba(16,185,129,0.04), rgba(0,0,0,0.4))",
          boxShadow: pulse ? "0 0 30px rgba(16,185,129,0.08)" : "0 4px 20px rgba(0,0,0,0.4)",
        }}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-400" style={{ boxShadow: "0 0 6px rgba(16,185,129,0.5)" }} />
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>SIGNAL: BUY</span>
          </div>
          <span className="text-[9px] text-emerald-400/50 bg-emerald-400/10 px-2 py-0.5" style={{ fontFamily: "'JetBrains Mono', monospace" }}>+12.4pp</span>
        </div>
        <div className="text-[13px] font-semibold text-white/80 mb-3" style={{ fontFamily: "system-ui, sans-serif" }}>Arsenal Top 4 Finish</div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white/[0.03] p-2">
            <div className="text-[8px] text-white/25 uppercase mb-0.5" style={{ fontFamily: "'JetBrains Mono', monospace" }}>BID</div>
            <div className="text-[20px] font-black text-emerald-400 tabular-nums" style={{ fontFamily: "'JetBrains Mono', monospace" }}>72¢</div>
          </div>
          <div className="bg-white/[0.03] p-2">
            <div className="text-[8px] text-white/25 uppercase mb-0.5" style={{ fontFamily: "'JetBrains Mono', monospace" }}>ASK</div>
            <div className="text-[20px] font-black text-red-400 tabular-nums" style={{ fontFamily: "'JetBrains Mono', monospace" }}>28¢</div>
          </div>
        </div>
      </div>

      <div className="border border-white/[0.06] p-3" style={{ background: "rgba(0,0,0,0.3)" }}>
        <div className="flex items-center gap-2 mb-2">
          <BarChart3 className="w-3 h-3 text-amber-400/50" />
          <span className="text-[9px] font-bold text-white/30 uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>QUANT MODEL</span>
        </div>
        <div className="space-y-1">
          {[
            { label: "Monte Carlo", value: "84.2%", color: "text-white/60" },
            { label: "Mkt Implied", value: "71.8%", color: "text-white/40" },
            { label: "Edge", value: "+12.4pp", color: "text-emerald-400" },
            { label: "Kelly", value: "4.8%", color: "text-amber-400" },
          ].map(r => (
            <div key={r.label} className="flex justify-between items-center">
              <span className="text-[10px] text-white/25" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{r.label}</span>
              <span className={`text-[11px] font-bold tabular-nums ${r.color}`} style={{ fontFamily: "'JetBrains Mono', monospace" }}>{r.value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="border border-white/[0.06] p-3" style={{ background: "rgba(0,0,0,0.3)" }}>
        <div className="flex items-center gap-2 mb-2">
          <Activity className="w-3 h-3 text-indigo-400/50" />
          <span className="text-[9px] font-bold text-white/30 uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>DEPTH</span>
        </div>
        <div className="space-y-1">
          <div className="flex gap-1">
            {[72, 71, 70, 69, 68].map((p, i) => (
              <div key={p} className="flex-1">
                <div className="h-[18px] bg-emerald-400/20 flex items-end justify-center" style={{ height: `${18 - i * 2}px` }}>
                  <span className="text-[7px] text-emerald-400/60 tabular-nums" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{p}</span>
                </div>
              </div>
            ))}
            <div className="w-px bg-white/10 mx-0.5" />
            {[73, 74, 75, 76, 77].map((p, i) => (
              <div key={p} className="flex-1">
                <div className="bg-red-400/20 flex items-end justify-center" style={{ height: `${10 + i * 2}px` }}>
                  <span className="text-[7px] text-red-400/60 tabular-nums" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{p}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function PricingSection({ onLogin }: { onLogin: () => void }) {
  return (
    <section className="py-20 sm:py-28 border-t border-white/[0.04]">
      <div className="max-w-5xl mx-auto px-6 sm:px-10">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 border border-white/[0.06] mb-4" style={{ background: "rgba(0,0,0,0.3)" }}>
            <span className="text-[9px] font-bold text-white/30 uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>PRICING</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white/90 mb-3" style={{ fontFamily: "system-ui, sans-serif" }}>Simple, transparent pricing</h2>
          <p className="text-[14px] text-white/25 max-w-md mx-auto">Start free. Upgrade when you need deeper analysis and faster execution.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-px" style={{ background: "rgba(255,255,255,0.04)" }}>
          {[
            {
              name: "Free",
              price: "0",
              period: "forever",
              description: "Get started with core intelligence",
              accent: "#ffffff",
              features: [
                "Market overview & price data",
                "Basic Scout AI queries",
                "Signal voting & crowd sentiment",
                "Portfolio tracking",
                "5 AI queries per day",
              ],
              cta: "Start Free",
              highlighted: false,
            },
            {
              name: "Pro",
              price: "29",
              period: "/month",
              description: "Full analytical power for serious traders",
              accent: "#818cf8",
              features: [
                "Everything in Free",
                "Unlimited AI queries",
                "Quant mode (Monte Carlo, Kelly, EV)",
                "Coach mode (tactical analysis)",
                "Orderbook depth analysis",
                "Real-time mispricing alerts",
                "Context panel with live intel",
              ],
              cta: "Start Trading",
              highlighted: true,
            },
            {
              name: "Terminal",
              price: "99",
              period: "/month",
              description: "Institutional-grade intelligence",
              accent: "#fbbf24",
              features: [
                "Everything in Pro",
                "API access",
                "Custom correlation scans",
                "Priority model execution",
                "Multi-league portfolio analytics",
                "Dedicated Slack channel",
                "Early access to new features",
              ],
              cta: "Contact Us",
              highlighted: false,
            },
          ].map((tier) => (
            <div
              key={tier.name}
              className="relative p-6 sm:p-8 flex flex-col"
              data-testid={`card-pricing-${tier.name.toLowerCase()}`}
              style={{
                background: tier.highlighted
                  ? "linear-gradient(180deg, rgba(99,102,241,0.06) 0%, rgba(0,0,0,0.4) 100%)"
                  : "rgba(5,5,8,0.9)",
              }}
            >
              {tier.highlighted && (
                <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, transparent, #818cf8, transparent)" }} />
              )}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: tier.accent, opacity: 0.7, fontFamily: "'JetBrains Mono', monospace" }}>{tier.name}</span>
                  {tier.highlighted && (
                    <span className="text-[8px] font-bold text-indigo-400 bg-indigo-400/10 px-1.5 py-0.5 uppercase tracking-wider">Popular</span>
                  )}
                </div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-[9px] text-white/20">$</span>
                  <span className="text-[36px] font-black text-white/90 tabular-nums leading-none" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{tier.price}</span>
                  <span className="text-[12px] text-white/20">{tier.period}</span>
                </div>
                <p className="text-[12px] text-white/25">{tier.description}</p>
              </div>

              <div className="flex-1 space-y-2.5 mb-8">
                {tier.features.map((f) => (
                  <div key={f} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: tier.accent, opacity: 0.4 }} />
                    <span className="text-[12px] text-white/40">{f}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={onLogin}
                className="w-full py-3 text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                style={{
                  background: tier.highlighted ? `linear-gradient(135deg, ${tier.accent}dd, ${tier.accent}99)` : "rgba(255,255,255,0.03)",
                  color: tier.highlighted ? "#fff" : "rgba(255,255,255,0.4)",
                  border: tier.highlighted ? `1px solid ${tier.accent}40` : "1px solid rgba(255,255,255,0.06)",
                  boxShadow: tier.highlighted ? `0 0 20px ${tier.accent}15` : "none",
                  fontFamily: "'JetBrains Mono', monospace",
                }}
                data-testid={`button-pricing-${tier.name.toLowerCase()}`}
              >
                {tier.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function LandingPage() {
  const { login } = usePrivy();
  const { text: typedWord, color: typedColor } = useTypewriter(WORDS);

  return (
    <div className="min-h-screen text-white overflow-y-auto relative" style={{ fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", background: "#050508" }}>
      <style>{`
        @keyframes scroll { 0% { transform: translateX(0); } 100% { transform: translateX(-33.333%); } }
        .animate-scroll { animation: scroll 25s linear infinite; }
        @keyframes blink { 0%,100% { opacity: 1; } 50% { opacity: 0; } }
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        .fade-in-up { animation: fadeInUp 0.8s ease-out forwards; }
        .fade-in-up-delay { animation: fadeInUp 0.8s ease-out 0.2s forwards; opacity: 0; }
        .fade-in-up-delay-2 { animation: fadeInUp 0.8s ease-out 0.4s forwards; opacity: 0; }
      `}</style>

      <ScanlineOverlay />
      <GridBackground />

      <div className="relative z-10">
        <header className="flex items-center justify-between px-6 sm:px-10 py-4 border-b border-white/[0.04]" style={{ background: "rgba(5,5,8,0.8)", backdropFilter: "blur(12px)" }}>
          <div className="flex items-center gap-4">
            <img
              src="/signal-logo.png"
              alt="Signal"
              className="h-12 w-auto object-contain"
              style={{ filter: "invert(1) brightness(2) drop-shadow(0 0 3px rgba(255,255,255,0.12))" }}
            />
            <div className="hidden sm:flex items-center gap-1 border-l border-white/[0.06] pl-4">
              {["Markets", "Pricing"].map((item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  className="text-[11px] text-white/25 hover:text-white/50 px-3 py-1 transition-colors"
                  data-testid={`link-nav-${item.toLowerCase()}`}
                >
                  {item}
                </a>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 border border-white/[0.06]" style={{ background: "rgba(16,185,129,0.03)" }}>
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[9px] text-emerald-400/60 font-bold uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>ONLINE</span>
            </div>
            <button
              onClick={() => login()}
              className="text-[11px] font-bold px-5 py-2 border border-white/[0.1] text-white/50 hover:text-white hover:border-indigo-400/30 hover:bg-indigo-400/5 transition-all cursor-pointer uppercase tracking-wider"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
              data-testid="button-header-login"
            >
              Sign In
            </button>
          </div>
        </header>

        <LiveTicker />

        <main className="max-w-7xl mx-auto px-6 sm:px-10">
          <section className="pt-16 sm:pt-24 pb-16 sm:pb-24 relative" id="markets">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr,340px] gap-12 lg:gap-16 items-start">
              <div className="fade-in-up">
                <div className="flex items-center gap-2 mb-6">
                  <Terminal className="w-4 h-4 text-indigo-400/40" />
                  <div className="h-px flex-1 max-w-[40px] bg-indigo-400/20" />
                  <span className="text-[10px] font-bold text-indigo-400/50 uppercase tracking-[0.2em]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>TRADING INTELLIGENCE</span>
                </div>

                <h1 className="font-extrabold tracking-[-0.03em] leading-[1] mb-6">
                  <span className="block text-white/90 text-[clamp(2.2rem,5.5vw,4.2rem)]">
                    Find the edge.
                  </span>
                  <span className="block text-[clamp(2.2rem,5.5vw,4.2rem)] mt-1">
                    <span className="text-white/20">Trade </span>
                    <span className="relative inline-block min-w-[100px]">
                      <span className="font-extrabold transition-colors duration-300" style={{ color: typedColor }}>
                        {typedWord}
                      </span>
                      <span className="font-light transition-colors duration-300" style={{ color: typedColor, animation: "blink 1s step-end infinite" }}>_</span>
                    </span>
                  </span>
                </h1>

                <p className="text-[15px] text-white/20 max-w-lg mb-10 leading-[1.8] fade-in-up-delay">
                  AI-powered quantitative analysis meets live prediction markets. Three specialized analytical personas. Real orderbook data. Clear signals, not noise.
                </p>

                <div className="flex flex-col sm:flex-row items-start gap-4 fade-in-up-delay-2">
                  <button
                    onClick={() => login()}
                    className="group inline-flex items-center gap-3 px-7 py-3.5 text-[11px] font-bold uppercase tracking-[0.12em] text-white cursor-pointer transition-all duration-300 hover:translate-y-[-1px]"
                    style={{
                      background: "linear-gradient(135deg, rgba(99,102,241,0.85), rgba(129,140,248,0.7))",
                      boxShadow: "0 0 40px rgba(99,102,241,0.15), 0 2px 12px rgba(99,102,241,0.2)",
                      border: "1px solid rgba(129,140,248,0.25)",
                      fontFamily: "'JetBrains Mono', monospace",
                    }}
                    data-testid="button-create-wallet"
                  >
                    LAUNCH TERMINAL
                    <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                  </button>
                  <div className="flex items-center gap-2 py-3.5 sm:ml-2">
                    <Wallet className="w-3 h-3 text-white/10" />
                    <span className="text-[10px] text-white/15" style={{ fontFamily: "'JetBrains Mono', monospace" }}>Wallet auto-created · Free tier</span>
                  </div>
                </div>

                <div className="mt-14 grid grid-cols-3 gap-px border border-white/[0.04]" style={{ background: "rgba(255,255,255,0.03)" }}>
                  {[
                    { label: "Markets", value: "200+", icon: TrendingUp },
                    { label: "AI Models", value: "3", icon: Brain },
                    { label: "Leagues", value: "6", icon: Radar },
                  ].map(s => (
                    <div key={s.label} className="p-3 sm:p-4 flex items-center gap-3" style={{ background: "rgba(5,5,8,0.8)" }}>
                      <s.icon className="w-4 h-4 text-indigo-400/20" />
                      <div>
                        <div className="text-[18px] font-black text-white/70 tabular-nums" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{s.value}</div>
                        <div className="text-[9px] text-white/20 uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{s.label}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="hidden lg:block fade-in-up-delay">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400/60" />
                  <span className="text-[9px] font-bold text-white/20 uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>LIVE SIGNAL</span>
                </div>
                <FloatingTradeCard />
              </div>
            </div>
          </section>

          <section className="pb-20 sm:pb-28 border-t border-white/[0.04] pt-16">
            <div className="flex items-center gap-2 mb-8">
              <span className="text-[9px] font-bold text-white/15 uppercase tracking-[0.2em]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>CAPABILITIES</span>
              <div className="h-px flex-1 bg-white/[0.04]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-px" style={{ background: "rgba(255,255,255,0.04)" }}>
              {[
                {
                  icon: Radar,
                  title: "SCOUT",
                  subtitle: "FPL Intelligence",
                  description: "Player analysis, fixture difficulty, transfer suggestions, captain picks. The sharpest FPL advisor available.",
                  accent: "#818cf8",
                  tag: "AI PERSONA",
                },
                {
                  icon: Zap,
                  title: "COACH",
                  subtitle: "Tactical Reads",
                  description: "Momentum shifts, form trajectories, rotation risk, tactical matchups. The intangibles that data alone misses.",
                  accent: "#34d399",
                  tag: "AI PERSONA",
                },
                {
                  icon: BarChart3,
                  title: "QUANT",
                  subtitle: "Market Analysis",
                  description: "Monte Carlo simulations, Kelly criterion, orderbook depth, correlation scans. PhD-level math, plain English output.",
                  accent: "#fbbf24",
                  tag: "AI PERSONA",
                },
              ].map((cap) => (
                <div
                  key={cap.title}
                  className="group relative p-6 sm:p-7 transition-all duration-300 hover:bg-white/[0.01]"
                  data-testid={`card-capability-${cap.title.toLowerCase()}`}
                  style={{ background: "rgba(5,5,8,0.9)" }}
                >
                  <div className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity" style={{ background: `linear-gradient(90deg, transparent, ${cap.accent}30, transparent)` }} />
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <cap.icon size={14} style={{ color: cap.accent, opacity: 0.5 }} />
                      <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: `${cap.accent}60`, fontFamily: "'JetBrains Mono', monospace" }}>{cap.tag}</span>
                    </div>
                  </div>
                  <h3 className="text-[16px] font-black text-white/80 mb-0.5" style={{ fontFamily: "'JetBrains Mono', monospace", color: `${cap.accent}cc` }}>{cap.title}</h3>
                  <p className="text-[12px] text-white/30 mb-3">{cap.subtitle}</p>
                  <p className="text-[12px] text-white/20 leading-[1.7]">{cap.description}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="pb-20 sm:pb-24 border-t border-white/[0.04] pt-16">
            <div className="flex items-center gap-2 mb-8">
              <span className="text-[9px] font-bold text-white/15 uppercase tracking-[0.2em]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>WORKFLOW</span>
              <div className="h-px flex-1 bg-white/[0.04]" />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              {[
                { step: "01", title: "Query", desc: "Ask about any market, player, or scenario. Six leagues. Natural language.", color: "#818cf8" },
                { step: "02", title: "Analyze", desc: "AI runs simulations, scans orderbooks, detects crowd signals, calculates edge.", color: "#34d399" },
                { step: "03", title: "Execute", desc: "Clear trade recommendations with position sizing. Direct Polymarket integration.", color: "#fbbf24" },
              ].map((s) => (
                <div key={s.step} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className="text-[24px] font-black tabular-nums leading-none" style={{ color: `${s.color}15`, fontFamily: "'JetBrains Mono', monospace" }}>{s.step}</span>
                    {s.step !== "03" && <div className="w-px flex-1 mt-2" style={{ background: `${s.color}10` }} />}
                  </div>
                  <div>
                    <h3 className="text-[14px] font-bold text-white/60 mb-1.5">{s.title}</h3>
                    <p className="text-[12px] text-white/20 leading-[1.7]">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </main>

        <div id="pricing">
          <PricingSection onLogin={login} />
        </div>

        <footer className="border-t border-white/[0.04] py-6 text-center" style={{ background: "rgba(0,0,0,0.3)" }}>
          <p className="text-[9px] text-white/10 uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            Signal — Trading Intelligence Platform · Not financial advice
          </p>
        </footer>
      </div>
    </div>
  );
}
