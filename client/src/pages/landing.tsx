import { useState, useEffect, useMemo, useRef } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { ArrowRight, Check, ChevronRight } from "lucide-react";


const WORDS = [
  { text: "EPL", color: "#818cf8" },
  { text: "NBA", color: "#60a5fa" },
  { text: "NFL", color: "#34d399" },
  { text: "Formula 1", color: "#f87171" },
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
  const m = "'JetBrains Mono', 'Fira Code', 'SF Mono', monospace";
  const blue = "#60a5fa";

  type Step = { type: "cmd" | "out" | "card" | "trade" | "fpl" | "league" | "pause"; text?: string; delay: number };

  const scenes: Array<{ title: string; steps: Step[]; duration: number }> = [
    {
      title: "scout — intelligence",
      duration: 12000,
      steps: [
        { type: "cmd", text: "Is Arsenal a good trade to win the league?", delay: 0 },
        { type: "pause", delay: 2200 },
        { type: "out", text: "Analyzing Arsenal's title probability...", delay: 2400 },
        { type: "out", text: "Model: 97.6% | Market: 81% | Edge: +16.6pp", delay: 3200 },
        { type: "out", text: "Monte Carlo (10k sims): Arsenal wins 94.2% of scenarios", delay: 4000 },
        { type: "out", text: "Crowd conviction: 89% — transfer momentum accelerating", delay: 4800 },
        { type: "card", text: "SIGNAL", delay: 5800 },
        { type: "pause", delay: 7200 },
        { type: "cmd", text: "Execute trade — Arsenal to win EPL, $500 YES", delay: 7400 },
        { type: "pause", delay: 8800 },
        { type: "trade", text: "FILLED", delay: 9000 },
      ],
    },
    {
      title: "scout — fpl advisor",
      duration: 20000,
      steps: [
        { type: "cmd", text: "Should I captain Salah or Haaland this GW?", delay: 0 },
        { type: "pause", delay: 2000 },
        { type: "out", text: "Running GW projection engine...", delay: 2200 },
        { type: "out", text: "Salah (H vs SHU): xG 0.72, xA 0.41 → projected 8.3pts", delay: 3000 },
        { type: "out", text: "Haaland (A vs AVL): xG 0.68, xA 0.12 → projected 6.1pts", delay: 3800 },
        { type: "out", text: "Salah EO: 78% | Haaland EO: 112% — captaining Salah is a differential", delay: 4600 },
        { type: "fpl", text: "CAPTAIN", delay: 5600 },
        { type: "pause", delay: 7200 },
        { type: "cmd", text: "Show me my mini-league rivals — who's a threat?", delay: 7400 },
        { type: "pause", delay: 9000 },
        { type: "out", text: "Fetching mini-league 'Office Legends' (8 managers)...", delay: 9200 },
        { type: "league", text: "RIVALS", delay: 10200 },
        { type: "pause", delay: 12400 },
        { type: "cmd", text: "Who should I transfer in for Saka? Budget: 10.2m", delay: 12600 },
        { type: "pause", delay: 14200 },
        { type: "out", text: "Scanning 312 midfielders under 10.2m...", delay: 14400 },
        { type: "out", text: "Palmer (9.8m): form 8.2, FDR 2.3, ownership +4.1% trending", delay: 15200 },
        { type: "out", text: "Son (9.5m): form 7.1, FDR 2.8, 3 DGW fixtures in next 5", delay: 16000 },
        { type: "out", text: "⚠ Rival 'DaveFC' just transferred Palmer in — ownership rising", delay: 16800 },
        { type: "out", text: "Recommendation: Palmer — best xGI/90, fixture-proof, covers rival move", delay: 17600 },
      ],
    },
  ];

  const totalCycle = scenes.reduce((acc, s) => acc + s.duration + 3000, 0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const start = Date.now();
    const tick = () => {
      setElapsed((Date.now() - start) % totalCycle);
      requestAnimationFrame(tick);
    };
    const raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  let sceneElapsed = elapsed;
  let activeScene = scenes[0];
  for (const scene of scenes) {
    const sceneTotalTime = scene.duration + 3000;
    if (sceneElapsed < sceneTotalTime) {
      activeScene = scene;
      break;
    }
    sceneElapsed -= sceneTotalTime;
  }

  const visible = activeScene.steps.filter(s => s.delay <= sceneElapsed && s.type !== "pause");

  return (
    <div data-testid="hero-demo" style={{ width: "100%", background: "#08080e", borderRadius: 12, overflow: "hidden", position: "relative" }}>
      <div style={{ display: "flex", alignItems: "center", background: "rgba(255,255,255,0.02)", borderBottom: "1px solid rgba(255,255,255,0.06)", padding: "0 12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 8px", marginRight: 12 }}>
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#ff5f57" }} />
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#febc2e" }} />
          <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#28c840" }} />
        </div>
        <div style={{ flex: 1, textAlign: "center" }}>
          <span style={{ fontFamily: m, fontSize: 10, color: "rgba(255,255,255,0.2)" }}>{activeScene.title}</span>
        </div>
        <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#28c840" }} />
      </div>

      <div style={{ padding: "24px 28px", minHeight: 380, fontFamily: m }}>
        {visible.map((step, i) => {
          if (step.type === "cmd") {
            return (
              <div key={i} style={{ marginBottom: 16, display: "flex", alignItems: "flex-start", gap: 8 }}>
                <span style={{ color: "rgba(52,211,153,0.5)", fontSize: 12, flexShrink: 0 }}>$</span>
                <span style={{ color: "rgba(255,255,255,0.8)", fontSize: 12 }}>{step.text}</span>
              </div>
            );
          }
          if (step.type === "out") {
            return (
              <div key={i} style={{ marginBottom: 6, paddingLeft: 16, display: "flex", alignItems: "flex-start", gap: 8 }}>
                <span style={{ color: "rgba(96,165,250,0.3)", fontSize: 9 }}>▸</span>
                <span style={{ color: "rgba(255,255,255,0.45)", fontSize: 11 }}>{step.text}</span>
              </div>
            );
          }
          if (step.type === "card") {
            return (
              <div key={i} style={{ margin: "16px 0 16px 16px", padding: "12px 14px", background: "rgba(96,165,250,0.03)", border: "1px solid rgba(96,165,250,0.1)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                  <span style={{ color: "rgba(96,165,250,0.4)", fontSize: 9 }}>▸</span>
                  <span style={{ color: blue, fontSize: 10, fontWeight: 700, letterSpacing: "0.08em" }}>BUY YES</span>
                  <span style={{ color: "rgba(96,165,250,0.5)", fontSize: 9, fontWeight: 700, letterSpacing: "0.08em" }}>MISPRICED</span>
                  <span style={{ marginLeft: "auto", color: "rgba(96,165,250,0.5)", fontSize: 9, fontWeight: 700 }}>HIGH</span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.85)", marginBottom: 8 }}>Arsenal to win EPL</div>
                <div style={{ display: "flex", gap: 16, fontSize: 11 }}>
                  <span><span style={{ color: "rgba(255,255,255,0.25)", fontSize: 9 }}>yes </span><span style={{ color: "rgba(255,255,255,0.8)", fontWeight: 700 }}>81%</span></span>
                  <span><span style={{ color: "rgba(255,255,255,0.25)", fontSize: 9 }}>no </span><span style={{ color: "rgba(255,255,255,0.5)", fontWeight: 700 }}>19%</span></span>
                  <span><span style={{ color: "rgba(255,255,255,0.25)", fontSize: 9 }}>edge </span><span style={{ color: blue, fontWeight: 700 }}>+16.6pp</span></span>
                </div>
              </div>
            );
          }
          if (step.type === "trade") {
            return (
              <div key={i} style={{ margin: "8px 0 0 16px", padding: "10px 14px", background: "rgba(52,211,153,0.04)", border: "1px solid rgba(52,211,153,0.12)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ color: "#34d399", fontSize: 9 }}>●</span>
                  <span style={{ color: "#34d399", fontSize: 10, fontWeight: 700, letterSpacing: "0.08em" }}>ORDER FILLED</span>
                  <span style={{ marginLeft: "auto", color: "rgba(255,255,255,0.3)", fontSize: 10 }}>$500.00 → 617 shares @ 81%</span>
                </div>
                <div style={{ marginTop: 6, display: "flex", gap: 16, fontSize: 10, color: "rgba(255,255,255,0.25)" }}>
                  <span>Arsenal to win EPL</span>
                  <span>Polymarket</span>
                  <span>Polygon</span>
                </div>
              </div>
            );
          }
          if (step.type === "league") {
            const indigo = "#818cf8";
            const rivals = [
              { rank: 1, name: "You", pts: 1847, gw: 67, form: "+12", captain: "Salah", diff: "—", chips: "WC TC" },
              { rank: 2, name: "DaveFC", pts: 1832, gw: 72, form: "+22", captain: "Haaland", diff: "Palmer, Watkins", chips: "WC BB TC" },
              { rank: 3, name: "KingKev", pts: 1819, gw: 58, form: "-4", captain: "Salah", diff: "Gordon, Isak", chips: "WC TC" },
            ];
            return (
              <div key={i} style={{ margin: "16px 0 16px 16px", background: "rgba(99,102,241,0.03)", border: "1px solid rgba(99,102,241,0.1)" }}>
                <div style={{ padding: "10px 14px", borderBottom: "1px solid rgba(99,102,241,0.06)", display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ color: "rgba(99,102,241,0.4)", fontSize: 9 }}>▸</span>
                  <span style={{ color: indigo, fontSize: 10, fontWeight: 700, letterSpacing: "0.08em" }}>RIVAL INTEL</span>
                  <span style={{ color: "rgba(255,255,255,0.25)", fontSize: 9, marginLeft: 4 }}>Office Legends · GW29 · 8 managers</span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "20px 1fr 50px 36px 42px", gap: "0 8px", padding: "6px 14px", borderBottom: "1px solid rgba(99,102,241,0.04)", fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: "0.06em", fontWeight: 700 }}>
                  <span>#</span><span>MANAGER</span><span style={{ textAlign: "right" }}>3GW</span><span style={{ textAlign: "right" }}>GW</span><span style={{ textAlign: "right" }}>TOTAL</span>
                </div>
                {rivals.map((r, ri) => (
                  <div key={ri} style={{ display: "grid", gridTemplateColumns: "20px 1fr 50px 36px 42px", gap: "0 8px", padding: "5px 14px", alignItems: "center", borderBottom: ri < rivals.length - 1 ? "1px solid rgba(255,255,255,0.02)" : "none" }}>
                    <span style={{ color: r.rank === 1 ? "#f59e0b" : "rgba(255,255,255,0.2)", fontSize: 10, fontWeight: 700 }}>{r.rank}</span>
                    <div>
                      <span style={{ color: r.name === "You" ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.55)", fontSize: 10, fontWeight: r.name === "You" ? 700 : 400 }}>{r.name}</span>
                      {r.name !== "You" && <span style={{ color: "rgba(255,255,255,0.15)", fontSize: 8, marginLeft: 6 }}>C: {r.captain}</span>}
                    </div>
                    <span style={{ textAlign: "right", fontSize: 10, fontWeight: 600, color: r.form.startsWith("+") ? (parseInt(r.form) > 15 ? "#f87171" : "#34d399") : "rgba(255,255,255,0.3)" }}>{r.form}</span>
                    <span style={{ textAlign: "right", fontSize: 10, color: "rgba(255,255,255,0.3)" }}>{r.gw}</span>
                    <span style={{ textAlign: "right", fontSize: 10, fontWeight: 700, color: "rgba(255,255,255,0.6)" }}>{r.pts}</span>
                  </div>
                ))}

                <div style={{ padding: "8px 14px", borderTop: "1px solid rgba(99,102,241,0.05)" }}>
                  <div style={{ fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: "0.06em", fontWeight: 700, marginBottom: 6 }}>THREAT ANALYSIS</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <div style={{ display: "flex", gap: 6, fontSize: 9, alignItems: "center" }}>
                      <span style={{ color: "#f87171", fontWeight: 700 }}>▲ DaveFC</span>
                      <span style={{ color: "rgba(255,255,255,0.3)" }}>+22pts in 3 GWs · BB played · differentials: Palmer, Watkins</span>
                    </div>
                    <div style={{ display: "flex", gap: 6, fontSize: 9, alignItems: "center" }}>
                      <span style={{ color: "rgba(255,255,255,0.25)" }}>· KingKev</span>
                      <span style={{ color: "rgba(255,255,255,0.2)" }}>declining form · still has BB · differentials: Gordon, Isak</span>
                    </div>
                  </div>
                </div>

                <div style={{ padding: "8px 14px", borderTop: "1px solid rgba(99,102,241,0.05)" }}>
                  <div style={{ fontSize: 8, color: "rgba(255,255,255,0.2)", letterSpacing: "0.06em", fontWeight: 700, marginBottom: 4 }}>CHIPS REMAINING</div>
                  <div style={{ display: "flex", gap: 12, fontSize: 9 }}>
                    <span style={{ color: "rgba(255,255,255,0.4)" }}>You: <span style={{ color: "#34d399" }}>BB FH</span></span>
                    <span style={{ color: "rgba(255,255,255,0.4)" }}>DaveFC: <span style={{ color: "#f59e0b" }}>FH</span></span>
                    <span style={{ color: "rgba(255,255,255,0.4)" }}>KingKev: <span style={{ color: "#f59e0b" }}>BB FH</span></span>
                  </div>
                </div>
              </div>
            );
          }
          if (step.type === "fpl") {
            const amber = "#f59e0b";
            return (
              <div key={i} style={{ margin: "16px 0 16px 16px", padding: "12px 14px", background: "rgba(245,158,11,0.03)", border: "1px solid rgba(245,158,11,0.1)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
                  <span style={{ color: "rgba(245,158,11,0.4)", fontSize: 9 }}>▸</span>
                  <span style={{ color: amber, fontSize: 10, fontWeight: 700, letterSpacing: "0.08em" }}>CAPTAIN PICK</span>
                  <span style={{ marginLeft: "auto", color: "rgba(245,158,11,0.5)", fontSize: 9, fontWeight: 700 }}>HIGH CONFIDENCE</span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "rgba(255,255,255,0.85)", marginBottom: 10 }}>Mohamed Salah (c)</div>
                <div style={{ display: "flex", gap: 20, fontSize: 10 }}>
                  <div>
                    <div style={{ color: "rgba(255,255,255,0.25)", fontSize: 8, marginBottom: 2 }}>PROJECTED</div>
                    <div style={{ color: amber, fontWeight: 700, fontSize: 14 }}>8.3pts</div>
                  </div>
                  <div>
                    <div style={{ color: "rgba(255,255,255,0.25)", fontSize: 8, marginBottom: 2 }}>VS HAALAND</div>
                    <div style={{ color: "rgba(255,255,255,0.5)", fontWeight: 700, fontSize: 14 }}>+2.2pts</div>
                  </div>
                  <div>
                    <div style={{ color: "rgba(255,255,255,0.25)", fontSize: 8, marginBottom: 2 }}>EO</div>
                    <div style={{ color: "rgba(255,255,255,0.5)", fontWeight: 700, fontSize: 14 }}>78%</div>
                  </div>
                  <div>
                    <div style={{ color: "rgba(255,255,255,0.25)", fontSize: 8, marginBottom: 2 }}>FIXTURE</div>
                    <div style={{ color: "#34d399", fontWeight: 700, fontSize: 14 }}>SHU (H)</div>
                  </div>
                </div>
              </div>
            );
          }
          return null;
        })}
        {sceneElapsed < activeScene.duration && (
          <div style={{ marginTop: 8, paddingLeft: visible.some(v => v.type === "cmd" && visible.indexOf(v) === visible.length - 1) ? 0 : 16 }}>
            <span style={{ fontSize: 11, color: "rgba(96,165,250,0.5)", animation: "blink 1s infinite" }}>█</span>
          </div>
        )}
        {sceneElapsed >= activeScene.duration && (
          <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ color: "rgba(52,211,153,0.5)", fontSize: 12 }}>$</span>
            <span style={{ fontSize: 11, color: "rgba(52,211,153,0.3)", animation: "blink 1s infinite" }}>█</span>
          </div>
        )}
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
  const [markets, setMarkets] = useState<any[]>([]);

  useEffect(() => {
    fetch("/api/markets")
      .then(r => r.json())
      .then((data: any[]) => {
        const items = data.slice(0, 20).map((m: any) => {
          const vol = m.volume || 0;
          const volStr = vol >= 1_000_000 ? `$${(vol / 1_000_000).toFixed(1)}M` : vol >= 1000 ? `$${(vol / 1000).toFixed(0)}K` : "";
          return {
            name: (m.name || "Market").length > 28 ? (m.name || "Market").slice(0, 26) + "…" : (m.name || "Market"),
            category: (m.category || "").toUpperCase().slice(0, 6),
            price: m.yes_price || Math.round(m.yesPrice || 50),
            volume: volStr,
            change: m.change_pct || ((Math.random() - 0.45) * 6).toFixed(1),
          };
        });
        if (items.length > 0) setMarkets(items);
      })
      .catch(() => {});
  }, []);

  const fallback = [
    { name: "ARS Title", category: "EPL", price: 28, volume: "$2.1M", change: "+2.1" },
    { name: "LIV Top 4", category: "EPL", price: 89, volume: "$1.4M", change: "+0.5" },
    { name: "CHE Top 4", category: "EPL", price: 45, volume: "$890K", change: "-1.2" },
    { name: "MCI Title", category: "EPL", price: 35, volume: "$1.8M", change: "-3.4" },
    { name: "BOS Champ", category: "NBA", price: 42, volume: "$3.2M", change: "+1.4" },
    { name: "OKC Champ", category: "NBA", price: 31, volume: "$2.7M", change: "+0.8" },
    { name: "KC Win", category: "NFL", price: 18, volume: "$5.1M", change: "-0.3" },
    { name: "VER WDC", category: "F1", price: 52, volume: "$1.9M", change: "+1.1" },
  ];

  const items = markets.length > 0 ? markets : fallback;
  const all = [...items, ...items, ...items];

  return (
    <div style={{ overflow: "hidden", position: "relative", background: "linear-gradient(180deg, rgba(0,0,0,0.7) 0%, rgba(4,4,12,0.9) 100%)", borderBottom: "1px solid rgba(255,255,255,0.04)", borderTop: "1px solid rgba(255,255,255,0.02)" }}>
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 80, background: "linear-gradient(90deg, rgba(4,4,10,1) 0%, transparent 100%)", zIndex: 2, pointerEvents: "none" }} />
      <div style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 80, background: "linear-gradient(270deg, rgba(4,4,10,1) 0%, transparent 100%)", zIndex: 2, pointerEvents: "none" }} />

      <div style={{ display: "flex", alignItems: "center" }}>
        <div style={{ flexShrink: 0, padding: "10px 16px", display: "flex", alignItems: "center", gap: 8, borderRight: "1px solid rgba(16,185,129,0.12)", background: "linear-gradient(135deg, rgba(16,185,129,0.06) 0%, rgba(16,185,129,0.02) 100%)", zIndex: 3 }}>
          <div style={{ width: 6, height: 6, borderRadius: "50%", background: c.emerald, boxShadow: "0 0 6px rgba(16,185,129,0.6), 0 0 12px rgba(16,185,129,0.3)" }} />
          <span style={{ fontSize: 9, fontWeight: 800, color: c.emerald, letterSpacing: "0.1em", fontFamily: mono }}>LIVE</span>
        </div>
        <div style={{ flex: 1, overflow: "hidden" }}>
          <div className="ticker-move" style={{ display: "flex", width: "max-content" }}>
            {all.map((x, i) => {
              const ch = parseFloat(String(x.change));
              const up = ch > 0;
              const color = up ? "#34d399" : "#fb7185";
              const bgColor = up ? "rgba(16,185,129,0.06)" : "rgba(244,63,94,0.06)";
              const arrow = up ? "▲" : "▼";
              const barWidth = Math.min(Math.max(x.price, 5), 100);
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 22px", flexShrink: 0, borderRight: "1px solid rgba(255,255,255,0.03)" }}>
                  <span style={{ fontSize: 7, fontWeight: 800, color: "rgba(255,255,255,0.25)", letterSpacing: "0.08em", fontFamily: mono, padding: "2px 5px", borderRadius: 3, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.04)" }}>{x.category}</span>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "rgba(255,255,255,0.7)", fontFamily: mono, letterSpacing: "-0.01em" }}>{x.name}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div style={{ width: 36, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.04)", overflow: "hidden", position: "relative" }}>
                      <div style={{ height: "100%", width: `${barWidth}%`, borderRadius: 2, background: `linear-gradient(90deg, ${color}40, ${color}90)`, transition: "width 0.3s" }} />
                    </div>
                    <span style={{ fontSize: 13, fontWeight: 800, color: "rgba(255,255,255,0.9)", fontFamily: mono, fontVariantNumeric: "tabular-nums", letterSpacing: "-0.03em", minWidth: 32 }}>{x.price}%</span>
                  </div>
                  <span style={{ fontSize: 9, fontWeight: 700, fontFamily: mono, fontVariantNumeric: "tabular-nums", color, display: "inline-flex", alignItems: "center", gap: 2, padding: "2px 6px", borderRadius: 4, background: bgColor }}>
                    <span style={{ fontSize: 5, lineHeight: 1 }}>{arrow}</span>
                    {Math.abs(ch).toFixed(1)}%
                  </span>
                  {x.volume && <span style={{ fontSize: 8, color: "rgba(255,255,255,0.12)", fontFamily: mono, fontVariantNumeric: "tabular-nums" }}>{x.volume}</span>}
                </div>
              );
            })}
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
        .ticker-move { animation: tm 90s linear infinite; }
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
                <img src="/signal-logo.png" alt="Signal" style={{ width: 140, height: "auto", objectFit: "contain", filter: "invert(1) brightness(2) drop-shadow(0 0 8px rgba(255,255,255,0.08))" }} />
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
