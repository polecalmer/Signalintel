import { useState, useEffect, useMemo } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { ArrowRight, Check, ChevronRight } from "lucide-react";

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
  const [idx, setIdx] = useState(0);
  const [phase, setPhase] = useState<"t" | "p" | "d">("p");
  useEffect(() => {
    const w = words[idx].text;
    let timer: ReturnType<typeof setTimeout>;
    if (phase === "p") timer = setTimeout(() => setPhase("d"), 2200);
    else if (phase === "d") {
      if (text.length > 0) timer = setTimeout(() => setText(text.slice(0, -1)), 45);
      else timer = setTimeout(() => { setIdx((p) => (p + 1) % words.length); setPhase("t"); }, 250);
    } else {
      if (text.length < w.length) timer = setTimeout(() => setText(w.slice(0, text.length + 1)), 80);
      else setPhase("p");
    }
    return () => clearTimeout(timer);
  }, [text, idx, phase, words]);
  return { text, color: words[idx].color };
}

const mono = "'JetBrains Mono', monospace";

function Ticker() {
  const m = useMemo(() => [
    { n: "ARS", l: "Title", p: 28, c: +2.1 }, { n: "LIV", l: "Top 4", p: 89, c: +0.5 },
    { n: "CHE", l: "Top 4", p: 45, c: -1.2 }, { n: "MCI", l: "Title", p: 35, c: -3.4 },
    { n: "TOT", l: "Top 4", p: 36, c: +1.8 }, { n: "NEW", l: "Top 4", p: 41, c: -0.7 },
    { n: "AVL", l: "Top 4", p: 23, c: +0.9 }, { n: "MUN", l: "Top 4", p: 12, c: -2.1 },
    { n: "BOS", l: "NBA", p: 42, c: +1.4 }, { n: "OKC", l: "NBA", p: 31, c: +0.8 },
  ], []);
  const all = [...m, ...m, ...m];
  return (
    <div className="overflow-hidden" style={{ background: "rgba(0,0,0,0.3)", borderBottom: "1px solid rgba(255,255,255,0.03)" }}>
      <div className="flex items-center">
        <div className="shrink-0 px-3 py-2 flex items-center gap-1.5" style={{ borderRight: "1px solid rgba(255,255,255,0.04)", background: "rgba(16,185,129,0.04)" }}>
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[9px] font-bold text-emerald-400/70 tracking-wider" style={{ fontFamily: mono }}>LIVE</span>
        </div>
        <div className="flex-1 overflow-hidden">
          <div className="flex ticker-move" style={{ width: "max-content" }}>
            {all.map((x, i) => (
              <div key={i} className="flex items-center gap-1.5 px-4 py-2 shrink-0" style={{ borderRight: "1px solid rgba(255,255,255,0.02)" }}>
                <span className="text-[10px] font-bold text-white/40" style={{ fontFamily: mono }}>{x.n}</span>
                <span className="text-[9px] text-white/15">{x.l}</span>
                <span className="text-[11px] font-bold text-white/60 tabular-nums" style={{ fontFamily: mono }}>{x.p}¢</span>
                <span className={`text-[10px] font-bold tabular-nums ${x.c > 0 ? "text-emerald-400/70" : "text-red-400/70"}`} style={{ fontFamily: mono }}>
                  {x.c > 0 ? "+" : ""}{x.c}%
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
  const tw = useTypewriter(WORDS);

  return (
    <div className="min-h-screen text-white" style={{ fontFamily: "system-ui, -apple-system, sans-serif", background: "#07070c" }}>
      <style>{`
        @keyframes tm { 0%{transform:translateX(0)} 100%{transform:translateX(-33.333%)} }
        .ticker-move { animation: tm 28s linear infinite; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
      `}</style>

      <div className="fixed inset-0 pointer-events-none" style={{
        background: "radial-gradient(ellipse 1000px 600px at 50% 0%, rgba(99,102,241,0.07) 0%, transparent 70%)",
      }} />

      <div className="relative z-10 min-h-screen flex flex-col">
        <header className="flex items-center justify-end px-6 sm:px-10 py-3.5 sticky top-0 z-50" style={{ background: "rgba(7,7,12,0.85)", backdropFilter: "blur(20px)", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
          <div className="flex items-center gap-3">
            <a href="#pricing" className="hidden sm:block text-[11px] text-white/25 hover:text-white/50 px-3 py-1 transition-colors" data-testid="link-nav-pricing">Pricing</a>
            <button onClick={() => login()} className="text-[11px] font-semibold px-5 py-2 text-white/40 hover:text-white transition-all cursor-pointer" style={{ border: "1px solid rgba(255,255,255,0.08)", fontFamily: mono }} data-testid="button-header-login">
              SIGN IN
            </button>
          </div>
        </header>

        <Ticker />

        <div className="flex-1 flex flex-col overflow-y-auto">
          <section className="max-w-[1400px] w-full mx-auto px-6 sm:px-10 pt-12 sm:pt-16 pb-6">
            <div className="grid grid-cols-1 lg:grid-cols-[440px,1fr] gap-10 lg:gap-14 items-start">
              <div className="pt-4 sm:pt-8">
                <img src="/signal-logo.png" alt="Signal" className="h-16 sm:h-20 w-auto object-contain mb-6" style={{ filter: "invert(1) brightness(2) drop-shadow(0 0 6px rgba(255,255,255,0.12))" }} />
                <h1 className="font-extrabold tracking-[-0.04em] leading-[0.92] mb-5">
                  <span className="block text-white text-[2.8rem] sm:text-[3.4rem]">Find the edge.</span>
                  <span className="block text-[2.8rem] sm:text-[3.4rem] mt-1">
                    <span className="text-white/15">Trade </span>
                    <span className="inline-block min-w-[60px]">
                      <span style={{ color: tw.color }}>{tw.text}</span>
                      <span className="font-extralight" style={{ color: tw.color, animation: "blink 1s step-end infinite" }}>_</span>
                    </span>
                  </span>
                </h1>

                <p className="text-[15px] sm:text-[16px] text-white/20 max-w-sm mb-8 leading-[1.65] font-light">
                  AI analysis meets live prediction markets. Real data, clear signals, no noise.
                </p>

                <button onClick={() => login()} className="group inline-flex items-center gap-3 px-7 py-4 text-[12px] font-bold tracking-[0.08em] text-white cursor-pointer transition-all duration-300 hover:translate-y-[-2px] rounded-lg mb-3" style={{ background: "linear-gradient(135deg, #6366f1, #818cf8)", boxShadow: "0 0 60px rgba(99,102,241,0.15), 0 4px 20px rgba(99,102,241,0.25)", border: "1px solid rgba(165,180,252,0.2)", fontFamily: mono }} data-testid="button-create-wallet">
                  LAUNCH TERMINAL
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </button>
                <div className="text-[11px] text-white/10 mt-2">Free to start · Wallet auto-created</div>
              </div>

              <div className="relative rounded-xl overflow-hidden" style={{ boxShadow: "0 25px 80px -15px rgba(99,102,241,0.12), 0 0 0 1px rgba(255,255,255,0.06)", background: "#0b0b14" }}>
                <img src="/screenshot-terminal.png" alt="Signal Terminal" className="w-full h-auto" data-testid="img-hero-screenshot" />
              </div>
            </div>
          </section>

          <section className="max-w-[1400px] w-full mx-auto px-6 sm:px-10 py-10 sm:py-16">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { src: "/screenshot-scout.png", label: "AI Intelligence" },
                { src: "/screenshot-quant.png", label: "Quantitative Analysis" },
                { src: "/screenshot-markets.png", label: "Live Markets" },
                { src: "/screenshot-analytics.png", label: "League Analytics" },
              ].map((s) => (
                <div key={s.src} className="rounded-lg overflow-hidden cursor-pointer transition-all duration-400 hover:scale-[1.02] hover:shadow-lg" onClick={() => login()} style={{ boxShadow: "0 8px 30px -10px rgba(0,0,0,0.5), 0 0 0 1px rgba(255,255,255,0.04)", background: "#0b0b14" }} data-testid={`card-shot-${s.label.toLowerCase().replace(/\s/g, "-")}`}>
                  <img src={s.src} alt={s.label} className="w-full h-auto" />
                </div>
              ))}
            </div>
          </section>

          <section className="border-t border-white/[0.03] py-16 sm:py-24" id="pricing">
            <div className="max-w-4xl mx-auto px-6 sm:px-10">
              <div className="text-center mb-12">
                <h2 className="text-2xl sm:text-3xl font-bold text-white/90 mb-2 tracking-tight">Pricing</h2>
                <p className="text-[14px] text-white/18 font-light">Start free. Upgrade when you're ready.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {[
                  { name: "Free", price: "0", period: "forever", accent: "#94a3b8", hl: false, features: ["Market overview", "Basic AI queries", "Signal voting", "5 queries / day"], cta: "Start Free" },
                  { name: "Pro", price: "29", period: "/mo", accent: "#818cf8", hl: true, features: ["Unlimited AI queries", "All AI personas", "Orderbook analysis", "Mispricing alerts", "Live context panel"], cta: "Start Trading" },
                  { name: "Terminal", price: "99", period: "/mo", accent: "#fbbf24", hl: false, features: ["Everything in Pro", "API access", "Priority execution", "Dedicated support", "Early access"], cta: "Contact Us" },
                ].map((t) => (
                  <div key={t.name} className="relative rounded-xl p-6 flex flex-col" data-testid={`card-pricing-${t.name.toLowerCase()}`} style={{ background: t.hl ? "linear-gradient(180deg, rgba(99,102,241,0.04), rgba(7,7,12,0.95))" : "rgba(255,255,255,0.01)", border: t.hl ? "1px solid rgba(99,102,241,0.12)" : "1px solid rgba(255,255,255,0.04)", boxShadow: t.hl ? "0 15px 50px -12px rgba(99,102,241,0.08)" : "none" }}>
                    {t.hl && <div className="absolute top-0 left-[25%] right-[25%] h-px" style={{ background: "linear-gradient(90deg, transparent, #818cf8, transparent)" }} />}
                    <div className="mb-5">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: t.accent, opacity: 0.5, fontFamily: mono }}>{t.name}</span>
                        {t.hl && <span className="text-[7px] font-bold text-indigo-300 bg-indigo-400/10 px-1.5 py-0.5 rounded-full tracking-wider">POPULAR</span>}
                      </div>
                      <div className="flex items-baseline gap-0.5">
                        <span className="text-[10px] text-white/15">$</span>
                        <span className="text-[36px] font-black text-white/90 tabular-nums leading-none" style={{ fontFamily: mono }}>{t.price}</span>
                        <span className="text-[11px] text-white/15 ml-1">{t.period}</span>
                      </div>
                    </div>
                    <div className="flex-1 space-y-2.5 mb-6">
                      {t.features.map((f) => (
                        <div key={f} className="flex items-center gap-2">
                          <Check className="w-3 h-3 shrink-0" style={{ color: t.accent, opacity: 0.25 }} />
                          <span className="text-[11px] text-white/22">{f}</span>
                        </div>
                      ))}
                    </div>
                    <button onClick={login} className="w-full py-3 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer hover:brightness-110" data-testid={`button-pricing-${t.name.toLowerCase()}`} style={{ background: t.hl ? "linear-gradient(135deg, #6366f1, #818cf8)" : "rgba(255,255,255,0.025)", color: t.hl ? "#fff" : "rgba(255,255,255,0.22)", border: t.hl ? "none" : "1px solid rgba(255,255,255,0.05)", boxShadow: t.hl ? "0 4px 16px rgba(99,102,241,0.2)" : "none", fontFamily: mono }}>
                      {t.cta}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="border-t border-white/[0.03] py-14 sm:py-18">
            <div className="max-w-xl mx-auto px-6 text-center">
              <h2 className="text-xl sm:text-2xl font-bold text-white/80 mb-3 tracking-tight">Ready to find your edge?</h2>
              <button onClick={() => login()} className="group inline-flex items-center gap-2 px-7 py-3.5 rounded-lg text-[11px] font-bold tracking-[0.08em] text-white cursor-pointer transition-all hover:translate-y-[-2px] mt-4" style={{ background: "linear-gradient(135deg, #6366f1, #818cf8)", boxShadow: "0 0 50px rgba(99,102,241,0.15), 0 4px 16px rgba(99,102,241,0.2)", border: "1px solid rgba(165,180,252,0.12)", fontFamily: mono }} data-testid="button-cta-bottom">
                LAUNCH TERMINAL
                <ChevronRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </section>

          <footer className="py-6 text-center" style={{ borderTop: "1px solid rgba(255,255,255,0.02)" }}>
            <p className="text-[8px] text-white/5 tracking-wider" style={{ fontFamily: mono }}>SIGNAL · NOT FINANCIAL ADVICE</p>
          </footer>
        </div>
      </div>
    </div>
  );
}
