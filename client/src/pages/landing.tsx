import { useState, useEffect, useRef } from "react";
import { usePrivy } from "@privy-io/react-auth";
import {
  TrendingUp,
  Radar,
  BarChart3,
  ArrowRight,
  Activity,
  Layers,
  Zap,
} from "lucide-react";

const WORDS = [
  { text: "FPL", color: "#818cf8" },
  { text: "UCL", color: "#818cf8" },
  { text: "World Cup", color: "#fbbf24" },
  { text: "La Liga", color: "#f87171" },
  { text: "Serie A", color: "#34d399" },
  { text: "NBA", color: "#fb923c" },
];
const TYPE_SPEED = 90;
const DELETE_SPEED = 50;
const PAUSE_AFTER_TYPE = 2200;
const PAUSE_AFTER_DELETE = 300;

function useTypewriter(words: { text: string; color: string }[]) {
  const [text, setText] = useState(words[0].text);
  const [wordIndex, setWordIndex] = useState(0);
  const [phase, setPhase] = useState<"typing" | "pausing" | "deleting" | "waiting">("pausing");

  useEffect(() => {
    const currentWord = words[wordIndex].text;
    let timeout: ReturnType<typeof setTimeout>;
    switch (phase) {
      case "pausing":
        timeout = setTimeout(() => setPhase("deleting"), PAUSE_AFTER_TYPE);
        break;
      case "deleting":
        if (text.length > 0) {
          timeout = setTimeout(() => setText(text.slice(0, -1)), DELETE_SPEED);
        } else {
          timeout = setTimeout(() => {
            setWordIndex((prev) => (prev + 1) % words.length);
            setPhase("typing");
          }, PAUSE_AFTER_DELETE);
        }
        break;
      case "typing":
        if (text.length < currentWord.length) {
          timeout = setTimeout(() => setText(currentWord.slice(0, text.length + 1)), TYPE_SPEED);
        } else {
          setPhase("pausing");
        }
        break;
      case "waiting":
        timeout = setTimeout(() => setPhase("typing"), PAUSE_AFTER_DELETE);
        break;
    }
    return () => clearTimeout(timeout);
  }, [text, wordIndex, phase, words]);

  return { text, color: words[wordIndex].color };
}

function AnimatedGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animFrame: number;
    const resize = () => {
      canvas.width = canvas.offsetWidth * 2;
      canvas.height = canvas.offsetHeight * 2;
      ctx.scale(2, 2);
    };
    resize();

    const dots: Array<{ x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string }> = [];
    const colors = ["rgba(99,102,241,0.4)", "rgba(16,185,129,0.3)", "rgba(245,158,11,0.25)"];

    const addDot = () => {
      if (dots.length > 30) return;
      dots.push({
        x: Math.random() * canvas.offsetWidth,
        y: Math.random() * canvas.offsetHeight,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        life: 0,
        maxLife: 200 + Math.random() * 300,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    };

    let frame = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.offsetWidth, canvas.offsetHeight);
      frame++;
      if (frame % 15 === 0) addDot();

      for (let i = dots.length - 1; i >= 0; i--) {
        const d = dots[i];
        d.x += d.vx;
        d.y += d.vy;
        d.life++;
        if (d.life > d.maxLife) { dots.splice(i, 1); continue; }

        const fade = d.life < 40 ? d.life / 40 : d.life > d.maxLife - 40 ? (d.maxLife - d.life) / 40 : 1;
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.5, 0, Math.PI * 2);
        ctx.fillStyle = d.color.replace(/[\d.]+\)$/, `${fade * 0.5})`);
        ctx.fill();

        for (let j = i + 1; j < dots.length; j++) {
          const d2 = dots[j];
          const dist = Math.hypot(d.x - d2.x, d.y - d2.y);
          if (dist < 120) {
            const fade2 = d2.life < 40 ? d2.life / 40 : d2.life > d2.maxLife - 40 ? (d2.maxLife - d2.life) / 40 : 1;
            ctx.beginPath();
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d2.x, d2.y);
            ctx.strokeStyle = `rgba(255,255,255,${(1 - dist / 120) * 0.04 * fade * fade2})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
      animFrame = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener("resize", resize);
    return () => { cancelAnimationFrame(animFrame); window.removeEventListener("resize", resize); };
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" style={{ opacity: 0.6 }} />;
}

function LiveTicker() {
  const [markets] = useState([
    { name: "Arsenal Title", price: 28, change: +2.1 },
    { name: "Liverpool Top 4", price: 89, change: +0.5 },
    { name: "Chelsea Top 4", price: 45, change: -1.2 },
    { name: "Man City Title", price: 35, change: -3.4 },
    { name: "Tottenham Top 4", price: 36, change: +1.8 },
    { name: "Newcastle Top 4", price: 41, change: -0.7 },
    { name: "Aston Villa Top 4", price: 23, change: +0.9 },
    { name: "Man Utd Top 4", price: 12, change: -2.1 },
  ]);

  return (
    <div className="relative overflow-hidden py-3 border-y border-white/[0.04]">
      <div className="flex animate-scroll gap-8" style={{ width: "max-content" }}>
        {[...markets, ...markets, ...markets].map((m, i) => (
          <div key={i} className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-white/30 font-medium">{m.name}</span>
            <span className="text-[11px] text-white/60 font-semibold tabular-nums">{m.price}¢</span>
            <span className={`text-[10px] font-medium tabular-nums ${m.change > 0 ? "text-emerald-400/70" : "text-red-400/70"}`}>
              {m.change > 0 ? "+" : ""}{m.change}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

const FEATURES = [
  {
    icon: Radar,
    title: "Three AI Personas",
    stat: "Scout · Coach · Quant",
    description: "Each with unique analytical lenses — FPL advice, tactical reads, or quantitative market analysis with Kelly sizing.",
    accent: "#818cf8",
  },
  {
    icon: TrendingUp,
    title: "Live Market Data",
    stat: "Polymarket Integration",
    description: "Real orderbook depth, price history, liquidity analysis. Spot mispricings before the market corrects.",
    accent: "#fbbf24",
  },
  {
    icon: BarChart3,
    title: "Quantitative Edge",
    stat: "Monte Carlo · EV · Kelly",
    description: "PhD-level models behind the scenes, translated into clear trading recommendations you can act on.",
    accent: "#34d399",
  },
];

export default function LandingPage() {
  const { login } = usePrivy();
  const { text: typedWord, color: typedColor } = useTypewriter(WORDS);
  const sf = { fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" };

  return (
    <div className="min-h-screen text-white overflow-y-auto relative" style={{ ...sf, background: "#050508" }}>
      <style>{`
        @keyframes scroll { 0% { transform: translateX(0); } 100% { transform: translateX(-33.333%); } }
        .animate-scroll { animation: scroll 30s linear infinite; }
        @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        @keyframes blink { 0%,100% { opacity: 1; } 50% { opacity: 0; } }
      `}</style>

      <div className="fixed inset-0 pointer-events-none" style={{
        background: "radial-gradient(ellipse 900px 700px at 50% 0%, rgba(99,102,241,0.12) 0%, transparent 60%), " +
          "radial-gradient(ellipse 600px 400px at 20% 80%, rgba(16,185,129,0.06) 0%, transparent 60%), " +
          "radial-gradient(ellipse 500px 400px at 80% 60%, rgba(245,158,11,0.04) 0%, transparent 60%)",
      }} />

      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <AnimatedGrid />
      </div>

      <div className="relative z-10">
        <header className="flex items-center justify-between px-6 sm:px-10 py-5 max-w-7xl mx-auto">
          <div className="flex items-center gap-3">
            <img
              src="/signal-logo.png"
              alt="Signal"
              className="h-[80px] w-auto object-contain -my-4 -mx-2"
              style={{ filter: "invert(1) brightness(2) drop-shadow(0 0 4px rgba(255,255,255,0.15))" }}
            />
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.06] bg-white/[0.02]">
              <Activity className="w-3 h-3 text-emerald-400" />
              <span className="text-[10px] text-white/30 font-medium">Markets Live</span>
            </div>
            <button
              onClick={() => login()}
              className="text-[12px] font-semibold px-5 py-2 rounded-lg border border-white/[0.08] text-white/50 hover:text-white hover:border-white/20 hover:bg-white/[0.03] transition-all cursor-pointer"
              data-testid="button-header-login"
            >
              Sign In
            </button>
          </div>
        </header>

        <LiveTicker />

        <main className="max-w-7xl mx-auto px-6 sm:px-10">
          <section className="pt-24 sm:pt-36 pb-20 sm:pb-28 relative">
            <div className="max-w-4xl">
              <div className="flex items-center gap-3 mb-8">
                <div className="h-px flex-1 max-w-[60px] bg-gradient-to-r from-indigo-500/50 to-transparent" />
                <span className="text-[11px] font-semibold text-indigo-400/60 uppercase tracking-[0.2em]">Trading Intelligence</span>
              </div>

              <h1 className="font-extrabold tracking-[-0.04em] leading-[0.95] mb-8">
                <span className="block text-white/90 text-[clamp(2.5rem,6vw,5rem)]">
                  Find the edge.
                </span>
                <span className="block text-[clamp(2.5rem,6vw,5rem)]">
                  <span className="text-white/30">Trade </span>
                  <span className="relative">
                    <span className="transition-colors duration-300" style={{ color: typedColor }}>
                      {typedWord}
                    </span>
                    <span className="ml-0.5 transition-colors duration-300" style={{ color: typedColor, animation: "blink 1s step-end infinite" }}>|</span>
                  </span>
                </span>
              </h1>

              <p className="text-[clamp(14px,1.8vw,17px)] text-white/25 max-w-xl mb-12 leading-[1.8]">
                AI-powered quantitative analysis meets live prediction markets. Three specialized personas. Real orderbook data. Clear, actionable intelligence.
              </p>

              <div className="flex flex-col sm:flex-row items-start gap-4">
                <button
                  onClick={() => login()}
                  className="group inline-flex items-center gap-3 px-8 py-4 text-[13px] font-bold uppercase tracking-[0.08em] rounded-lg text-white cursor-pointer transition-all duration-300 hover:translate-y-[-1px] active:translate-y-0"
                  style={{
                    background: "linear-gradient(135deg, rgba(99,102,241,0.9), rgba(129,140,248,0.8))",
                    boxShadow: "0 0 40px rgba(99,102,241,0.25), 0 2px 12px rgba(99,102,241,0.3), inset 0 1px 0 rgba(255,255,255,0.15)",
                    border: "1px solid rgba(129,140,248,0.3)",
                  }}
                  data-testid="button-create-wallet"
                >
                  Launch Terminal
                  <ArrowRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                </button>
                <div className="flex items-center gap-2 py-4">
                  <div className="w-1 h-1 rounded-full bg-emerald-400/40" />
                  <span className="text-[11px] text-white/15">Wallet created automatically · Free to use</span>
                </div>
              </div>
            </div>

            <div className="hidden lg:block absolute right-0 top-32 w-[340px]">
              <div className="space-y-3">
                <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-4" style={{ animation: "float 6s ease-in-out infinite" }}>
                  <div className="flex items-center gap-2 mb-3">
                    <div className="w-5 h-5 rounded-md bg-emerald-500/10 flex items-center justify-center">
                      <TrendingUp className="w-3 h-3 text-emerald-400" />
                    </div>
                    <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Buy Yes</span>
                    <span className="ml-auto text-[9px] font-semibold text-emerald-400/60 bg-emerald-500/10 px-1.5 py-0.5 rounded">+12.4pp edge</span>
                  </div>
                  <div className="text-[13px] font-semibold text-white/70 mb-2">Arsenal Top 4 Finish</div>
                  <div className="flex items-center gap-3">
                    <div>
                      <span className="text-[9px] text-white/25 uppercase">Yes</span>
                      <span className="text-[18px] font-bold text-emerald-400 ml-1.5 tabular-nums">72¢</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-white/25 uppercase">No</span>
                      <span className="text-[18px] font-bold text-red-400 ml-1.5 tabular-nums">28¢</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-4" style={{ animation: "float 6s ease-in-out infinite 1s" }}>
                  <div className="flex items-center gap-2 mb-2">
                    <Layers className="w-3.5 h-3.5 text-amber-400/60" />
                    <span className="text-[10px] font-semibold text-white/40">Quant Analysis</span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/30">Monte Carlo prob</span>
                      <span className="text-white/60 font-semibold tabular-nums">84.2%</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/30">Market implied</span>
                      <span className="text-white/60 font-semibold tabular-nums">71.8%</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-white/30">Kelly fraction</span>
                      <span className="text-emerald-400/80 font-semibold tabular-nums">4.8%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="pb-24 sm:pb-32">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-px bg-white/[0.04] rounded-xl overflow-hidden">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="group relative p-6 sm:p-8 bg-[#0a0a0f] hover:bg-white/[0.015] transition-all duration-500"
                  data-testid={`card-feature-${feature.title.toLowerCase().replace(/\s/g, "-")}`}
                >
                  <div className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-500" style={{ background: `linear-gradient(90deg, transparent, ${feature.accent}40, transparent)` }} />

                  <div className="flex items-center gap-3 mb-4">
                    <feature.icon size={16} style={{ color: feature.accent }} className="opacity-60" />
                    <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/20">{feature.title}</span>
                  </div>

                  <div className="text-[14px] font-bold text-white/70 mb-2" style={{ color: `${feature.accent}cc` }}>
                    {feature.stat}
                  </div>

                  <p className="text-[12px] text-white/25 leading-[1.7]">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="pb-20 sm:pb-28">
            <div className="flex items-center gap-3 mb-6">
              <div className="h-px flex-1 max-w-[40px] bg-gradient-to-r from-white/10 to-transparent" />
              <span className="text-[10px] font-semibold text-white/15 uppercase tracking-[0.2em]">How it works</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
              {[
                { step: "01", title: "Ask", desc: "Query any market, player, or scenario across FPL, UCL, La Liga, Serie A, NBA, and NFL.", icon: Radar },
                { step: "02", title: "Analyze", desc: "AI runs Monte Carlo simulations, orderbook analysis, correlation scans, and crowd signal detection.", icon: Zap },
                { step: "03", title: "Trade", desc: "Get clear recommendations with position sizing, risk assessment, and direct Polymarket integration.", icon: TrendingUp },
              ].map((s) => (
                <div key={s.step}>
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-[28px] font-black text-white/[0.04] tabular-nums">{s.step}</span>
                    <s.icon className="w-4 h-4 text-indigo-400/40" />
                  </div>
                  <h3 className="text-[15px] font-bold text-white/60 mb-1.5">{s.title}</h3>
                  <p className="text-[12px] text-white/20 leading-[1.7]">{s.desc}</p>
                </div>
              ))}
            </div>
          </section>
        </main>

        <footer className="border-t border-white/[0.03] py-6 text-center">
          <p className="text-[10px] text-white/10">
            Signal — Trading intelligence platform. Not financial advice.
          </p>
        </footer>
      </div>
    </div>
  );
}
