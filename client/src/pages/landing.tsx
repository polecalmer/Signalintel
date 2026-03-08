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

const mono = "'JetBrains Mono', 'SF Mono', 'Fira Code', monospace";
const sans = "system-ui, -apple-system, sans-serif";

const c = {
  bg: "#07070c",
  w100: "#ffffff",
  w90: "rgba(255,255,255,0.9)",
  w80: "rgba(255,255,255,0.8)",
  w60: "rgba(255,255,255,0.6)",
  w50: "rgba(255,255,255,0.5)",
  w40: "rgba(255,255,255,0.4)",
  w25: "rgba(255,255,255,0.25)",
  w22: "rgba(255,255,255,0.22)",
  w20: "rgba(255,255,255,0.2)",
  w18: "rgba(255,255,255,0.18)",
  w15: "rgba(255,255,255,0.15)",
  w10: "rgba(255,255,255,0.1)",
  w08: "rgba(255,255,255,0.08)",
  w05: "rgba(255,255,255,0.05)",
  w04: "rgba(255,255,255,0.04)",
  w03: "rgba(255,255,255,0.03)",
  w02: "rgba(255,255,255,0.02)",
  emerald: "#34d399",
  emerald70: "rgba(52,211,153,0.7)",
  emeraldBg: "rgba(16,185,129,0.04)",
  red70: "rgba(248,113,113,0.7)",
  indigo: "#6366f1",
  indigoLight: "#818cf8",
  indigoText: "#a5b4fc",
  amber: "#fbbf24",
  slate: "#94a3b8",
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
    <div style={{ overflow: "hidden", background: "rgba(0,0,0,0.3)", borderBottom: `1px solid ${c.w03}` }}>
      <div style={{ display: "flex", alignItems: "center" }}>
        <div style={{ flexShrink: 0, padding: "8px 12px", display: "flex", alignItems: "center", gap: 6, borderRight: `1px solid ${c.w04}`, background: c.emeraldBg }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: c.emerald, animation: "pulse 2s cubic-bezier(0.4,0,0.6,1) infinite" }} />
          <span style={{ fontSize: 9, fontWeight: 700, color: c.emerald70, letterSpacing: "0.05em", fontFamily: mono }}>LIVE</span>
        </div>
        <div style={{ flex: 1, overflow: "hidden" }}>
          <div className="ticker-move" style={{ display: "flex", width: "max-content" }}>
            {all.map((x, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", flexShrink: 0, borderRight: `1px solid ${c.w02}` }}>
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

  return (
    <div style={{ minHeight: "100vh", color: c.w100, overflowY: "auto", fontFamily: sans, background: c.bg }}>
      <style>{`
        @keyframes tm { 0%{transform:translateX(0)} 100%{transform:translateX(-33.333%)} }
        .ticker-move { animation: tm 28s linear infinite; }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes float-up { 0%{opacity:0;transform:translateY(30px)} 100%{opacity:1;transform:translateY(0)} }
        .fade-in { animation: float-up 0.8s ease-out both; }
        .fade-d1 { animation-delay: 0.1s; }
        .fade-d2 { animation-delay: 0.25s; }
        .fade-d3 { animation-delay: 0.4s; }
        .fade-d4 { animation-delay: 0.55s; }
        .cta-btn:hover { transform: translateY(-2px); filter: brightness(1.1); }
      `}</style>

      <div style={{ position: "fixed", inset: 0, pointerEvents: "none", background: "radial-gradient(ellipse 900px 500px at 50% 0%, rgba(99,102,241,0.06) 0%, transparent 70%)" }} />

      <div style={{ position: "relative", zIndex: 10 }}>
        <header style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", padding: "12px 24px", position: "sticky", top: 0, zIndex: 50, background: "rgba(7,7,12,0.85)", backdropFilter: "blur(20px)", borderBottom: `1px solid ${c.w04}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <a href="#pricing" style={{ fontSize: 11, color: c.w25, textDecoration: "none", padding: "4px 12px" }} data-testid="link-nav-pricing">Pricing</a>
            <button onClick={() => login()} style={{ fontSize: 11, fontWeight: 600, padding: "8px 20px", color: c.w40, border: `1px solid ${c.w08}`, background: "transparent", cursor: "pointer", fontFamily: mono }} data-testid="button-header-login">
              SIGN IN
            </button>
          </div>
        </header>

        <Ticker />

        <section style={{ position: "relative", paddingTop: 64, paddingBottom: 0 }}>
          <div style={{ maxWidth: 720, margin: "0 auto", padding: "0 24px", textAlign: "center" }}>
            <img src="/signal-logo.png" alt="Signal" className="fade-in" style={{ height: 72, width: "auto", objectFit: "contain", margin: "0 auto 32px", display: "block", filter: "invert(1) brightness(2) drop-shadow(0 0 8px rgba(255,255,255,0.1))" }} />

            <h1 className="fade-in fade-d1" style={{ fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.95, marginBottom: 20, fontFamily: sans }}>
              <span style={{ display: "block", color: c.w100, fontSize: "clamp(2.5rem, 5vw, 4rem)" }}>Find the edge.</span>
              <span style={{ display: "block", fontSize: "clamp(2.5rem, 5vw, 4rem)", marginTop: 4 }}>
                <span style={{ color: c.w15 }}>Trade </span>
                <span style={{ display: "inline-block", minWidth: 60 }}>
                  <span style={{ color: tw.color }}>{tw.text}</span>
                  <span style={{ color: tw.color, fontWeight: 200, animation: "blink 1s step-end infinite" }}>_</span>
                </span>
              </span>
            </h1>

            <p className="fade-in fade-d2" style={{ fontSize: 16, color: c.w20, maxWidth: 420, margin: "0 auto 32px", lineHeight: 1.7, fontWeight: 300 }}>
              AI analysis meets live prediction markets. Real data, clear signals, no noise.
            </p>

            <div className="fade-in fade-d3">
              <button onClick={() => login()} className="cta-btn" style={{ display: "inline-flex", alignItems: "center", gap: 12, padding: "16px 32px", fontSize: 12, fontWeight: 700, letterSpacing: "0.08em", color: c.w100, cursor: "pointer", borderRadius: 8, background: `linear-gradient(135deg, ${c.indigo}, ${c.indigoLight})`, boxShadow: `0 0 60px rgba(99,102,241,0.15), 0 4px 20px rgba(99,102,241,0.25)`, border: `1px solid rgba(165,180,252,0.2)`, fontFamily: mono, transition: "all 0.3s" }} data-testid="button-create-wallet">
                LAUNCH TERMINAL
                <ArrowRight size={14} />
              </button>
              <div style={{ fontSize: 11, color: c.w10, marginTop: 12 }}>Free to start · Wallet auto-created</div>
            </div>
          </div>

          <div className="fade-in fade-d4" style={{ position: "relative", maxWidth: 1200, margin: "56px auto 0", padding: "0 16px" }}>
            <div style={{ position: "relative", borderRadius: 12, overflow: "hidden", boxShadow: `0 30px 100px -20px rgba(99,102,241,0.1), 0 0 0 1px ${c.w05}` }}>
              <img src="/screenshot-terminal.png" alt="Signal Terminal" style={{ width: "100%", height: "auto", display: "block" }} data-testid="img-hero-screenshot" />
            </div>
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 128, pointerEvents: "none", background: `linear-gradient(transparent, ${c.bg})` }} />
          </div>
        </section>

        <section id="pricing" style={{ borderTop: `1px solid ${c.w03}`, padding: "64px 0 96px" }}>
          <div style={{ maxWidth: 900, margin: "0 auto", padding: "0 24px" }}>
            <div style={{ textAlign: "center", marginBottom: 48 }}>
              <h2 style={{ fontSize: 28, fontWeight: 700, color: c.w90, marginBottom: 8, letterSpacing: "-0.02em", fontFamily: sans }}>Pricing</h2>
              <p style={{ fontSize: 14, color: c.w18, fontWeight: 300 }}>Start free. Upgrade when you're ready.</p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 20 }}>
              {([
                { name: "Free", price: "0", period: "forever", accent: c.slate, hl: false, features: ["Market overview", "Basic AI queries", "Signal voting", "5 queries / day"], cta: "Start Free" },
                { name: "Pro", price: "29", period: "/mo", accent: c.indigoLight, hl: true, features: ["Unlimited AI queries", "All AI personas", "Orderbook analysis", "Mispricing alerts", "Live context panel"], cta: "Start Trading" },
                { name: "Terminal", price: "99", period: "/mo", accent: c.amber, hl: false, features: ["Everything in Pro", "API access", "Priority execution", "Dedicated support", "Early access"], cta: "Contact Us" },
              ] as const).map((t) => (
                <div key={t.name} style={{ position: "relative", borderRadius: 12, padding: 24, display: "flex", flexDirection: "column", background: t.hl ? `linear-gradient(180deg, rgba(99,102,241,0.04), rgba(7,7,12,0.95))` : "rgba(255,255,255,0.01)", border: t.hl ? "1px solid rgba(99,102,241,0.12)" : `1px solid ${c.w04}`, boxShadow: t.hl ? "0 15px 50px -12px rgba(99,102,241,0.08)" : "none" }} data-testid={`card-pricing-${t.name.toLowerCase()}`}>
                  {t.hl && <div style={{ position: "absolute", top: 0, left: "25%", right: "25%", height: 1, background: `linear-gradient(90deg, transparent, ${c.indigoLight}, transparent)` }} />}
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <span style={{ fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", color: t.accent, opacity: 0.5, fontFamily: mono }}>{t.name}</span>
                      {t.hl && <span style={{ fontSize: 7, fontWeight: 700, color: c.indigoText, background: "rgba(99,102,241,0.1)", padding: "2px 6px", borderRadius: 9999, letterSpacing: "0.05em" }}>POPULAR</span>}
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline", gap: 2 }}>
                      <span style={{ fontSize: 10, color: c.w15 }}>$</span>
                      <span style={{ fontSize: 36, fontWeight: 900, color: c.w90, fontVariantNumeric: "tabular-nums", lineHeight: 1, fontFamily: mono }}>{t.price}</span>
                      <span style={{ fontSize: 11, color: c.w15, marginLeft: 4 }}>{t.period}</span>
                    </div>
                  </div>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
                    {t.features.map((f) => (
                      <div key={f} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Check size={12} style={{ flexShrink: 0, color: t.accent, opacity: 0.25 }} />
                        <span style={{ fontSize: 11, color: c.w22 }}>{f}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={login} className="cta-btn" style={{ width: "100%", padding: "12px 0", borderRadius: 8, fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", cursor: "pointer", transition: "all 0.2s", background: t.hl ? `linear-gradient(135deg, ${c.indigo}, ${c.indigoLight})` : "rgba(255,255,255,0.025)", color: t.hl ? c.w100 : c.w22, border: t.hl ? "none" : `1px solid ${c.w05}`, boxShadow: t.hl ? "0 4px 16px rgba(99,102,241,0.2)" : "none", fontFamily: mono }} data-testid={`button-pricing-${t.name.toLowerCase()}`}>
                    {t.cta}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section style={{ borderTop: `1px solid ${c.w03}`, padding: "56px 0" }}>
          <div style={{ maxWidth: 560, margin: "0 auto", padding: "0 24px", textAlign: "center" }}>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: c.w80, marginBottom: 12, letterSpacing: "-0.02em", fontFamily: sans }}>Ready to find your edge?</h2>
            <button onClick={() => login()} className="cta-btn" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "14px 28px", borderRadius: 8, fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: c.w100, cursor: "pointer", transition: "all 0.3s", marginTop: 16, background: `linear-gradient(135deg, ${c.indigo}, ${c.indigoLight})`, boxShadow: `0 0 50px rgba(99,102,241,0.15), 0 4px 16px rgba(99,102,241,0.2)`, border: `1px solid rgba(165,180,252,0.12)`, fontFamily: mono }} data-testid="button-cta-bottom">
              LAUNCH TERMINAL
              <ChevronRight size={13} />
            </button>
          </div>
        </section>

        <footer style={{ padding: "24px 0", textAlign: "center", borderTop: `1px solid ${c.w02}` }}>
          <p style={{ fontSize: 8, color: c.w05, letterSpacing: "0.05em", fontFamily: mono }}>SIGNAL · NOT FINANCIAL ADVICE</p>
        </footer>
      </div>
    </div>
  );
}
