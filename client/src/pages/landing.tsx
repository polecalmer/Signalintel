import { useState, useEffect, useMemo } from "react";
import { usePrivy } from "@privy-io/react-auth";
import {
  TrendingUp,
  ArrowRight,
  Activity,
  Zap,
  Check,
  Brain,
  Wallet,
  Shield,
  ChevronRight,
  Radar,
  BarChart3,
  MessageSquare,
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
          <span className="text-[9px] font-bold text-emerald-400/70 tracking-wider" style={{ fontFamily: "'JetBrains Mono', monospace" }}>LIVE</span>
        </div>
        <div className="flex-1 overflow-hidden">
          <div className="flex ticker-scroll" style={{ width: "max-content" }}>
            {all.map((x, i) => (
              <div key={i} className="flex items-center gap-1.5 px-4 py-2.5 shrink-0" style={{ borderRight: "1px solid rgba(255,255,255,0.025)" }}>
                <span className="text-[10px] font-bold text-white/40" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{x.name}</span>
                <span className="text-[9px] text-white/15">{x.label}</span>
                <span className="text-[11px] font-bold text-white/60 tabular-nums" style={{ fontFamily: "'JetBrains Mono', monospace" }}>{x.price}¢</span>
                <span className={`text-[10px] font-bold tabular-nums ${x.ch > 0 ? "text-emerald-400/70" : "text-red-400/70"}`} style={{ fontFamily: "'JetBrains Mono', monospace" }}>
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
  const mono = "'JetBrains Mono', monospace";
  const sans = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

  const screenshots = [
    { src: "/screenshot-terminal.png", label: "Terminal Dashboard", caption: "Squad view, mini-league rankings, projections, xStats — all live", accent: "#818cf8" },
    { src: "/screenshot-markets.png", label: "Markets & Trading", caption: "Real Polymarket orderbook, charts, and trade execution", accent: "#34d399" },
    { src: "/screenshot-scout.png", label: "Scout AI", caption: "Natural language FPL analysis with projected points", accent: "#818cf8" },
    { src: "/screenshot-quant.png", label: "Quant Mode", caption: "Monte Carlo, edge detection, Kelly sizing, crowd signals", accent: "#fbbf24" },
  ];

  const [activeShot, setActiveShot] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => setActiveShot(p => (p + 1) % screenshots.length), 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="min-h-screen text-white overflow-y-auto" style={{ fontFamily: sans, background: "#06060b" }}>
      <style>{`
        @keyframes tickerScroll { 0% { transform: translateX(0); } 100% { transform: translateX(-33.333%); } }
        .ticker-scroll { animation: tickerScroll 28s linear infinite; }
        @keyframes blink { 0%,100% { opacity: 1; } 50% { opacity: 0; } }
        @keyframes heroFade { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
        .hero-anim { animation: heroFade 1s cubic-bezier(0.16,1,0.3,1) forwards; }
        .hero-anim-d1 { animation: heroFade 1s cubic-bezier(0.16,1,0.3,1) 0.12s forwards; opacity: 0; }
        .hero-anim-d2 { animation: heroFade 1s cubic-bezier(0.16,1,0.3,1) 0.24s forwards; opacity: 0; }
        .hero-anim-d3 { animation: heroFade 1s cubic-bezier(0.16,1,0.3,1) 0.4s forwards; opacity: 0; }
        .screenshot-glow { box-shadow: 0 25px 80px -12px rgba(99,102,241,0.15), 0 0 0 1px rgba(255,255,255,0.06); }
        .screenshot-glow:hover { box-shadow: 0 30px 100px -12px rgba(99,102,241,0.22), 0 0 0 1px rgba(255,255,255,0.1); }
      `}</style>

      <div className="fixed inset-0 pointer-events-none" style={{
        background: `
          radial-gradient(ellipse 1000px 700px at 50% 0%, rgba(99,102,241,0.07) 0%, transparent 70%),
          radial-gradient(ellipse 600px 500px at 20% 100%, rgba(16,185,129,0.03) 0%, transparent 70%),
          radial-gradient(ellipse 400px 400px at 90% 50%, rgba(245,158,11,0.02) 0%, transparent 70%)
        `,
      }} />

      <div className="relative z-10">
        <header className="flex items-center justify-between px-6 sm:px-10 py-4 sticky top-0 z-50" style={{ background: "rgba(6,6,11,0.8)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
          <div className="flex items-center gap-5">
            <img src="/signal-logo.png" alt="Signal" className="h-10 w-auto object-contain" style={{ filter: "invert(1) brightness(2) drop-shadow(0 0 3px rgba(255,255,255,0.08))" }} />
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

        <section className="max-w-6xl mx-auto px-6 sm:px-10 pt-24 sm:pt-36 pb-6">
          <div className="text-center max-w-3xl mx-auto">
            <div className="hero-anim inline-flex items-center gap-2 px-3 py-1.5 mb-8 rounded-full" style={{ border: "1px solid rgba(99,102,241,0.15)", background: "rgba(99,102,241,0.05)" }}>
              <Shield className="w-3 h-3 text-indigo-400/50" />
              <span className="text-[10px] font-medium text-indigo-300/50 tracking-wide">Trading Intelligence Platform</span>
            </div>

            <h1 className="hero-anim-d1 font-extrabold tracking-[-0.04em] leading-[0.92] mb-7">
              <span className="block text-white text-[clamp(3rem,8vw,6rem)]">Find the edge.</span>
              <span className="block text-[clamp(3rem,8vw,6rem)] mt-1">
                <span className="text-white/15">Trade </span>
                <span className="inline-block min-w-[80px] text-left">
                  <span style={{ color: typedColor }}>{typedWord}</span>
                  <span className="font-extralight" style={{ color: typedColor, animation: "blink 1s step-end infinite" }}>_</span>
                </span>
              </span>
            </h1>

            <p className="hero-anim-d2 text-[17px] sm:text-[19px] text-white/20 max-w-lg mx-auto mb-10 leading-[1.7] font-light">
              AI quantitative analysis meets live prediction markets. Three analytical personas. Real orderbook data.
            </p>

            <div className="hero-anim-d2 flex flex-col sm:flex-row items-center justify-center gap-5">
              <button onClick={() => login()} className="group inline-flex items-center gap-3 px-8 py-4 text-[12px] font-bold tracking-[0.1em] text-white cursor-pointer transition-all duration-300 hover:translate-y-[-2px]" style={{ background: "linear-gradient(135deg, #6366f1 0%, #818cf8 100%)", boxShadow: "0 0 60px rgba(99,102,241,0.2), 0 4px 20px rgba(99,102,241,0.3), inset 0 1px 0 rgba(255,255,255,0.1)", border: "1px solid rgba(165,180,252,0.2)", borderRadius: "6px", fontFamily: mono }} data-testid="button-create-wallet">
                LAUNCH TERMINAL
                <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
              </button>
              <span className="flex items-center gap-2 text-[11px] text-white/12">
                <Wallet className="w-3.5 h-3.5" />
                Wallet auto-created · Free to start
              </span>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 sm:px-10 pt-12 sm:pt-20 pb-20 sm:pb-28 hero-anim-d3">
          <div className="relative rounded-xl overflow-hidden screenshot-glow transition-all duration-500" style={{ background: "#0c0c14" }}>
            <div className="absolute inset-0 rounded-xl pointer-events-none" style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)" }} />
            <div className="relative overflow-hidden" style={{ maxHeight: "520px" }}>
              {screenshots.map((s, i) => (
                <img
                  key={s.src}
                  src={s.src}
                  alt={s.label}
                  className="w-full h-auto object-cover object-top absolute inset-0 transition-opacity duration-700"
                  style={{ opacity: activeShot === i ? 1 : 0, position: i === 0 ? "relative" : "absolute" }}
                  data-testid={`img-screenshot-${i}`}
                />
              ))}
              <div className="absolute bottom-0 left-0 right-0 h-40 pointer-events-none" style={{ background: "linear-gradient(transparent, #06060b)" }} />
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 mt-6">
            {screenshots.map((s, i) => (
              <button
                key={i}
                onClick={() => setActiveShot(i)}
                className="flex items-center gap-2 px-4 py-2 rounded-md text-[10px] font-semibold tracking-wide transition-all cursor-pointer"
                data-testid={`tab-shot-${i}`}
                style={{
                  fontFamily: mono,
                  color: activeShot === i ? s.accent : "rgba(255,255,255,0.15)",
                  background: activeShot === i ? `${s.accent}0a` : "transparent",
                  border: activeShot === i ? `1px solid ${s.accent}20` : "1px solid transparent",
                }}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="text-center text-[13px] text-white/20 mt-3 font-light">{screenshots[activeShot].caption}</p>
        </section>

        <section className="border-t border-white/[0.03] py-20 sm:py-28" id="product">
          <div className="max-w-6xl mx-auto px-6 sm:px-10">
            <div className="text-center mb-16">
              <span className="text-[10px] font-bold text-white/12 uppercase tracking-[0.25em] block mb-4" style={{ fontFamily: mono }}>CAPABILITIES</span>
              <h2 className="text-3xl sm:text-4xl font-bold text-white/90 mb-3">Three personas. One terminal.</h2>
              <p className="text-[15px] text-white/20 max-w-md mx-auto font-light">Each brings a different analytical lens to the same data.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  icon: Radar, name: "Scout", color: "#818cf8",
                  tagline: "FPL Intelligence",
                  points: ["Player analysis & projections", "Captain & transfer picks", "Fixture difficulty ratings", "Squad optimization"],
                },
                {
                  icon: Zap, name: "Coach", color: "#34d399",
                  tagline: "Tactical Reads",
                  points: ["Momentum & form trajectories", "Rotation risk analysis", "Tactical matchup reads", "The intangibles stats miss"],
                },
                {
                  icon: BarChart3, name: "Quant", color: "#fbbf24",
                  tagline: "Market Analysis",
                  points: ["Monte Carlo simulations", "Kelly criterion sizing", "Orderbook depth & impact", "Crowd signal detection"],
                },
              ].map((p) => (
                <div key={p.name} className="group relative rounded-xl p-6 sm:p-7 transition-all duration-500 hover:translate-y-[-2px]" style={{ background: "rgba(255,255,255,0.015)", border: "1px solid rgba(255,255,255,0.04)" }} data-testid={`card-persona-${p.name.toLowerCase()}`}>
                  <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" style={{ boxShadow: `0 20px 60px -15px ${p.color}15, inset 0 1px 0 ${p.color}10` }} />
                  <div className="flex items-center gap-3 mb-5">
                    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: `${p.color}10`, border: `1px solid ${p.color}15` }}>
                      <p.icon className="w-4 h-4" style={{ color: p.color }} />
                    </div>
                    <div>
                      <div className="text-[14px] font-bold text-white/80">{p.name}</div>
                      <div className="text-[11px] text-white/20 font-light">{p.tagline}</div>
                    </div>
                  </div>
                  <div className="space-y-2.5">
                    {p.points.map((pt) => (
                      <div key={pt} className="flex items-center gap-2.5">
                        <div className="w-1 h-1 rounded-full" style={{ background: `${p.color}40` }} />
                        <span className="text-[12px] text-white/25">{pt}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-white/[0.03] py-16 sm:py-20">
          <div className="max-w-6xl mx-auto px-6 sm:px-10">
            <div className="text-center mb-14">
              <span className="text-[10px] font-bold text-white/12 uppercase tracking-[0.25em] block mb-4" style={{ fontFamily: mono }}>HOW IT WORKS</span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white/90">Query. Analyze. Execute.</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-0">
              {[
                { n: "01", title: "Query", desc: "Ask about any market, player, or scenario across six leagues.", color: "#818cf8", icon: MessageSquare },
                { n: "02", title: "Analyze", desc: "AI runs simulations, scans orderbooks, and calculates edge.", color: "#34d399", icon: Brain },
                { n: "03", title: "Execute", desc: "Clear trade recommendations with sizing. Direct Polymarket integration.", color: "#fbbf24", icon: TrendingUp },
              ].map((s, i) => (
                <div key={s.n} className="relative p-6 sm:p-8 text-center" style={{ borderRight: i < 2 ? "1px solid rgba(255,255,255,0.03)" : "none" }}>
                  <span className="text-[48px] font-black leading-none block mb-4" style={{ color: `${s.color}06`, fontFamily: mono }}>{s.n}</span>
                  <div className="w-10 h-10 rounded-full mx-auto mb-4 flex items-center justify-center" style={{ background: `${s.color}08`, border: `1px solid ${s.color}12` }}>
                    <s.icon className="w-4 h-4" style={{ color: `${s.color}80` }} />
                  </div>
                  <h3 className="text-[16px] font-bold text-white/70 mb-2">{s.title}</h3>
                  <p className="text-[12px] text-white/20 leading-relaxed max-w-[200px] mx-auto font-light">{s.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-white/[0.03] py-20 sm:py-28" id="pricing">
          <div className="max-w-5xl mx-auto px-6 sm:px-10">
            <div className="text-center mb-14">
              <span className="text-[10px] font-bold text-white/12 uppercase tracking-[0.25em] block mb-4" style={{ fontFamily: mono }}>PRICING</span>
              <h2 className="text-3xl sm:text-4xl font-bold text-white/90 mb-3">Simple, transparent pricing</h2>
              <p className="text-[15px] text-white/20 max-w-md mx-auto font-light">Start free. Upgrade when you need more.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: "Free", price: "0", period: "forever", desc: "Core intelligence", accent: "#ffffff", hl: false, features: ["Market overview & prices", "Basic Scout AI queries", "Signal voting", "Portfolio tracking", "5 AI queries / day"], cta: "Start Free" },
                { name: "Pro", price: "29", period: "/mo", desc: "Full analytical power", accent: "#818cf8", hl: true, features: ["Everything in Free", "Unlimited AI queries", "Quant mode — MC, Kelly, EV", "Coach mode — tactical reads", "Orderbook depth & impact", "Mispricing alerts", "Context panel with live intel"], cta: "Start Trading" },
                { name: "Terminal", price: "99", period: "/mo", desc: "Institutional-grade", accent: "#fbbf24", hl: false, features: ["Everything in Pro", "API access", "Custom correlation scans", "Priority model execution", "Multi-league analytics", "Dedicated support", "Early feature access"], cta: "Contact Us" },
              ].map((t) => (
                <div key={t.name} className="relative rounded-xl p-7 flex flex-col transition-all duration-300" data-testid={`card-pricing-${t.name.toLowerCase()}`} style={{ background: t.hl ? "linear-gradient(180deg, rgba(99,102,241,0.05) 0%, rgba(6,6,11,0.95) 100%)" : "rgba(255,255,255,0.015)", border: t.hl ? "1px solid rgba(99,102,241,0.15)" : "1px solid rgba(255,255,255,0.04)" }}>
                  {t.hl && <div className="absolute top-0 left-[20%] right-[20%] h-px" style={{ background: "linear-gradient(90deg, transparent, #818cf8, transparent)" }} />}
                  <div className="mb-6">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: t.accent, opacity: 0.5, fontFamily: mono }}>{t.name}</span>
                      {t.hl && <span className="text-[8px] font-bold text-indigo-300 bg-indigo-400/10 px-2 py-0.5 rounded-full">Popular</span>}
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-[11px] text-white/15">$</span>
                      <span className="text-[42px] font-black text-white/90 tabular-nums leading-none" style={{ fontFamily: mono }}>{t.price}</span>
                      <span className="text-[12px] text-white/15 ml-1">{t.period}</span>
                    </div>
                    <p className="text-[12px] text-white/20 mt-1 font-light">{t.desc}</p>
                  </div>
                  <div className="flex-1 space-y-3 mb-8">
                    {t.features.map((f) => (
                      <div key={f} className="flex items-start gap-2.5">
                        <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: t.accent, opacity: 0.3 }} />
                        <span className="text-[12px] text-white/30">{f}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={login} className="w-full py-3.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer hover:brightness-110" data-testid={`button-pricing-${t.name.toLowerCase()}`} style={{ background: t.hl ? `linear-gradient(135deg, ${t.accent}, ${t.accent}bb)` : "rgba(255,255,255,0.03)", color: t.hl ? "#fff" : "rgba(255,255,255,0.3)", border: t.hl ? "none" : "1px solid rgba(255,255,255,0.06)", boxShadow: t.hl ? `0 4px 20px ${t.accent}25` : "none", fontFamily: mono }}>
                    {t.cta}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t border-white/[0.03] py-20 sm:py-24">
          <div className="max-w-2xl mx-auto px-6 sm:px-10 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-white/90 mb-4">Ready to find your edge?</h2>
            <p className="text-[15px] text-white/20 mb-10 font-light">Join traders using AI intelligence to spot mispricings across prediction markets.</p>
            <button onClick={() => login()} className="group inline-flex items-center gap-3 px-10 py-4 rounded-lg text-[12px] font-bold tracking-[0.1em] text-white cursor-pointer transition-all hover:translate-y-[-2px]" style={{ background: "linear-gradient(135deg, #6366f1, #818cf8)", boxShadow: "0 0 60px rgba(99,102,241,0.2), 0 4px 20px rgba(99,102,241,0.3)", border: "1px solid rgba(165,180,252,0.15)", fontFamily: mono }} data-testid="button-cta-bottom">
              LAUNCH TERMINAL
              <ChevronRight size={14} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </section>

        <footer className="py-8 text-center" style={{ borderTop: "1px solid rgba(255,255,255,0.025)" }}>
          <p className="text-[9px] text-white/8 tracking-wider" style={{ fontFamily: mono }}>
            SIGNAL — TRADING INTELLIGENCE PLATFORM · NOT FINANCIAL ADVICE
          </p>
        </footer>
      </div>
    </div>
  );
}
