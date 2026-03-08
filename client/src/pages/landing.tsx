import { useState, useEffect, useMemo } from "react";
import { usePrivy } from "@privy-io/react-auth";
import {
  ArrowRight,
  Check,
  Wallet,
  Shield,
  ChevronRight,
} from "lucide-react";

const WORDS = [
  { text: "FPL", color: "#818cf8" },
  { text: "UCL", color: "#a78bfa" },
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
    const w = words[wordIndex].text;
    let t: ReturnType<typeof setTimeout>;
    if (phase === "pausing") t = setTimeout(() => setPhase("deleting"), 2200);
    else if (phase === "deleting") {
      if (text.length > 0) t = setTimeout(() => setText(text.slice(0, -1)), 45);
      else t = setTimeout(() => { setWordIndex((p) => (p + 1) % words.length); setPhase("typing"); }, 250);
    } else {
      if (text.length < w.length) t = setTimeout(() => setText(w.slice(0, text.length + 1)), 80);
      else setPhase("pausing");
    }
    return () => clearTimeout(t);
  }, [text, wordIndex, phase, words]);
  return { text, color: words[wordIndex].color };
}

const mono = "'JetBrains Mono', monospace";

function LiveTicker() {
  const m = useMemo(() => [
    { name: "ARS", label: "Title", price: 28, ch: +2.1 },
    { name: "LIV", label: "Top 4", price: 89, ch: +0.5 },
    { name: "CHE", label: "Top 4", price: 45, ch: -1.2 },
    { name: "MCI", label: "Title", price: 35, ch: -3.4 },
    { name: "TOT", label: "Top 4", price: 36, ch: +1.8 },
    { name: "NEW", label: "Top 4", price: 41, ch: -0.7 },
    { name: "AVL", label: "Top 4", price: 23, ch: +0.9 },
    { name: "MUN", label: "Top 4", price: 12, ch: -2.1 },
    { name: "BOS", label: "NBA", price: 42, ch: +1.4 },
    { name: "OKC", label: "NBA", price: 31, ch: +0.8 },
  ], []);
  const all = [...m, ...m, ...m];
  return (
    <div className="overflow-hidden" style={{ background: "rgba(0,0,0,0.35)", borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
      <div className="flex items-center">
        <div className="shrink-0 px-3 py-2.5 flex items-center gap-1.5" style={{ borderRight: "1px solid rgba(255,255,255,0.04)", background: "rgba(16,185,129,0.04)" }}>
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[9px] font-bold text-emerald-400/70 tracking-wider" style={{ fontFamily: mono }}>LIVE</span>
        </div>
        <div className="flex-1 overflow-hidden">
          <div className="flex ticker-scroll" style={{ width: "max-content" }}>
            {all.map((x, i) => (
              <div key={i} className="flex items-center gap-1.5 px-4 py-2.5 shrink-0" style={{ borderRight: "1px solid rgba(255,255,255,0.025)" }}>
                <span className="text-[10px] font-bold text-white/40" style={{ fontFamily: mono }}>{x.name}</span>
                <span className="text-[9px] text-white/15">{x.label}</span>
                <span className="text-[11px] font-bold text-white/60 tabular-nums" style={{ fontFamily: mono }}>{x.price}¢</span>
                <span className={`text-[10px] font-bold tabular-nums ${x.ch > 0 ? "text-emerald-400/70" : "text-red-400/70"}`} style={{ fontFamily: mono }}>
                  {x.ch > 0 ? "+" : ""}{x.ch}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { login } = usePrivy();
  const { text: typedWord, color: typedColor } = useTypewriter(WORDS);

  const shots = [
    { src: "/screenshot-scout.png", label: "AI Intelligence" },
    { src: "/screenshot-quant.png", label: "Quantitative Analysis" },
    { src: "/screenshot-markets.png", label: "Live Markets" },
    { src: "/screenshot-analytics.png", label: "League Analytics" },
  ];

  return (
    <div className="min-h-screen text-white overflow-y-auto" style={{ fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", background: "#06060b" }}>
      <style>{`
        @keyframes tickerScroll { 0% { transform: translateX(0); } 100% { transform: translateX(-33.333%); } }
        .ticker-scroll { animation: tickerScroll 28s linear infinite; }
        @keyframes blink { 0%,100% { opacity: 1; } 50% { opacity: 0; } }
        @keyframes heroFade { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        .ha { animation: heroFade 1s cubic-bezier(0.16,1,0.3,1) forwards; }
        .ha1 { animation: heroFade 1s cubic-bezier(0.16,1,0.3,1) 0.1s forwards; opacity: 0; }
        .ha2 { animation: heroFade 1s cubic-bezier(0.16,1,0.3,1) 0.22s forwards; opacity: 0; }
        .ha3 { animation: heroFade 1s cubic-bezier(0.16,1,0.3,1) 0.38s forwards; opacity: 0; }
        .shot-hover { transition: all 0.5s cubic-bezier(0.16,1,0.3,1); }
        .shot-hover:hover { transform: translateY(-8px) scale(1.015); box-shadow: 0 30px 80px -20px rgba(99,102,241,0.18), 0 0 0 1px rgba(255,255,255,0.08); }
      `}</style>

      <div className="fixed inset-0 pointer-events-none" style={{
        background: `
          radial-gradient(ellipse 1200px 800px at 50% -10%, rgba(99,102,241,0.08) 0%, transparent 70%),
          radial-gradient(ellipse 600px 500px at 15% 100%, rgba(16,185,129,0.03) 0%, transparent 70%)
        `,
      }} />

      <div className="relative z-10">
        <header className="flex items-center justify-between px-6 sm:px-10 py-4 sticky top-0 z-50" style={{ background: "rgba(6,6,11,0.8)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
          <div className="flex items-center gap-5">
            <img src="/signal-logo.png" alt="Signal" className="h-14 w-auto object-contain" style={{ filter: "invert(1) brightness(2) drop-shadow(0 0 4px rgba(255,255,255,0.1))" }} />
            <nav className="hidden sm:flex items-center gap-1" style={{ borderLeft: "1px solid rgba(255,255,255,0.05)", paddingLeft: "16px" }}>
              <a href="#product" className="text-[11px] text-white/25 hover:text-white/60 px-3 py-1.5 transition-colors" data-testid="link-nav-product">Product</a>
              <a href="#pricing" className="text-[11px] text-white/25 hover:text-white/60 px-3 py-1.5 transition-colors" data-testid="link-nav-pricing">Pricing</a>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5" style={{ border: "1px solid rgba(255,255,255,0.05)", background: "rgba(16,185,129,0.03)" }}>
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[9px] text-emerald-400/50 font-bold tracking-wider" style={{ fontFamily: mono }}>ONLINE</span>
            </div>
            <button onClick={() => login()} className="text-[11px] font-semibold px-5 py-2 text-white/40 hover:text-white/80 transition-all cursor-pointer" style={{ border: "1px solid rgba(255,255,255,0.08)", fontFamily: mono }} data-testid="button-header-login">
              SIGN IN
            </button>
          </div>
        </header>

        <LiveTicker />

        <section className="max-w-6xl mx-auto px-6 sm:px-10 pt-24 sm:pt-36 pb-8 sm:pb-12">
          <div className="text-center max-w-4xl mx-auto">
            <div className="ha inline-flex items-center gap-2 px-4 py-2 mb-10 rounded-full" style={{ border: "1px solid rgba(99,102,241,0.15)", background: "rgba(99,102,241,0.05)" }}>
              <Shield className="w-3.5 h-3.5 text-indigo-400/50" />
              <span className="text-[11px] font-medium text-indigo-300/50 tracking-wide">Trading Intelligence Platform</span>
            </div>

            <h1 className="ha1 font-extrabold tracking-[-0.05em] leading-[0.88] mb-8">
              <span className="block text-white" style={{ fontSize: "clamp(3.5rem, 9vw, 7rem)" }}>
                Find the edge.
              </span>
              <span className="block mt-2" style={{ fontSize: "clamp(3.5rem, 9vw, 7rem)" }}>
                <span className="text-white/15">Trade </span>
                <span className="inline-block min-w-[100px] text-left">
                  <span style={{ color: typedColor }}>{typedWord}</span>
                  <span className="font-extralight" style={{ color: typedColor, animation: "blink 1s step-end infinite" }}>_</span>
                </span>
              </span>
            </h1>

            <p className="ha2 text-[18px] sm:text-[21px] text-white/20 max-w-lg mx-auto mb-12 leading-[1.6] font-light">
              AI-powered analysis meets live prediction markets. Real data, clear signals.
            </p>

            <div className="ha2 flex flex-col sm:flex-row items-center justify-center gap-5 mb-6">
              <button onClick={() => login()} className="group inline-flex items-center gap-3 px-10 py-5 text-[13px] font-bold tracking-[0.1em] text-white cursor-pointer transition-all duration-300 hover:translate-y-[-2px] rounded-lg" style={{ background: "linear-gradient(135deg, #6366f1 0%, #818cf8 100%)", boxShadow: "0 0 80px rgba(99,102,241,0.2), 0 8px 32px rgba(99,102,241,0.3), inset 0 1px 0 rgba(255,255,255,0.1)", border: "1px solid rgba(165,180,252,0.2)", fontFamily: mono }} data-testid="button-create-wallet">
                LAUNCH TERMINAL
                <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
              </button>
              <span className="flex items-center gap-2 text-[12px] text-white/12">
                <Wallet className="w-3.5 h-3.5" />
                Free to start
              </span>
            </div>
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-8 pb-24 sm:pb-36 ha3">
          <div className="relative rounded-2xl overflow-hidden" style={{ boxShadow: "0 40px 120px -25px rgba(99,102,241,0.15), 0 0 0 1px rgba(255,255,255,0.06)", background: "#0c0c14" }}>
            <img src="/screenshot-terminal.png" alt="Signal Terminal" className="w-full h-auto" data-testid="img-hero-screenshot" />
            <div className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none" style={{ background: "linear-gradient(transparent, #06060b)" }} />
          </div>
        </section>

        <section className="border-t border-white/[0.03] py-24 sm:py-32" id="product">
          <div className="max-w-6xl mx-auto px-6 sm:px-10">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-white/90 mb-3 tracking-tight">See it in action</h2>
              <p className="text-[15px] text-white/18 max-w-sm mx-auto font-light">Every screen built for speed and signal.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {shots.map((s) => (
                <div key={s.src} className="shot-hover rounded-xl overflow-hidden cursor-pointer" onClick={() => login()} style={{ boxShadow: "0 15px 50px -15px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.05)", background: "#0c0c14" }} data-testid={`card-shot-${s.label.toLowerCase().replace(/\s/g, "-")}`}>
                  <img src={s.src} alt={s.label} className="w-full h-auto" />
                  <div className="px-5 py-4 flex items-center justify-between" style={{ borderTop: "1px solid rgba(255,255,255,0.04)" }}>
                    <span className="text-[12px] font-medium text-white/35">{s.label}</span>
                    <ChevronRight className="w-3.5 h-3.5 text-white/15" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-white/[0.03] py-20 sm:py-28" id="pricing">
          <div className="max-w-5xl mx-auto px-6 sm:px-10">
            <div className="text-center mb-14">
              <h2 className="text-3xl sm:text-4xl font-bold text-white/90 mb-3 tracking-tight">Pricing</h2>
              <p className="text-[15px] text-white/18 max-w-sm mx-auto font-light">Start free. Upgrade when you need more.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: "Free", price: "0", period: "forever", desc: "Get started", accent: "#94a3b8", hl: false, features: ["Market overview", "Basic AI queries", "Signal voting", "Portfolio tracking", "5 queries / day"], cta: "Start Free" },
                { name: "Pro", price: "29", period: "/mo", desc: "Full power", accent: "#818cf8", hl: true, features: ["Everything in Free", "Unlimited AI queries", "All AI personas", "Orderbook analysis", "Mispricing alerts", "Live context panel"], cta: "Start Trading" },
                { name: "Terminal", price: "99", period: "/mo", desc: "Institutional", accent: "#fbbf24", hl: false, features: ["Everything in Pro", "API access", "Priority execution", "Custom analytics", "Dedicated support", "Early access"], cta: "Contact Us" },
              ].map((t) => (
                <div key={t.name} className="relative rounded-xl p-7 flex flex-col transition-all duration-300 hover:translate-y-[-2px]" data-testid={`card-pricing-${t.name.toLowerCase()}`} style={{ background: t.hl ? "linear-gradient(180deg, rgba(99,102,241,0.05) 0%, rgba(6,6,11,0.95) 100%)" : "rgba(255,255,255,0.015)", border: t.hl ? "1px solid rgba(99,102,241,0.15)" : "1px solid rgba(255,255,255,0.04)", boxShadow: t.hl ? "0 20px 60px -15px rgba(99,102,241,0.1)" : "none" }}>
                  {t.hl && <div className="absolute top-0 left-[20%] right-[20%] h-px" style={{ background: "linear-gradient(90deg, transparent, #818cf8, transparent)" }} />}
                  <div className="mb-6">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: t.accent, opacity: 0.5, fontFamily: mono }}>{t.name}</span>
                      {t.hl && <span className="text-[8px] font-bold text-indigo-300 bg-indigo-400/10 px-2 py-0.5 rounded-full">Popular</span>}
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-[11px] text-white/15">$</span>
                      <span className="text-[44px] font-black text-white/90 tabular-nums leading-none" style={{ fontFamily: mono }}>{t.price}</span>
                      <span className="text-[12px] text-white/15 ml-1">{t.period}</span>
                    </div>
                    <p className="text-[12px] text-white/18 mt-2 font-light">{t.desc}</p>
                  </div>
                  <div className="flex-1 space-y-3 mb-8">
                    {t.features.map((f) => (
                      <div key={f} className="flex items-start gap-2.5">
                        <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: t.accent, opacity: 0.3 }} />
                        <span className="text-[12px] text-white/25">{f}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={login} className="w-full py-3.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer hover:brightness-110" data-testid={`button-pricing-${t.name.toLowerCase()}`} style={{ background: t.hl ? "linear-gradient(135deg, #6366f1, #818cf8)" : "rgba(255,255,255,0.03)", color: t.hl ? "#fff" : "rgba(255,255,255,0.25)", border: t.hl ? "none" : "1px solid rgba(255,255,255,0.06)", boxShadow: t.hl ? "0 4px 20px rgba(99,102,241,0.25)" : "none", fontFamily: mono }}>
                    {t.cta}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-white/[0.03] py-20 sm:py-24">
          <div className="max-w-2xl mx-auto px-6 sm:px-10 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-white/90 mb-4 tracking-tight">Ready to find your edge?</h2>
            <p className="text-[16px] text-white/18 mb-10 font-light">Start trading smarter today.</p>
            <button onClick={() => login()} className="group inline-flex items-center gap-3 px-10 py-5 rounded-lg text-[13px] font-bold tracking-[0.1em] text-white cursor-pointer transition-all hover:translate-y-[-2px]" style={{ background: "linear-gradient(135deg, #6366f1, #818cf8)", boxShadow: "0 0 80px rgba(99,102,241,0.2), 0 8px 32px rgba(99,102,241,0.3)", border: "1px solid rgba(165,180,252,0.15)", fontFamily: mono }} data-testid="button-cta-bottom">
              LAUNCH TERMINAL
              <ChevronRight size={15} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </section>

        <footer className="py-8 text-center" style={{ borderTop: "1px solid rgba(255,255,255,0.025)" }}>
          <p className="text-[9px] text-white/6 tracking-wider" style={{ fontFamily: mono }}>
            SIGNAL — TRADING INTELLIGENCE PLATFORM · NOT FINANCIAL ADVICE
          </p>
        </footer>
      </div>
    </div>
  );
}
