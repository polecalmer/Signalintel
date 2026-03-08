import { useState, useEffect, useMemo, useRef } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { ArrowRight, Check, ChevronRight } from "lucide-react";

function AnimatedLogo({ size = 160 }: { size?: number }) {
  const w = 120, h = 112;
  const T  = [60, 0];
  const UR = [120, 26];
  const LR = [120, 86];
  const B  = [60, 112];
  const LL = [0, 86];
  const UL = [0, 26];

  const edges: [number[], number[]][] = [
    [T, UL], [T, UR], [UL, LL], [UR, LR], [LL, B], [LR, B],
    [T, B], [UL, LR], [UR, LL],
    [UL, UR], [UL, B], [UR, B],
  ];

  const lens = useMemo(() => edges.map(([a, b]) => {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    return Math.sqrt(dx * dx + dy * dy);
  }), []);

  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const DRAW_DUR = 2800;
    const DOT_DELAY = 3200;
    const BEEP1_T = 3600;
    const BEEP2_T = 4000;
    const SETTLE_T = 4600;
    const BREATH_CYCLE = 5000;

    const ease = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
    const smoothstep = (lo: number, hi: number, t: number) => {
      const x = clamp01((t - lo) / (hi - lo));
      return x * x * (3 - 2 * x);
    };

    let raf: number;
    const start = performance.now();

    const tick = (now: number) => {
      const svg = svgRef.current;
      if (!svg) { raf = requestAnimationFrame(tick); return; }

      const t = now - start;
      const lines = svg.querySelectorAll("line");
      const dot = svg.querySelector("circle");
      const count = lines.length;

      lines.forEach((line, i) => {
        const stagger = i / count;
        const lineStart = stagger * DRAW_DUR * 0.5;
        const lineEnd = lineStart + DRAW_DUR * 0.6;
        const drawProgress = ease(clamp01((t - lineStart) / (lineEnd - lineStart)));
        const len = lens[i];

        const offset = len * (1 - drawProgress);
        const opacity = smoothstep(lineStart, lineStart + 400, t) * 0.55;

        line.setAttribute("stroke-dashoffset", String(offset));
        line.setAttribute("stroke-opacity", String(opacity));
      });

      if (dot) {
        const dotFade = smoothstep(DOT_DELAY, DOT_DELAY + 300, t);
        const settled = t > SETTLE_T;

        const beep1 = Math.exp(-Math.pow((t - BEEP1_T) / 120, 2));
        const beep2 = Math.exp(-Math.pow((t - BEEP2_T) / 120, 2));
        const pulse = Math.max(beep1, beep2 * 0.85);

        const breathT = settled ? ((t - SETTLE_T) % BREATH_CYCLE) / BREATH_CYCLE : 0;
        const breath = settled ? Math.sin(breathT * Math.PI * 2) * 0.15 : 0;

        const r = 2.5 + pulse * 3 + breath;
        const opacity = dotFade;
        const glow = pulse > 0.05 ? pulse * 0.6 : (settled ? 0.05 + breath * 0.15 : 0);

        dot.setAttribute("r", String(Math.max(0, r)));
        dot.setAttribute("opacity", String(opacity));
        dot.setAttribute("filter", glow > 0.02 ? `drop-shadow(0 0 ${2 + glow * 8}px rgba(255,255,255,${glow}))` : "none");
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div style={{ width: size, height: size * (h / w), display: "flex", alignItems: "center", justifyContent: "center" }}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${w} ${h}`}
        width={size}
        height={size * (h / w)}
        fill="none"
      >
        {edges.map(([a, b], i) => (
          <line
            key={i}
            x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}
            stroke="rgba(255,255,255,1)"
            strokeWidth={1.2}
            strokeLinecap="round"
            strokeDasharray={lens[i]}
            strokeDashoffset={lens[i]}
            strokeOpacity={0}
          />
        ))}
        <circle cx={60} cy={56} r={0} fill="white" opacity={0} />
      </svg>
    </div>
  );
}

const WORDS = [
  { text: "EPL", color: "#818cf8" },
  { text: "NBA", color: "#60a5fa" },
  { text: "NFL", color: "#34d399" },
  { text: "Your Favourite Sport", color: "#a78bfa" },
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

function HeroDemo() {
  const [step, setStep] = useState(0);
  const [aiText, setAiText] = useState("");
  const [cursorPos, setCursorPos] = useState({ x: 60, y: 70 });

  const fullAnalysis = `Arsenal's title odds at 28¢ look underpriced. Monte Carlo simulation across 10,000 scenarios gives them a 34.2% implied probability — a 6.2% edge over the current market.

Key signals:
• xG differential: +1.42/90 (league best)
• Form momentum: W7 in last 8, only loss to MCI away
• Fixture difficulty (next 5 GWs): 2.1 avg — softest in top 4
• Crowd conviction: 73% buy-side pressure, ownership trending ↑4.2% this week

Risk factors: Saka injury concern (70% match fitness), North London Derby GW31. But the Kelly Criterion suggests a 12.4% allocation at these odds.

Verdict: STRONG BUY at current price. Target exit: 38-42¢.`;

  useEffect(() => {
    const timeline = [
      { delay: 1200, action: () => { setCursorPos({ x: 75, y: 45 }); } },
      { delay: 2000, action: () => { setStep(1); setCursorPos({ x: 82, y: 55 }); } },
      { delay: 2800, action: () => { setCursorPos({ x: 70, y: 62 }); } },
      { delay: 3600, action: () => { setStep(2); setCursorPos({ x: 55, y: 35 }); } },
      { delay: 4200, action: () => { setStep(3); } },
    ];

    const timers = timeline.map(t => setTimeout(t.action, t.delay));

    let charTimer: ReturnType<typeof setTimeout>;
    const typeOut = (i: number) => {
      if (i <= fullAnalysis.length) {
        setAiText(fullAnalysis.slice(0, i));
        charTimer = setTimeout(() => typeOut(i + 1), 12 + Math.random() * 8);
      }
    };
    const startTyping = setTimeout(() => typeOut(0), 4800);

    return () => { timers.forEach(clearTimeout); clearTimeout(startTyping); clearTimeout(charTimer); };
  }, []);

  const m = "'JetBrains Mono', monospace";

  return (
    <div style={{ width: "100%", aspectRatio: "16/9", background: "#08080e", borderRadius: 12, overflow: "hidden", position: "relative", fontFamily: m }}>
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 32, background: "rgba(255,255,255,0.02)", borderBottom: "1px solid rgba(255,255,255,0.06)", display: "flex", alignItems: "center", padding: "0 12px", gap: 6 }}>
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "rgba(255,255,255,0.08)" }} />
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "rgba(255,255,255,0.08)" }} />
        <div style={{ width: 8, height: 8, borderRadius: "50%", background: "rgba(255,255,255,0.08)" }} />
        <div style={{ flex: 1, textAlign: "center", fontSize: 9, color: "rgba(255,255,255,0.2)", letterSpacing: "0.05em" }}>SIGNAL · MARKETS</div>
      </div>

      <div style={{ display: "flex", height: "calc(100% - 32px)", marginTop: 32 }}>
        <div style={{ flex: step >= 2 ? "0 0 45%" : "1", transition: "flex 0.6s cubic-bezier(0.16,1,0.3,1)", padding: "16px 14px", overflow: "hidden", borderRight: step >= 2 ? "1px solid rgba(255,255,255,0.06)" : "none" }}>
          <div style={{ fontSize: 9, color: "rgba(255,255,255,0.3)", letterSpacing: "0.1em", marginBottom: 10, fontWeight: 600 }}>EPL MARKETS</div>

          {[
            { team: "ARS", label: "Arsenal to win EPL", yes: 28, no: 72, vol: "$2.1M", hot: true },
            { team: "LIV", label: "Liverpool to win EPL", yes: 35, no: 65, vol: "$1.8M", hot: false },
            { team: "MCI", label: "Man City Top 4", yes: 67, no: 33, vol: "$890K", hot: false },
          ].map((mkt, i) => (
            <div key={i} style={{
              padding: "10px 12px", marginBottom: 6, borderRadius: 8,
              background: step >= 1 && i === 0 ? "rgba(99,102,241,0.08)" : "rgba(255,255,255,0.02)",
              border: `1px solid ${step >= 1 && i === 0 ? "rgba(99,102,241,0.25)" : "rgba(255,255,255,0.04)"}`,
              transition: "all 0.4s ease",
              transform: step >= 2 && i > 0 ? "scale(0.97)" : "none",
              opacity: step >= 2 && i > 0 ? 0.5 : 1,
            }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.8)" }}>{mkt.team}</span>
                  <span style={{ fontSize: 9, color: "rgba(255,255,255,0.35)" }}>{mkt.label}</span>
                </div>
                <span style={{ fontSize: 8, color: "rgba(255,255,255,0.15)" }}>{mkt.vol}</span>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <div style={{ flex: 1, padding: "5px 0", textAlign: "center", borderRadius: 4, fontSize: 11, fontWeight: 700, background: "rgba(52,211,153,0.08)", color: "rgba(52,211,153,0.8)", border: "1px solid rgba(52,211,153,0.15)" }}>
                  Yes {mkt.yes}¢
                </div>
                <div style={{ flex: 1, padding: "5px 0", textAlign: "center", borderRadius: 4, fontSize: 11, fontWeight: 700, background: "rgba(248,113,113,0.08)", color: "rgba(248,113,113,0.7)", border: "1px solid rgba(248,113,113,0.12)" }}>
                  No {mkt.no}¢
                </div>
              </div>
              {step >= 1 && i === 0 && (
                <div style={{ marginTop: 8, display: "flex", gap: 6, animation: "hero-in 0.4s ease both" }}>
                  <div style={{ padding: "4px 10px", borderRadius: 4, fontSize: 8, fontWeight: 600, background: "rgba(99,102,241,0.15)", color: "#818cf8", border: "1px solid rgba(99,102,241,0.2)", letterSpacing: "0.03em" }}>
                    ⚡ ANALYZE WITH SCOUT
                  </div>
                  <div style={{ padding: "4px 10px", borderRadius: 4, fontSize: 8, fontWeight: 600, background: "rgba(255,255,255,0.03)", color: "rgba(255,255,255,0.3)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    TRADE ON POLYMARKET →
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {step >= 2 && (
          <div style={{ flex: 1, padding: "14px 14px", overflow: "hidden", animation: "hero-in 0.5s cubic-bezier(0.16,1,0.3,1) both" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
              <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#6366f1", boxShadow: "0 0 8px rgba(99,102,241,0.4)" }} />
              <span style={{ fontSize: 9, fontWeight: 700, color: "#818cf8", letterSpacing: "0.08em" }}>SCOUT · MONEYBALL MODE</span>
            </div>
            <div style={{ fontSize: 9, color: "rgba(255,255,255,0.15)", marginBottom: 8 }}>Analyzing: Arsenal to win EPL @ 28¢</div>

            {step >= 3 && (
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.55)", lineHeight: 1.65, whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
                {aiText}
                <span style={{ display: "inline-block", width: 5, height: 12, background: "#6366f1", marginLeft: 1, animation: "blink 1s step-end infinite", verticalAlign: "text-bottom" }} />
              </div>
            )}

            {step >= 3 && aiText.length > 200 && (
              <div style={{ marginTop: 12, padding: "8px 10px", borderRadius: 6, background: "rgba(52,211,153,0.06)", border: "1px solid rgba(52,211,153,0.12)", animation: "hero-in 0.4s ease both" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 8, fontWeight: 700, color: "rgba(52,211,153,0.8)", letterSpacing: "0.05em" }}>SIGNAL VERDICT</span>
                  <span style={{ fontSize: 9, fontWeight: 800, color: "#34d399" }}>STRONG BUY</span>
                </div>
                <div style={{ fontSize: 8, color: "rgba(255,255,255,0.25)", marginTop: 3 }}>Edge: +6.2% · Kelly: 12.4% · Target: 38-42¢</div>
              </div>
            )}
          </div>
        )}
      </div>

      <div style={{
        position: "absolute",
        left: `${cursorPos.x}%`, top: `${cursorPos.y}%`,
        width: 12, height: 12,
        transition: "all 0.8s cubic-bezier(0.16,1,0.3,1)",
        pointerEvents: "none", zIndex: 10,
        filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.5))",
      }}>
        <svg viewBox="0 0 16 16" fill="none" width="12" height="12">
          <path d="M1 1L1 12L4.5 8.5L8 14L10 13L6.5 7L11 7L1 1Z" fill="white" stroke="rgba(0,0,0,0.3)" strokeWidth="0.5" />
        </svg>
      </div>
    </div>
  );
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

  useEffect(() => {
    window.scrollTo(0, 0);
    if (window.location.hash) {
      history.replaceState(null, "", window.location.pathname);
    }
  }, []);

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

        .hero-anim { animation: hero-in 1s cubic-bezier(0.16,1,0.3,1) both; }
        .hero-d1 { animation-delay: 1.6s; }
        .hero-d2 { animation-delay: 1.8s; }
        .hero-d3 { animation-delay: 2.0s; }
        .hero-d4 { animation-delay: 2.2s; }
        .cta-hover:hover { transform: translateY(-2px); box-shadow: 0 0 80px rgba(99,102,241,0.25), 0 8px 32px rgba(99,102,241,0.3) !important; }
        .link-hover:hover { color: rgba(255,255,255,0.7) !important; }

        .feature-card {
          transition: transform 0.5s cubic-bezier(0.16,1,0.3,1), border-color 0.4s ease, box-shadow 0.5s ease;
        }
        .feature-card:hover {
          transform: scale(1.04) translateY(-6px);
          border-color: rgba(99,102,241,0.25) !important;
          box-shadow: 0 24px 80px -20px rgba(99,102,241,0.15), 0 0 0 1px rgba(99,102,241,0.08);
          z-index: 10;
        }
        .feature-card:hover .feature-card-img {
          transform: scale(1.03);
          filter: brightness(0.6);
        }
        .feature-card:hover .feature-card-overlay {
          opacity: 1 !important;
        }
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

        <section style={{ paddingTop: 56, paddingBottom: 24, position: "relative" }}>
          <div style={{ maxWidth: 780, margin: "0 auto", padding: "0 24px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 40 }}>
              <div className="hero-anim hero-d1" style={{ flexShrink: 0 }}>
                <AnimatedLogo size={140} />
              </div>

              <div>
                <h1 className="hero-anim hero-d1" style={{ fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.1, marginBottom: 16, fontFamily: sans }}>
                  <span style={{ display: "block", color: c.w95, fontSize: 42 }}>Find Your Edge.</span>
                  <span style={{ display: "block", fontSize: 42, marginTop: 2 }}>
                    <span style={{ color: c.w12 }}>Trade </span>
                    <span style={{ display: "inline-block", minWidth: 60 }}>
                      <span style={{ color: tw.color, fontWeight: 700 }}>{tw.text}</span>
                      <span style={{ color: tw.color, fontWeight: 200, animation: "blink 1s step-end infinite" }}>_</span>
                    </span>
                  </span>
                </h1>

                <p className="hero-anim hero-d2" style={{ fontSize: 15, color: c.w25, maxWidth: 400, lineHeight: 1.7, fontWeight: 300, marginBottom: 28 }}>
                  Access Your Edge. Express Your Intuition. Win.
                </p>

                <div className="hero-anim hero-d3" style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <button onClick={() => login()} className="cta-hover" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 28px", fontSize: 14, fontWeight: 600, color: c.w100, cursor: "pointer", borderRadius: 10, background: `linear-gradient(135deg, ${c.indigo}, ${c.indigoLight})`, boxShadow: `0 0 60px rgba(99,102,241,0.12), 0 4px 20px rgba(99,102,241,0.2)`, border: "none", transition: "all 0.3s" }} data-testid="button-create-wallet">
                    Launch Terminal
                    <ArrowRight size={14} />
                  </button>
                  <a href="#pricing" className="link-hover" style={{ fontSize: 14, color: c.w25, textDecoration: "none", padding: "12px 20px", fontWeight: 400, transition: "color 0.2s" }}>
                    View pricing
                  </a>
                </div>


              </div>
            </div>
          </div>
        </section>

        <section className="hero-anim hero-d4" style={{ maxWidth: 960, margin: "12px auto 0", padding: "0 20px" }}>
          <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", border: `1px solid ${c.w05}`, boxShadow: `0 40px 120px -30px rgba(99,102,241,0.1), 0 0 0 1px ${c.w03}` }} data-testid="hero-demo">
            <HeroDemo />
            <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 80, pointerEvents: "none", background: `linear-gradient(transparent, ${c.bg})` }} />
          </div>
        </section>

        <section ref={rev1.ref} style={{ ...rev1.style, padding: "60px 24px 40px", maxWidth: 800, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1, background: c.w03, borderRadius: 14, overflow: "hidden", border: `1px solid ${c.w05}` }}>
            {[
              { ref: stat1.ref, value: stat1.display, label: "Active markets", sub: "Across 6 leagues" },
              { ref: stat2.ref, value: stat2.display, label: "Trading volume", sub: "Last 30 days" },
              { ref: stat3.ref, value: stat3.display, label: "Competitions", sub: "EPL · UCL · La Liga · Serie A · NBA · NFL" },
            ].map((s, i) => (
              <div key={i} ref={s.ref} style={{ padding: "28px 24px", background: c.surface, textAlign: "center" }}>
                <div style={{ fontSize: 32, fontWeight: 800, color: c.w95, fontFamily: mono, fontVariantNumeric: "tabular-nums", lineHeight: 1, marginBottom: 8, letterSpacing: "-0.03em" }}>
                  {s.value}
                </div>
                <div style={{ fontSize: 12, color: c.w40, fontWeight: 500, marginBottom: 3 }}>{s.label}</div>
                <div style={{ fontSize: 10, color: c.w12 }}>{s.sub}</div>
              </div>
            ))}
          </div>
        </section>

        <section ref={rev2.ref} style={{ ...rev2.style, padding: "32px 24px 60px", maxWidth: 800, margin: "0 auto" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 16 }}>
            {[
              { src: "/screenshot-scout.png", label: "AI Intelligence", tag: "SCOUT", desc: "Three AI personas — Scout, Coach, Moneyball — analyze players, fixtures, and transfers with tool-use architecture and hallucination firewall." },
              { src: "/screenshot-quant.png", label: "Quantitative Analysis", tag: "QUANT", desc: "Monte Carlo projections, Kelly criterion sizing, orderbook depth analysis, and market microstructure — real edge detection for prediction markets." },
              { src: "/screenshot-markets.png", label: "Live Markets", tag: "MARKETS", desc: "Real-time Polymarket odds across EPL, UCL, La Liga, Serie A, NBA, and NFL — with signal voting and crowd sentiment overlays." },
              { src: "/screenshot-analytics.png", label: "League Analytics", tag: "LEAGUE", desc: "Mini-league rankings with estimated live scoring, manager comparison charts, chip tracking, and GW-by-GW performance breakdowns." },
            ].map((s) => (
              <div key={s.src} onClick={() => login()} className="feature-card" style={{ position: "relative", borderRadius: 12, overflow: "hidden", cursor: "pointer", border: `1px solid ${c.w05}`, background: c.surface }} data-testid={`card-shot-${s.label.toLowerCase().replace(/\s/g, "-")}`}>
                <img src={s.src} alt={s.label} style={{ width: "100%", height: "auto", display: "block", transition: "transform 0.5s cubic-bezier(0.16,1,0.3,1), filter 0.5s ease" }} className="feature-card-img" />
                <div className="feature-card-overlay" style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 20, opacity: 0, transition: "opacity 0.4s ease" }}>
                  <div style={{ position: "absolute", inset: 0, background: "linear-gradient(0deg, rgba(6,6,10,0.92) 0%, rgba(6,6,10,0.6) 40%, rgba(6,6,10,0.1) 100%)", pointerEvents: "none" }} />
                  <div style={{ position: "relative", zIndex: 2 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.12em", color: c.indigoLight, fontFamily: mono, background: "rgba(99,102,241,0.12)", padding: "3px 8px", borderRadius: 4 }}>{s.tag}</span>
                      <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${c.w08}, transparent)` }} />
                    </div>
                    <p style={{ fontSize: 12, color: c.w50, lineHeight: 1.6, fontWeight: 400, margin: 0 }}>{s.desc}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="pricing" ref={rev3.ref} style={{ ...rev3.style, borderTop: `1px solid ${c.w03}`, padding: "60px 24px" }}>
          <div style={{ maxWidth: 800, margin: "0 auto" }}>
            <div style={{ textAlign: "center", marginBottom: 40 }}>
              <h2 style={{ fontSize: 28, fontWeight: 700, color: c.w90, marginBottom: 8, letterSpacing: "-0.03em", fontFamily: sans }}>Pricing</h2>
              <p style={{ fontSize: 14, color: c.w20, fontWeight: 300 }}>Start free. Upgrade when you need more signal.</p>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 1, background: c.w03, borderRadius: 14, overflow: "hidden", border: `1px solid ${c.w05}` }}>
              {([
                { name: "Free", price: "0", period: "forever", accent: c.slate, hl: false, features: ["Market overview", "Basic AI queries", "Signal voting", "5 queries / day"], cta: "Start Free" },
                { name: "Pro", price: "29", period: "/mo", accent: c.indigoLight, hl: true, features: ["Unlimited AI queries", "All AI personas", "Orderbook analysis", "Mispricing alerts", "Live context panel"], cta: "Start Trading" },
                { name: "Terminal", price: "99", period: "/mo", accent: c.amber, hl: false, features: ["Everything in Pro", "API access", "Priority execution", "Dedicated support", "Early access"], cta: "Contact Us" },
              ] as const).map((t) => (
                <div key={t.name} style={{ position: "relative", padding: "28px 22px", display: "flex", flexDirection: "column", background: t.hl ? "linear-gradient(180deg, rgba(99,102,241,0.06), rgba(10,10,18,1))" : c.surface }} data-testid={`card-pricing-${t.name.toLowerCase()}`}>
                  {t.hl && <div style={{ position: "absolute", top: 0, left: "15%", right: "15%", height: 2, background: `linear-gradient(90deg, transparent, ${c.indigoLight}, transparent)`, borderRadius: 2 }} />}
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
                      <span style={{ fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.08em", color: t.accent, opacity: 0.6, fontFamily: mono }}>{t.name}</span>
                      {t.hl && <span style={{ fontSize: 8, fontWeight: 700, color: c.indigoText, background: "rgba(99,102,241,0.1)", padding: "2px 7px", borderRadius: 9999, letterSpacing: "0.04em" }}>POPULAR</span>}
                    </div>
                    <div style={{ display: "flex", alignItems: "baseline" }}>
                      <span style={{ fontSize: 11, color: c.w15, marginRight: 2, fontFamily: mono }}>$</span>
                      <span style={{ fontSize: 36, fontWeight: 800, color: c.w95, fontVariantNumeric: "tabular-nums", lineHeight: 1, fontFamily: mono }}>{t.price}</span>
                      <span style={{ fontSize: 12, color: c.w15, marginLeft: 4 }}>{t.period}</span>
                    </div>
                  </div>
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10, marginBottom: 24 }}>
                    {t.features.map((f) => (
                      <div key={f} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Check size={12} style={{ flexShrink: 0, color: t.accent, opacity: 0.3 }} />
                        <span style={{ fontSize: 12, color: c.w25 }}>{f}</span>
                      </div>
                    ))}
                  </div>
                  <button onClick={login} className="cta-hover" style={{ width: "100%", padding: "11px 0", borderRadius: 8, fontSize: 12, fontWeight: 600, cursor: "pointer", transition: "all 0.3s", background: t.hl ? `linear-gradient(135deg, ${c.indigo}, ${c.indigoLight})` : c.w03, color: t.hl ? c.w100 : c.w25, border: t.hl ? "none" : `1px solid ${c.w05}`, boxShadow: t.hl ? "0 4px 20px rgba(99,102,241,0.2)" : "none" }} data-testid={`button-pricing-${t.name.toLowerCase()}`}>
                    {t.cta}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section style={{ borderTop: `1px solid ${c.w03}`, padding: "48px 24px" }}>
          <div style={{ maxWidth: 460, margin: "0 auto", textAlign: "center" }}>
            <h2 style={{ fontSize: 24, fontWeight: 700, color: c.w80, marginBottom: 12, letterSpacing: "-0.03em", fontFamily: sans }}>Ready to find your edge?</h2>
            <p style={{ fontSize: 13, color: c.w15, marginBottom: 24, lineHeight: 1.6 }}>Join hundreds of traders using Signal to surface mispriced markets.</p>
            <button onClick={() => login()} className="cta-hover" style={{ display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 28px", borderRadius: 10, fontSize: 14, fontWeight: 600, color: c.w100, cursor: "pointer", transition: "all 0.3s", background: `linear-gradient(135deg, ${c.indigo}, ${c.indigoLight})`, boxShadow: `0 0 60px rgba(99,102,241,0.12), 0 4px 20px rgba(99,102,241,0.2)`, border: "none" }} data-testid="button-cta-bottom">
              Launch Terminal
              <ChevronRight size={14} />
            </button>
          </div>
        </section>

        <footer style={{ padding: "32px 24px", borderTop: `1px solid ${c.w03}`, display: "flex", alignItems: "center", justifyContent: "center", maxWidth: 900, margin: "0 auto" }}>
          <p style={{ fontSize: 10, color: c.w08, letterSpacing: "0.05em", fontFamily: mono }}>© 2026 SIGNAL. ALL RIGHTS RESERVED. SIGNAL™ IS A TRADEMARK OF SIGNAL TECHNOLOGIES LTD.</p>
        </footer>
      </div>
    </div>
  );
}
