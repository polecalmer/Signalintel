import { useState, useEffect, useMemo, useRef } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { ArrowRight, Check, ChevronRight } from "lucide-react";

function AnimatedLogo({ size = 160 }: { size?: number }) {
  const A = [50, 2] as const;
  const B = [88, 22] as const;
  const C = [88, 52] as const;
  const D = [50, 72] as const;
  const E = [12, 52] as const;
  const F = [12, 22] as const;
  const M = [50, 37] as const;

  const G = [69, 12] as const;
  const H = [31, 12] as const;
  const I2 = [69, 44.5] as const;
  const J = [31, 44.5] as const;
  const K = [50, 57] as const;
  const L = [50, 17] as const;

  const lines: [readonly [number, number], readonly [number, number]][] = [
    [A, B], [B, C], [C, D], [D, E], [E, F], [F, A],
    [A, M], [M, C], [M, E],
    [F, I2], [B, J],
    [H, G], [J, I2],
    [H, M], [G, M],
    [L, J], [L, I2],
    [M, K], [H, K], [G, K],
  ];

  const totalLines = lines.length;
  const drawDuration = 0.4;
  const stagger = 0.08;
  const totalDraw = stagger * totalLines + drawDuration;

  return (
    <div style={{ position: "relative", width: size, height: size, margin: "0 auto" }}>
      <div className="logo-glow" style={{ position: "absolute", inset: -40, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.1) 0%, transparent 70%)", pointerEvents: "none" }} />

      <svg viewBox="0 0 100 80" width={size} height={size * 0.8} style={{ display: "block", margin: "0 auto", position: "relative", zIndex: 2 }}>
        <defs>
          <linearGradient id="logoGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="rgba(165,180,252,0.9)" />
            <stop offset="100%" stopColor="rgba(129,140,248,0.6)" />
          </linearGradient>
        </defs>

        {lines.map(([from, to], i) => {
          const dx = to[0] - from[0];
          const dy = to[1] - from[1];
          const len = Math.sqrt(dx * dx + dy * dy);
          return (
            <line
              key={i}
              x1={from[0]} y1={from[1]}
              x2={to[0]} y2={to[1]}
              stroke="url(#logoGrad)"
              strokeWidth={1.2}
              strokeLinecap="round"
              style={{
                strokeDasharray: len,
                strokeDashoffset: len,
                animation: `draw-line ${drawDuration}s ease-out ${i * stagger}s forwards`,
              }}
            />
          );
        })}

        <circle
          cx={M[0]} cy={M[1]} r={2.5}
          fill="rgba(129,140,248,0.9)"
          style={{
            opacity: 0,
            transform: "scale(0)",
            transformOrigin: `${M[0]}px ${M[1]}px`,
            animation: `dot-pop 0.5s cubic-bezier(0.34,1.56,0.64,1) ${totalDraw}s forwards`,
          }}
        />

        <circle
          cx={M[0]} cy={M[1]} r={2.5}
          fill="none"
          stroke="rgba(129,140,248,0.3)"
          strokeWidth={1}
          style={{
            opacity: 0,
            transform: "scale(1)",
            transformOrigin: `${M[0]}px ${M[1]}px`,
            animation: `dot-ring ${2}s ease-out ${totalDraw + 0.3}s infinite`,
          }}
        />
      </svg>

      <div style={{ textAlign: "center", marginTop: 8, opacity: 0, animation: `fade-up 0.6s ease-out ${totalDraw + 0.2}s forwards` }}>
        <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.2em", color: "rgba(255,255,255,0.35)", fontFamily: mono }}>SIGNAL</span>
      </div>
    </div>
  );
}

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

function useCountUp(target: number, duration = 2000, prefix = "", suffix = "") {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started.current) {
        started.current = true;
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min((now - start) / duration, 1);
          const ease = 1 - Math.pow(1 - p, 3);
          setVal(Math.floor(ease * target));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }
    }, { threshold: 0.3 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [target, duration]);
  return { ref, display: `${prefix}${val.toLocaleString()}${suffix}` };
}

function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); obs.disconnect(); }
    }, { threshold: 0.15 });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return { ref, style: { opacity: visible ? 1 : 0, transform: visible ? "translateY(0)" : "translateY(40px)", transition: "opacity 0.8s ease-out, transform 0.8s ease-out" } };
}

const mono = "'JetBrains Mono', 'SF Mono', 'Fira Code', monospace";
const sans = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

const c = {
  bg: "#06060a",
  surface: "#0a0a12",
  w100: "#fff", w95: "rgba(255,255,255,0.95)", w90: "rgba(255,255,255,0.9)",
  w80: "rgba(255,255,255,0.8)", w60: "rgba(255,255,255,0.6)",
  w50: "rgba(255,255,255,0.5)", w40: "rgba(255,255,255,0.4)",
  w25: "rgba(255,255,255,0.25)", w20: "rgba(255,255,255,0.2)",
  w15: "rgba(255,255,255,0.15)", w12: "rgba(255,255,255,0.12)",
  w10: "rgba(255,255,255,0.1)", w08: "rgba(255,255,255,0.08)",
  w05: "rgba(255,255,255,0.05)", w03: "rgba(255,255,255,0.03)",
  indigo: "#6366f1", indigoLight: "#818cf8", indigoText: "#a5b4fc",
  emerald: "#34d399", emerald70: "rgba(52,211,153,0.7)",
  red70: "rgba(248,113,113,0.7)", amber: "#fbbf24", slate: "#94a3b8",
};

function Ticker() {
  const m = useMemo(() => [
    { n: "ARS", l: "Title", p: 28, ch: +2.1 }, { n: "LIV", l: "Top 4", p: 89, ch: +0.5 },
    { n: "CHE", l: "Top 4", p: 45, ch: -1.2 }, { n: "MCI", l: "Title", p: 35, ch: -3.4 },
    { n: "TOT", l: "Top 4", p: 36, ch: +1.8 }, { n: "NEW", l: "Top 4", p: 41, ch: -0.7 },
    { n: "AVL", l: "Top 4", p: 23, ch: +0.9 }, { n: "MUN", l: "Top 4", p: 12, ch: -2.1 },
    { n: "BOS", l: "NBA", p: 42, ch: +1.4 }, { n: "OKC", l: "NBA", p: 31, ch: +0.8 },
  ], []);
  const all = [...m, ...m, ...m];
  return (
    <div style={{ overflow: "hidden", background: "rgba(0,0,0,0.4)", borderBottom: `1px solid ${c.w03}` }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <div style={{ flexShrink: 0, padding: "8px 12px", display: "flex", alignItems: "center", gap: 6, borderRight: `1px solid ${c.w05}`, background: "rgba(16,185,129,0.04)" }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: c.emerald, animation: "pulse 2s cubic-bezier(0.4,0,0.6,1) infinite" }} />
          <span style={{ fontSize: 9, fontWeight: 700, color: c.emerald70, letterSpacing: "0.05em", fontFamily: mono }}>LIVE</span>
        </div>
        <div style={{ flex: 1, overflow: "hidden" }}>
          <div className="ticker-move" style={{ display: "flex", width: "max-content" }}>
            {all.map((x, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", flexShrink: 0, borderRight: `1px solid ${c.w03}` }}>
                <span style={{ fontSize: 10, fontWeight: 700, color: c.w40, fontFamily: mono }}>{x.n}</span>
                <span style={{ fontSize: 9, color: c.w15 }}>{x.l}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: c.w60, fontFamily: mono, fontVariantNumeric: "tabular-nums" }}>{x.p}¢</span>
                <span style={{ fontSize: 10, fontWeight: 700, fontFamily: mono, fontVariantNumeric: "tabular-nums", color: x.ch > 0 ? c.emerald70 : c.red70 }}>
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
  const tw = useTypewriter(WORDS);

  const stat1 = useCountUp(847, 2200, "", "+");
  const stat2 = useCountUp(12, 1800, "$", "M+");
  const stat3 = useCountUp(6, 1400, "", "");

  const rev1 = useScrollReveal();
  const rev2 = useScrollReveal();
  const rev3 = useScrollReveal();

  return (
    <div style={{ minHeight: "100vh", color: c.w100, fontFamily: sans, background: c.bg, overflowX: "hidden" }}>
      <style>{`
        @keyframes tm { 0%{transform:translateX(0)} 100%{transform:translateX(-33.333%)} }
        .ticker-move { animation: tm 28s linear infinite; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes hero-in { 0%{opacity:0;transform:translateY(50px) scale(0.97)} 100%{opacity:1;transform:translateY(0) scale(1)} }
        @keyframes draw-line { to{stroke-dashoffset:0} }
        @keyframes dot-pop { to{opacity:1;transform:scale(1)} }
        @keyframes dot-ring { 0%{opacity:0.6;transform:scale(1)} 100%{opacity:0;transform:scale(4)} }
        @keyframes fade-up { 0%{opacity:0;transform:translateY(8px)} 100%{opacity:1;transform:translateY(0)} }
        @keyframes logo-glow-pulse { 0%,100%{opacity:0.5;transform:scale(1)} 50%{opacity:1;transform:scale(1.05)} }
        .logo-glow { animation: logo-glow-pulse 4s ease-in-out 2.5s infinite; }
        .hero-anim { animation: hero-in 1s cubic-bezier(0.16,1,0.3,1) both; }
        .hero-d1 { animation-delay: 2.2s; }
        .hero-d2 { animation-delay: 2.4s; }
        .hero-d3 { animation-delay: 2.6s; }
        .hero-d4 { animation-delay: 2.8s; }
        .hero-d5 { animation-delay: 0.9s; }
        .cta-hover:hover { transform: translateY(-2px); box-shadow: 0 0 80px rgba(99,102,241,0.25), 0 8px 32px rgba(99,102,241,0.3) !important; }
        .link-hover:hover { color: rgba(255,255,255,0.7) !important; }
      `}</style>

      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }}>
        <div style={{ position: "absolute", top: "-20%", left: "50%", transform: "translateX(-50%)", width: 1200, height: 800, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(99,102,241,0.08) 0%, transparent 70%)", filter: "blur(60px)" }} />
        <div style={{ position: "absolute", top: "30%", left: "10%", width: 600, height: 600, borderRadius: "50%", background: "radial-gradient(ellipse, rgba(52,211,153,0.03) 0%, transparent 70%)", filter: "blur(80px)" }} />
      </div>

      <div style={{ position: "relative", zIndex: 1 }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 32px", position: "sticky", top: 0, zIndex: 50, background: "rgba(6,6,10,0.7)", backdropFilter: "blur(24px) saturate(1.8)", borderBottom: `1px solid ${c.w03}` }}>
          <img src="/signal-logo.png" alt="Signal" style={{ height: 36, width: "auto", objectFit: "contain", filter: "invert(1) brightness(2) drop-shadow(0 0 3px rgba(255,255,255,0.06))" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <a href="#pricing" className="link-hover" style={{ fontSize: 13, color: c.w25, textDecoration: "none", padding: "6px 14px", transition: "color 0.2s", fontWeight: 400 }} data-testid="link-nav-pricing">Pricing</a>
            <button onClick={() => login()} className="link-hover" style={{ fontSize: 13, fontWeight: 500, padding: "8px 20px", color: c.w40, background: "transparent", border: `1px solid ${c.w08}`, cursor: "pointer", borderRadius: 8, transition: "all 0.2s" }} data-testid="button-header-login">
              Sign in
            </button>
          </div>
        </header>

        <Ticker />

        <section style={{ paddingTop: 100, paddingBottom: 40, textAlign: "center", position: "relative" }}>
          <div style={{ maxWidth: 800, margin: "0 auto", padding: "0 24px" }}>
            <div style={{ marginBottom: 48 }}>
              <AnimatedLogo size={180} />
            </div>

            <h1 className="hero-anim hero-d1" style={{ fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.05, marginBottom: 24, fontFamily: sans }}>
              <span style={{ display: "block", color: c.w95, fontSize: "clamp(3rem, 6vw, 5rem)" }}>Find the edge.</span>
              <span style={{ display: "block", fontSize: "clamp(3rem, 6vw, 5rem)", marginTop: 4 }}>
                <span style={{ color: c.w12 }}>Trade </span>
                <span style={{ display: "inline-block", minWidth: 80 }}>
                  <span style={{ color: tw.color, fontWeight: 700 }}>{tw.text}</span>
                  <span style={{ color: tw.color, fontWeight: 200, animation: "blink 1s step-end infinite" }}>_</span>
                </span>
              </span>
            </h1>

            <p className="hero-anim hero-d2" style={{ fontSize: 18, color: c.w25, maxWidth: 480, margin: "0 auto 40px", lineHeight: 1.7, fontWeight: 300 }}>
              AI quantitative analysis meets live prediction markets. Three analytical personas. Real orderbook data.
            </p>

            <div className="hero-anim hero-d3" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 16 }}>
              <button onClick={() => login()} className="cta-hover" style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "14px 32px", fontSize: 15, fontWeight: 600, color: c.w100, cursor: "pointer", borderRadius: 12, background: `linear-gradient(135deg, ${c.indigo}, ${c.indigoLight})`, boxShadow: `0 0 60px rgba(99,102,241,0.12), 0 4px 20px rgba(99,102,241,0.2)`, border: "none", transition: "all 0.3s" }} data-testid="button-create-wallet">
                Launch Terminal
                <ArrowRight size={16} />
              </button>
              <a href="#pricing" className="link-hover" style={{ fontSize: 15, color: c.w25, textDecoration: "none", padding: "14px 24px", fontWeight: 400, transition: "color 0.2s" }}>
                View pricing
              </a>
            </div>

            <p className="hero-anim hero-d4" style={{ fontSize: 12, color: c.w10, marginTop: 20 }}>
              Free to start · Wallet auto-created · No credit card
            </p>
          </div>
        </section>

        <section className="hero-anim hero-d4" style={{ maxWidth: 1100, margin: "20px auto 0", padding: "0 20px" }}>
          <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", border: `1px solid ${c.w05}`, boxShadow: `0 40px 120px -30px rgba(99,102,241,0.1), 0 0 0 1px ${c.w03}` }}>
            <img src="/screenshot-terminal.png" alt="Signal Terminal" style={{ width: "100%", height: "auto", display: "block" }} data-testid="img-hero-screenshot" />
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 160, pointerEvents: "none", background: `linear-gradient(transparent, ${c.bg})` }} />
          </div>
        </section>

        <section ref={rev1.ref} style={{ ...rev1.style, padding: "100px 24px 80px", maxWidth: 900, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1, background: c.w03, borderRadius: 16, overflow: "hidden", border: `1px solid ${c.w05}` }}>
            {[
              { ref: stat1.ref, value: stat1.display, label: "Active markets", sub: "Across 6 leagues" },
              { ref: stat2.ref, value: stat2.display, label: "Trading volume", sub: "Last 30 days" },
              { ref: stat3.ref, value: stat3.display, label: "Competitions", sub: "EPL · UCL · La Liga · Serie A · NBA · NFL" },
            ].map((s, i) => (
              <div key={i} ref={s.ref} style={{ padding: "40px 32px", background: c.surface, textAlign: "center" }}>
                <div style={{ fontSize: 44, fontWeight: 800, color: c.w95, fontFamily: mono, fontVariantNumeric: "tabular-nums", lineHeight: 1, marginBottom: 10, letterSpacing: "-0.03em" }}>
                  {s.value}
                </div>
                <div style={{ fontSize: 14, color: c.w40, fontWeight: 500, marginBottom: 4 }}>{s.label}</div>
                <div style={{ fontSize: 11, color: c.w12 }}>{s.sub}</div>
              </div>
            ))}
          </div>
        </section>

        <section ref={rev2.ref} style={{ ...rev2.style, padding: "40px 24px 120px", maxWidth: 900, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 }}>
            {[
              { src: "/screenshot-scout.png", label: "AI Intelligence" },
              { src: "/screenshot-quant.png", label: "Quantitative Analysis" },
              { src: "/screenshot-markets.png", label: "Live Markets" },
              { src: "/screenshot-analytics.png", label: "League Analytics" },
            ].map((s) => (
              <div key={s.src} onClick={() => login()} style={{ borderRadius: 12, overflow: "hidden", cursor: "pointer", border: `1px solid ${c.w05}`, transition: "all 0.4s cubic-bezier(0.16,1,0.3,1)", background: c.surface }} data-testid={`card-shot-${s.label.toLowerCase().replace(/\s/g, "-")}`}
                onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.borderColor = c.w10; e.currentTarget.style.boxShadow = "0 20px 60px -15px rgba(0,0,0,0.5)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.borderColor = c.w05; e.currentTarget.style.boxShadow = "none"; }}
              >
                <img src={s.src} alt={s.label} style={{ width: "100%", height: "auto", display: "block" }} />
              </div>
            ))}
          </div>
        </section>

        <section id="pricing" ref={rev3.ref} style={{ ...rev3.style, borderTop: `1px solid ${c.w03}`, padding: "100px 24px" }}>
          <div style={{ maxWidth: 900, margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: 64 }}>
              <h2 style={{ fontSize: 40, fontWeight: 700, color: c.w90, marginBottom: 12, letterSpacing: "-0.03em", fontFamily: sans }}>Pricing</h2>
              <p style={{ fontSize: 16, color: c.w20, fontWeight: 300 }}>Start free. Upgrade when you need more signal.</p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1, background: c.w03, borderRadius: 16, overflow: "hidden", border: `1px solid ${c.w05}` }}>
              {([
                { name: "Free", price: "0", period: "forever", accent: c.slate, hl: false, features: ["Market overview", "Basic AI queries", "Signal voting", "5 queries / day"], cta: "Start Free" },
                { name: "Pro", price: "29", period: "/mo", accent: c.indigoLight, hl: true, features: ["Unlimited AI queries", "All AI personas", "Orderbook analysis", "Mispricing alerts", "Live context panel"], cta: "Start Trading" },
                { name: "Terminal", price: "99", period: "/mo", accent: c.amber, hl: false, features: ["Everything in Pro", "API access", "Priority execution", "Dedicated support", "Early access"], cta: "Contact Us" },
              ] as const).map((t) => (
                <div key={t.name} style={{ position: "relative", padding: "40px 28px", display: "flex", flexDirection: "column", background: t.hl ? "linear-gradient(180deg, rgba(99,102,241,0.06), rgba(10,10,18,1))" : c.surface }} data-testid={`card-pricing-${t.name.toLowerCase()}`}>
                  {t.hl && <div style={{ position: "absolute", top: 0, left: "15%", right: "15%", height: 2, background: `linear-gradient(90deg, transparent, ${c.indigoLight}, transparent)`, borderRadius: 2 }} />}
                  <div style={{ marginBottom: 28 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: t.accent, opacity: 0.6, fontFamily: mono }}>{t.name}</span>
                      {t.hl && <span style={{ fontSize: 9, fontWeight: 700, color: c.indigoText, background: "rgba(99,102,241,0.1)", padding: "3px 8px", borderRadius: 9999, letterSpacing: "0.04em" }}>POPULAR</span>}
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline" }}>
                      <span style={{ fontSize: 12, color: c.w15, marginRight: 2, fontFamily: mono }}>$</span>
                      <span style={{ fontSize: 48, fontWeight: 800, color: c.w95, fontVariantNumeric: "tabular-nums", lineHeight: 1, fontFamily: mono }}>{t.price}</span>
                      <span style={{ fontSize: 14, color: c.w15, marginLeft: 6 }}>{t.period}</span>
                    </div>
                  </div>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 12, marginBottom: 32 }}>
                    {t.features.map((f) => (
                      <div key={f} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <Check size={14} style={{ flexShrink: 0, color: t.accent, opacity: 0.3 }} />
                        <span style={{ fontSize: 13, color: c.w25 }}>{f}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={login} className="cta-hover" style={{ width: "100%", padding: "14px 0", borderRadius: 10, fontSize: 13, fontWeight: 600, cursor: "pointer", transition: "all 0.3s", background: t.hl ? `linear-gradient(135deg, ${c.indigo}, ${c.indigoLight})` : c.w03, color: t.hl ? c.w100 : c.w25, border: t.hl ? "none" : `1px solid ${c.w05}`, boxShadow: t.hl ? "0 4px 20px rgba(99,102,241,0.2)" : "none" }} data-testid={`button-pricing-${t.name.toLowerCase()}`}>
                    {t.cta}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section style={{ borderTop: `1px solid ${c.w03}`, padding: "80px 24px" }}>
          <div style={{ maxWidth: 520, margin: "0 auto", textAlign: "center" }}>
            <h2 style={{ fontSize: 32, fontWeight: 700, color: c.w80, marginBottom: 16, letterSpacing: "-0.03em", fontFamily: sans }}>Ready to find your edge?</h2>
            <p style={{ fontSize: 15, color: c.w15, marginBottom: 32, lineHeight: 1.6 }}>Join hundreds of traders using Signal to surface mispriced markets.</p>
            <button onClick={() => login()} className="cta-hover" style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "14px 32px", borderRadius: 12, fontSize: 15, fontWeight: 600, color: c.w100, cursor: "pointer", transition: "all 0.3s", background: `linear-gradient(135deg, ${c.indigo}, ${c.indigoLight})`, boxShadow: `0 0 60px rgba(99,102,241,0.12), 0 4px 20px rgba(99,102,241,0.2)`, border: "none" }} data-testid="button-cta-bottom">
              Launch Terminal
              <ChevronRight size={16} />
            </button>
          </div>
        </section>

        <footer style={{ padding: "32px 24px", borderTop: `1px solid ${c.w03}`, display: "flex", alignItems: "center", justifyContent: "space-between", maxWidth: 900, margin: "0 auto" }}>
          <img src="/signal-logo.png" alt="Signal" style={{ height: 20, width: "auto", objectFit: "contain", filter: "invert(1) brightness(2)", opacity: 0.15 }} />
          <p style={{ fontSize: 10, color: c.w08, letterSpacing: "0.05em", fontFamily: mono }}>NOT FINANCIAL ADVICE</p>
        </footer>
      </div>
    </div>
  );
}
