import { useState, useEffect, useMemo } from "react";
import { usePrivy } from "@privy-io/react-auth";
import {
  TrendingUp,
  Radar,
  BarChart3,
  ArrowRight,
  Activity,
  Zap,
  Check,
  Brain,
  Wallet,
  MessageSquare,
  Target,
  Shield,
  ChevronRight,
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
  const [phase, setPhase] = useState<"typing" | "pausing" | "deleting">("pausing");

  useEffect(() => {
    const currentWord = words[wordIndex].text;
    let timeout: ReturnType<typeof setTimeout>;
    if (phase === "pausing") {
      timeout = setTimeout(() => setPhase("deleting"), 2200);
    } else if (phase === "deleting") {
      if (text.length > 0) {
        timeout = setTimeout(() => setText(text.slice(0, -1)), 50);
      } else {
        timeout = setTimeout(() => {
          setWordIndex((prev) => (prev + 1) % words.length);
          setPhase("typing");
        }, 300);
      }
    } else {
      if (text.length < currentWord.length) {
        timeout = setTimeout(() => setText(currentWord.slice(0, text.length + 1)), 90);
      } else {
        setPhase("pausing");
      }
    }
    return () => clearTimeout(timeout);
  }, [text, wordIndex, phase, words]);

  return { text, color: words[wordIndex].color };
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
    <div className="relative overflow-hidden border-b border-white/[0.04]" style={{ background: "rgba(0,0,0,0.4)" }}>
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

function ScoutMockup() {
  return (
    <div className="rounded-lg overflow-hidden border border-white/[0.08]" style={{ background: "#0a0a12" }}>
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/[0.06]" style={{ background: "rgba(0,0,0,0.4)" }}>
        <div className="w-2 h-2 rounded-full bg-red-500/60" />
        <div className="w-2 h-2 rounded-full bg-yellow-500/60" />
        <div className="w-2 h-2 rounded-full bg-green-500/60" />
        <span className="ml-2 text-[9px] text-white/20" style={{ fontFamily: "'JetBrains Mono', monospace" }}>scout — signal terminal</span>
      </div>
      <div className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-6 h-6 rounded bg-indigo-500/20 flex items-center justify-center shrink-0 mt-0.5">
            <MessageSquare className="w-3 h-3 text-indigo-400" />
          </div>
          <div className="flex-1">
            <div className="text-[10px] text-indigo-400/60 mb-1" style={{ fontFamily: "'JetBrains Mono', monospace" }}>SCOUT</div>
            <div className="text-[11px] text-white/50 leading-relaxed">Should I captain Salah or Haaland this week?</div>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <div className="w-6 h-6 rounded bg-emerald-500/20 flex items-center justify-center shrink-0 mt-0.5">
            <Brain className="w-3 h-3 text-emerald-400" />
          </div>
          <div className="flex-1 space-y-2">
            <div className="text-[10px] text-emerald-400/60 mb-1" style={{ fontFamily: "'JetBrains Mono', monospace" }}>AI RESPONSE</div>
            <div className="text-[11px] text-white/40 leading-relaxed">Based on fixture difficulty and recent form:</div>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2 border border-white/[0.06] bg-white/[0.02]">
                <div className="text-[9px] text-white/25 mb-1">SALAH vs WHU</div>
                <div className="text-[14px] font-bold text-emerald-400 tabular-nums" style={{ fontFamily: "'JetBrains Mono', monospace" }}>8.4 xPts</div>
              </div>
              <div className="p-2 border border-white/[0.06] bg-white/[0.02]">
                <div className="text-[9px] text-white/25 mb-1">HAALAND vs EVE</div>
                <div className="text-[14px] font-bold text-amber-400 tabular-nums" style={{ fontFamily: "'JetBrains Mono', monospace" }}>7.1 xPts</div>
              </div>
            </div>
            <div className="flex items-center gap-2 p-2 border border-emerald-400/20 bg-emerald-400/5">
              <Target className="w-3 h-3 text-emerald-400" />
              <span className="text-[10px] text-emerald-400/80 font-semibold">Recommendation: Captain Salah — higher ceiling, weaker opposition</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function MarketsMockup() {
  return (
    <div className="rounded-lg overflow-hidden border border-white/[0.08]" style={{ background: "#0a0a12" }}>
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/[0.06]" style={{ background: "rgba(0,0,0,0.4)" }}>
        <div className="w-2 h-2 rounded-full bg-red-500/60" />
        <div className="w-2 h-2 rounded-full bg-yellow-500/60" />
        <div className="w-2 h-2 rounded-full bg-green-500/60" />
        <span className="ml-2 text-[9px] text-white/20" style={{ fontFamily: "'JetBrains Mono', monospace" }}>markets — epl title race</span>
      </div>
      <div className="p-4 space-y-2">
        {[
          { team: "Liverpool", price: 52, change: +1.2, bar: 52 },
          { team: "Arsenal", price: 28, change: +2.1, bar: 28 },
          { team: "Man City", price: 15, change: -3.4, bar: 15 },
          { team: "Chelsea", price: 3, change: +0.5, bar: 3 },
        ].map((t) => (
          <div key={t.team} className="flex items-center gap-3 p-2 border border-white/[0.04] bg-white/[0.01]">
            <div className="w-[80px] text-[11px] text-white/50 font-medium">{t.team}</div>
            <div className="flex-1 h-4 bg-white/[0.03] rounded-sm overflow-hidden relative">
              <div
                className="h-full rounded-sm"
                style={{
                  width: `${t.bar}%`,
                  background: t.change > 0 ? "linear-gradient(90deg, rgba(16,185,129,0.3), rgba(16,185,129,0.15))" : "linear-gradient(90deg, rgba(239,68,68,0.3), rgba(239,68,68,0.15))",
                }}
              />
            </div>
            <span className="text-[12px] font-bold text-white/60 tabular-nums w-[36px] text-right" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{t.price}¢</span>
            <span className={`text-[10px] font-bold tabular-nums w-[40px] text-right ${t.change > 0 ? "text-emerald-400" : "text-red-400"}`} style={{ fontFamily: "'JetBrains Mono', monospace" }}>
              {t.change > 0 ? "+" : ""}{t.change}%
            </span>
          </div>
        ))}
        <div className="flex items-center gap-2 pt-2">
          <div className="flex-1 grid grid-cols-5 gap-1">
            {[48, 50, 49, 51, 52].map((p, i) => (
              <div key={i} className="text-center">
                <div className="h-[20px] bg-indigo-400/10 rounded-sm flex items-end justify-center" style={{ height: `${8 + (p - 47) * 3}px` }}>
                  <div className="text-[7px] text-indigo-400/40 tabular-nums" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{p}¢</div>
                </div>
              </div>
            ))}
          </div>
          <span className="text-[8px] text-white/15" style={{ fontFamily: "'JetBrains Mono', monospace" }}>7D</span>
        </div>
      </div>
    </div>
  );
}

function QuantMockup() {
  return (
    <div className="rounded-lg overflow-hidden border border-white/[0.08]" style={{ background: "#0a0a12" }}>
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/[0.06]" style={{ background: "rgba(0,0,0,0.4)" }}>
        <div className="w-2 h-2 rounded-full bg-red-500/60" />
        <div className="w-2 h-2 rounded-full bg-yellow-500/60" />
        <div className="w-2 h-2 rounded-full bg-green-500/60" />
        <span className="ml-2 text-[9px] text-white/20" style={{ fontFamily: "'JetBrains Mono', monospace" }}>quant — market analysis</span>
      </div>
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-2 mb-1">
          <BarChart3 className="w-3.5 h-3.5 text-amber-400/50" />
          <span className="text-[9px] font-bold text-amber-400/60 uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>EDGE DETECTED</span>
        </div>
        <div className="text-[12px] text-white/50 font-medium mb-2">Arsenal Top 4 Finish — Underpriced</div>
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: "Monte Carlo", value: "84.2%", color: "text-white/60" },
            { label: "Market Price", value: "71.8%", color: "text-white/40" },
            { label: "Edge", value: "+12.4pp", color: "text-emerald-400" },
            { label: "Kelly Size", value: "4.8%", color: "text-amber-400" },
          ].map(r => (
            <div key={r.label} className="p-2 border border-white/[0.05] bg-white/[0.02]">
              <div className="text-[8px] text-white/20 uppercase mb-0.5" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{r.label}</div>
              <div className={`text-[15px] font-black tabular-nums ${r.color}`} style={{ fontFamily: "'JetBrains Mono', monospace" }}>{r.value}</div>
            </div>
          ))}
        </div>
        <div className="p-2 border border-emerald-400/15 bg-emerald-400/5 flex items-center gap-2">
          <TrendingUp className="w-3 h-3 text-emerald-400" />
          <span className="text-[10px] text-emerald-400/80">Buy YES @ 72¢ — put 4.8% of bankroll</span>
        </div>
      </div>
    </div>
  );
}

function PricingSection({ onLogin }: { onLogin: () => void }) {
  const tiers = [
    {
      name: "Free",
      price: "0",
      period: "forever",
      description: "Core intelligence to get started",
      accent: "#ffffff",
      features: [
        "Market overview & prices",
        "Basic Scout AI queries",
        "Signal voting",
        "Portfolio tracking",
        "5 AI queries / day",
      ],
      cta: "Start Free",
      highlighted: false,
    },
    {
      name: "Pro",
      price: "29",
      period: "/mo",
      description: "Full power for serious traders",
      accent: "#818cf8",
      features: [
        "Everything in Free",
        "Unlimited AI queries",
        "Quant mode — Monte Carlo, Kelly, EV",
        "Coach mode — tactical analysis",
        "Orderbook depth & impact",
        "Mispricing alerts",
        "Context panel with live intel",
      ],
      cta: "Start Trading",
      highlighted: true,
    },
    {
      name: "Terminal",
      price: "99",
      period: "/mo",
      description: "Institutional-grade intelligence",
      accent: "#fbbf24",
      features: [
        "Everything in Pro",
        "API access",
        "Custom correlation scans",
        "Priority model execution",
        "Multi-league portfolio analytics",
        "Dedicated support",
        "Early feature access",
      ],
      cta: "Contact Us",
      highlighted: false,
    },
  ];

  return (
    <section className="py-20 sm:py-28 border-t border-white/[0.04]" id="pricing">
      <div className="max-w-5xl mx-auto px-6 sm:px-10">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 border border-white/[0.06] mb-5" style={{ background: "rgba(0,0,0,0.3)" }}>
            <span className="text-[9px] font-bold text-white/30 uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>PRICING</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-white/90 mb-3">Simple, transparent pricing</h2>
          <p className="text-[15px] text-white/25 max-w-md mx-auto">Start free. Upgrade when you need deeper analysis.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-px" style={{ background: "rgba(255,255,255,0.04)" }}>
          {tiers.map((tier) => (
            <div
              key={tier.name}
              className="relative p-6 sm:p-8 flex flex-col"
              data-testid={`card-pricing-${tier.name.toLowerCase()}`}
              style={{
                background: tier.highlighted
                  ? "linear-gradient(180deg, rgba(99,102,241,0.06) 0%, rgba(5,5,8,0.95) 100%)"
                  : "rgba(5,5,8,0.95)",
              }}
            >
              {tier.highlighted && (
                <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, transparent, #818cf8, transparent)" }} />
              )}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: tier.accent, opacity: 0.6, fontFamily: "'JetBrains Mono', monospace" }}>{tier.name}</span>
                  {tier.highlighted && (
                    <span className="text-[8px] font-bold text-indigo-400 bg-indigo-400/10 px-1.5 py-0.5 uppercase tracking-wider">Popular</span>
                  )}
                </div>
                <div className="flex items-baseline gap-1 mb-2">
                  <span className="text-[10px] text-white/20">$</span>
                  <span className="text-[40px] font-black text-white/90 tabular-nums leading-none" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{tier.price}</span>
                  <span className="text-[12px] text-white/20">{tier.period}</span>
                </div>
                <p className="text-[12px] text-white/25">{tier.description}</p>
              </div>
              <div className="flex-1 space-y-2.5 mb-8">
                {tier.features.map((f) => (
                  <div key={f} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: tier.accent, opacity: 0.35 }} />
                    <span className="text-[12px] text-white/35">{f}</span>
                  </div>
                ))}
              </div>
              <button
                onClick={onLogin}
                className="w-full py-3 text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer hover:brightness-110"
                data-testid={`button-pricing-${tier.name.toLowerCase()}`}
                style={{
                  background: tier.highlighted ? `linear-gradient(135deg, ${tier.accent}dd, ${tier.accent}99)` : "rgba(255,255,255,0.03)",
                  color: tier.highlighted ? "#fff" : "rgba(255,255,255,0.4)",
                  border: tier.highlighted ? `1px solid ${tier.accent}40` : "1px solid rgba(255,255,255,0.06)",
                  boxShadow: tier.highlighted ? `0 0 20px ${tier.accent}15` : "none",
                  fontFamily: "'JetBrains Mono', monospace",
                }}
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
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        .fade-up { animation: fadeInUp 0.8s ease-out forwards; }
        .fade-up-1 { animation: fadeInUp 0.8s ease-out 0.15s forwards; opacity: 0; }
        .fade-up-2 { animation: fadeInUp 0.8s ease-out 0.3s forwards; opacity: 0; }
        .fade-up-3 { animation: fadeInUp 0.8s ease-out 0.45s forwards; opacity: 0; }
      `}</style>

      <div className="fixed inset-0 pointer-events-none" style={{
        backgroundImage: `
          linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)
        `,
        backgroundSize: "80px 80px",
      }} />
      <div className="fixed inset-0 pointer-events-none" style={{
        background: "radial-gradient(ellipse 900px 600px at 50% 10%, rgba(99,102,241,0.1) 0%, transparent 70%), radial-gradient(ellipse 500px 400px at 80% 80%, rgba(16,185,129,0.04) 0%, transparent 70%)",
      }} />
      <div className="fixed inset-0 pointer-events-none z-[1]" style={{
        background: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.015) 2px, rgba(0,0,0,0.015) 4px)",
      }} />

      <div className="relative z-10">
        <header className="flex items-center justify-between px-6 sm:px-10 py-4 border-b border-white/[0.04] sticky top-0 z-50" style={{ background: "rgba(5,5,8,0.85)", backdropFilter: "blur(16px)" }}>
          <div className="flex items-center gap-4">
            <img
              src="/signal-logo.png"
              alt="Signal"
              className="h-10 w-auto object-contain"
              style={{ filter: "invert(1) brightness(2) drop-shadow(0 0 3px rgba(255,255,255,0.1))" }}
            />
            <div className="hidden sm:flex items-center gap-0.5 border-l border-white/[0.06] pl-4">
              {[
                { label: "Markets", href: "#features" },
                { label: "Pricing", href: "#pricing" },
              ].map((item) => (
                <a
                  key={item.label}
                  href={item.href}
                  className="text-[11px] text-white/25 hover:text-white/50 px-3 py-1.5 transition-colors"
                  data-testid={`link-nav-${item.label.toLowerCase()}`}
                >
                  {item.label}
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

        <main>
          <section className="max-w-7xl mx-auto px-6 sm:px-10 pt-20 sm:pt-32 pb-20 sm:pb-28">
            <div className="text-center max-w-3xl mx-auto fade-up">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 border border-white/[0.06] mb-8" style={{ background: "rgba(0,0,0,0.3)" }}>
                <Shield className="w-3 h-3 text-indigo-400/50" />
                <span className="text-[9px] font-bold text-white/30 uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>TRADING INTELLIGENCE PLATFORM</span>
              </div>

              <h1 className="font-extrabold tracking-[-0.04em] leading-[0.95] mb-6">
                <span className="block text-white text-[clamp(2.8rem,7vw,5.5rem)]">
                  Find the edge.
                </span>
                <span className="block text-[clamp(2.8rem,7vw,5.5rem)] mt-1">
                  <span className="text-white/20">Trade </span>
                  <span className="relative inline-block min-w-[80px]">
                    <span className="font-extrabold" style={{ color: typedColor }}>{typedWord}</span>
                    <span className="font-light" style={{ color: typedColor, animation: "blink 1s step-end infinite" }}>_</span>
                  </span>
                </span>
              </h1>

              <p className="text-[16px] sm:text-[18px] text-white/25 max-w-xl mx-auto mb-10 leading-[1.7] fade-up-1">
                AI-powered quantitative analysis meets live prediction markets. Three analytical personas. Real orderbook data. Clear signals.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 fade-up-2">
                <button
                  onClick={() => login()}
                  className="group inline-flex items-center gap-3 px-8 py-4 text-[12px] font-bold uppercase tracking-[0.12em] text-white cursor-pointer transition-all duration-300 hover:translate-y-[-1px]"
                  style={{
                    background: "linear-gradient(135deg, rgba(99,102,241,0.85), rgba(129,140,248,0.7))",
                    boxShadow: "0 0 50px rgba(99,102,241,0.2), 0 4px 16px rgba(99,102,241,0.25)",
                    border: "1px solid rgba(129,140,248,0.3)",
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                  data-testid="button-create-wallet"
                >
                  LAUNCH TERMINAL
                  <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                </button>
                <div className="flex items-center gap-2">
                  <Wallet className="w-3.5 h-3.5 text-white/10" />
                  <span className="text-[11px] text-white/15">Wallet auto-created · Free to start</span>
                </div>
              </div>
            </div>

            <div className="mt-16 sm:mt-24 grid grid-cols-4 gap-px border border-white/[0.06] fade-up-3" style={{ background: "rgba(255,255,255,0.03)" }}>
              {[
                { label: "Markets", value: "200+", icon: TrendingUp },
                { label: "AI Personas", value: "3", icon: Brain },
                { label: "Leagues", value: "6", icon: Radar },
                { label: "Live Data", value: "24/7", icon: Activity },
              ].map(s => (
                <div key={s.label} className="p-4 sm:p-5 flex items-center gap-3" style={{ background: "rgba(5,5,8,0.9)" }}>
                  <s.icon className="w-4 h-4 text-indigo-400/20 hidden sm:block" />
                  <div>
                    <div className="text-[20px] sm:text-[24px] font-black text-white/80 tabular-nums leading-none" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{s.value}</div>
                    <div className="text-[9px] text-white/20 uppercase tracking-wider mt-1" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{s.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="border-t border-white/[0.04] py-20 sm:py-28" id="features">
            <div className="max-w-7xl mx-auto px-6 sm:px-10">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-[9px] font-bold text-white/15 uppercase tracking-[0.2em]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>PRODUCT</span>
                <div className="h-px flex-1 bg-white/[0.04]" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white/90 mb-3">Three AI personas. One terminal.</h2>
              <p className="text-[14px] text-white/25 max-w-lg mb-14">Each persona brings a different analytical lens to the same markets and data.</p>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: "#818cf8" }} />
                    <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#818cf8", fontFamily: "'JetBrains Mono', monospace" }}>SCOUT</span>
                    <span className="text-[10px] text-white/20 ml-1">FPL Intelligence</span>
                  </div>
                  <ScoutMockup />
                  <p className="text-[12px] text-white/25 leading-relaxed px-1">Player analysis, fixture difficulty, transfer suggestions, captain picks. Your sharpest FPL advisor.</p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: "#fbbf24" }} />
                    <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#fbbf24", fontFamily: "'JetBrains Mono', monospace" }}>QUANT</span>
                    <span className="text-[10px] text-white/20 ml-1">Market Analysis</span>
                  </div>
                  <QuantMockup />
                  <p className="text-[12px] text-white/25 leading-relaxed px-1">Monte Carlo simulations, Kelly criterion, orderbook depth. PhD-level math, plain English output.</p>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ background: "#34d399" }} />
                    <span className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "#34d399", fontFamily: "'JetBrains Mono', monospace" }}>MARKETS</span>
                    <span className="text-[10px] text-white/20 ml-1">Live Prices</span>
                  </div>
                  <MarketsMockup />
                  <p className="text-[12px] text-white/25 leading-relaxed px-1">Real Polymarket data across EPL, UCL, La Liga, Serie A, NBA, and NFL. Spot mispricings in real time.</p>
                </div>
              </div>
            </div>
          </section>

          <section className="border-t border-white/[0.04] py-16 sm:py-20">
            <div className="max-w-7xl mx-auto px-6 sm:px-10">
              <div className="flex items-center gap-3 mb-10">
                <span className="text-[9px] font-bold text-white/15 uppercase tracking-[0.2em]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>WORKFLOW</span>
                <div className="h-px flex-1 bg-white/[0.04]" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
                {[
                  { step: "01", title: "Query", desc: "Ask about any market, player, or scenario across six leagues. Natural language.", color: "#818cf8", icon: MessageSquare },
                  { step: "02", title: "Analyze", desc: "AI runs simulations, scans orderbooks, detects crowd signals, and calculates edge.", color: "#34d399", icon: Zap },
                  { step: "03", title: "Execute", desc: "Get clear trade recommendations with position sizing. Direct Polymarket link.", color: "#fbbf24", icon: TrendingUp },
                ].map((s) => (
                  <div key={s.step} className="group p-5 border border-white/[0.04] hover:border-white/[0.08] transition-all" style={{ background: "rgba(5,5,8,0.6)" }}>
                    <div className="flex items-center gap-3 mb-4">
                      <span className="text-[28px] font-black tabular-nums leading-none" style={{ color: `${s.color}12`, fontFamily: "'JetBrains Mono', monospace" }}>{s.step}</span>
                      <s.icon className="w-4 h-4" style={{ color: `${s.color}50` }} />
                    </div>
                    <h3 className="text-[15px] font-bold text-white/70 mb-2">{s.title}</h3>
                    <p className="text-[12px] text-white/20 leading-[1.7]">{s.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <PricingSection onLogin={login} />

          <section className="border-t border-white/[0.04] py-16 sm:py-20">
            <div className="max-w-3xl mx-auto px-6 sm:px-10 text-center">
              <h2 className="text-2xl sm:text-3xl font-bold text-white/90 mb-4">Ready to find your edge?</h2>
              <p className="text-[15px] text-white/25 mb-8 max-w-md mx-auto">Join traders using AI-powered intelligence to spot mispricings across prediction markets.</p>
              <button
                onClick={() => login()}
                className="group inline-flex items-center gap-3 px-8 py-4 text-[12px] font-bold uppercase tracking-[0.12em] text-white cursor-pointer transition-all hover:translate-y-[-1px]"
                style={{
                  background: "linear-gradient(135deg, rgba(99,102,241,0.85), rgba(129,140,248,0.7))",
                  boxShadow: "0 0 50px rgba(99,102,241,0.2), 0 4px 16px rgba(99,102,241,0.25)",
                  border: "1px solid rgba(129,140,248,0.3)",
                  fontFamily: "'JetBrains Mono', monospace",
                }}
                data-testid="button-cta-bottom"
              >
                LAUNCH TERMINAL
                <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </section>
        </main>

        <footer className="border-t border-white/[0.04] py-6 text-center" style={{ background: "rgba(0,0,0,0.3)" }}>
          <p className="text-[9px] text-white/10 uppercase tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            Signal — Trading Intelligence Platform · Not financial advice
          </p>
        </footer>
      </div>
    </div>
  );
}
