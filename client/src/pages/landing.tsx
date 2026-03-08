import { useState, useEffect } from "react";
import { usePrivy } from "@privy-io/react-auth";
import {
  TrendingUp,
  Radar,
  BarChart3,
  ArrowRight,
  Zap,
  Shield,
  LineChart,
} from "lucide-react";

const WORDS = [
  { text: "FPL", color: "#818cf8" },
  { text: "UCL", color: "#818cf8" },
  { text: "World Cup", color: "#fbbf24" },
  { text: "Europa League", color: "#fb923c" },
  { text: "La Liga", color: "#f87171" },
  { text: "Serie A", color: "#34d399" },
];
const TYPE_SPEED = 100;
const DELETE_SPEED = 60;
const PAUSE_AFTER_TYPE = 2000;
const PAUSE_AFTER_DELETE = 400;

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

const FEATURES = [
  {
    icon: Radar,
    title: "Scout AI",
    description: "Three AI personas — Scout, Coach, and Quant — each with unique analytical lenses. Get transfer advice, tactical reads, or market analysis.",
    accent: "#818cf8",
    gradient: "from-indigo-500/10 to-indigo-500/5",
  },
  {
    icon: TrendingUp,
    title: "Prediction Markets",
    description: "Live Polymarket integration with real orderbook data. Scan for mispricings, size positions, and trade with confidence.",
    accent: "#fbbf24",
    gradient: "from-amber-500/10 to-amber-500/5",
  },
  {
    icon: BarChart3,
    title: "Live Analytics",
    description: "Real-time GW projections, mini-league live rankings with estimated bonus, and fixture difficulty analysis.",
    accent: "#34d399",
    gradient: "from-emerald-500/10 to-emerald-500/5",
  },
];

const CAPABILITIES = [
  { icon: Zap, label: "Monte Carlo Simulations" },
  { icon: LineChart, label: "Kelly Criterion Sizing" },
  { icon: Shield, label: "Hallucination Firewall" },
];

export default function LandingPage() {
  const { login } = usePrivy();
  const { text: typedWord, color: typedColor } = useTypewriter(WORDS);

  return (
    <div
      className="min-h-screen text-white overflow-y-auto"
      style={{
        background: "linear-gradient(160deg, #06060a 0%, #0a0a14 30%, #0c0a18 60%, #06060a 100%)",
        fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse 800px 600px at 30% 10%, rgba(99,102,241,0.08) 0%, transparent 60%), " +
            "radial-gradient(ellipse 600px 500px at 70% 80%, rgba(16,185,129,0.05) 0%, transparent 60%), " +
            "radial-gradient(ellipse 400px 400px at 50% 50%, rgba(245,158,11,0.03) 0%, transparent 60%)",
        }}
      />

      <div className="relative z-10">
        <header className="flex items-center justify-between px-6 sm:px-10 py-5 max-w-6xl mx-auto">
          <div className="flex items-center">
            <img
              src="/signal-logo.png"
              alt="Signal"
              className="h-[100px] w-auto object-contain -my-6 -mx-3"
              style={{ filter: "invert(1) brightness(2) drop-shadow(0 0 2px rgba(255,255,255,0.3))" }}
            />
          </div>
          <button
            onClick={() => login()}
            className="text-[13px] font-medium px-5 py-2.5 rounded-xl border border-white/10 text-white/70 hover:text-white hover:border-white/20 hover:bg-white/[0.03] transition-all duration-200 cursor-pointer"
            style={{ backdropFilter: "blur(8px)" }}
            data-testid="button-header-login"
          >
            Sign In
          </button>
        </header>

        <main className="max-w-6xl mx-auto px-6 sm:px-10">
          <section className="pt-20 sm:pt-32 pb-24 sm:pb-32 text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/[0.06] bg-white/[0.02] mb-8">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-[11px] font-medium text-white/40 tracking-wide uppercase">Live Markets</span>
            </div>

            <h1 className="font-bold tracking-[-0.03em] leading-[1.05] mb-6">
              <span className="block text-white text-[clamp(2.25rem,5.5vw,4rem)]">
                The Intelligence
              </span>
              <span className="block text-[clamp(2.25rem,5.5vw,4rem)]">
                <span className="text-white">Platform for </span>
                <span
                  className="transition-colors duration-300"
                  style={{ color: typedColor }}
                >
                  {typedWord}
                </span>
                <span
                  className="transition-colors duration-300 ml-0.5"
                  style={{ color: typedColor, animation: "blink 1s step-end infinite" }}
                >
                  _
                </span>
              </span>
            </h1>

            <p className="text-[clamp(15px,2vw,18px)] text-white/35 max-w-lg mx-auto mb-10 leading-relaxed">
              AI-powered analysis meets prediction markets. Make smarter decisions with real data, not gut feeling.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => login()}
                className="group inline-flex items-center gap-3 px-8 py-4 text-[14px] font-semibold rounded-2xl text-white cursor-pointer transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                style={{
                  background: "linear-gradient(135deg, #4f46e5, #6366f1, #818cf8)",
                  boxShadow: "0 0 30px rgba(99,102,241,0.2), 0 4px 20px rgba(99,102,241,0.15), inset 0 1px 0 rgba(255,255,255,0.1)",
                }}
                data-testid="button-create-wallet"
              >
                Get Started
                <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
              </button>
              <span className="text-[12px] text-white/25">Free to use — wallet created automatically</span>
            </div>
          </section>

          <section className="pb-24 sm:pb-32">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="group relative rounded-2xl p-6 sm:p-7 border border-white/[0.06] hover:border-white/[0.1] transition-all duration-300"
                  style={{
                    background: "linear-gradient(135deg, rgba(255,255,255,0.02) 0%, rgba(255,255,255,0.005) 100%)",
                    backdropFilter: "blur(8px)",
                  }}
                  data-testid={`card-feature-${feature.title.toLowerCase().replace(/\s/g, "-")}`}
                >
                  <div
                    className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                    style={{
                      background: `radial-gradient(ellipse at 50% 0%, ${feature.accent}15 0%, transparent 70%)`,
                    }}
                  />

                  <div className="relative z-10">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center mb-5"
                      style={{
                        background: `linear-gradient(135deg, ${feature.accent}18, ${feature.accent}08)`,
                        border: `1px solid ${feature.accent}20`,
                      }}
                    >
                      <feature.icon size={18} style={{ color: feature.accent }} />
                    </div>
                    <h3 className="text-[15px] font-semibold text-white mb-2.5">
                      {feature.title}
                    </h3>
                    <p className="text-[13px] text-white/35 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="pb-20 sm:pb-28">
            <div
              className="relative rounded-2xl border border-white/[0.06] p-8 sm:p-10 overflow-hidden"
              style={{
                background: "linear-gradient(135deg, rgba(99,102,241,0.04) 0%, rgba(16,185,129,0.02) 50%, rgba(245,158,11,0.02) 100%)",
              }}
            >
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: "radial-gradient(ellipse at 20% 50%, rgba(99,102,241,0.06) 0%, transparent 50%)",
                }}
              />

              <div className="relative z-10">
                <p className="text-[11px] font-medium text-white/30 tracking-wider uppercase mb-4">Under the Hood</p>
                <h2 className="text-[clamp(1.25rem,3vw,1.75rem)] font-bold tracking-tight text-white mb-3">
                  Quant-grade analysis, explained simply
                </h2>
                <p className="text-[14px] text-white/30 max-w-xl mb-8 leading-relaxed">
                  The platform runs PhD-level quantitative models behind the scenes — Monte Carlo simulations, Kelly Criterion position sizing, correlation analysis — and translates it all into clear, actionable advice.
                </p>

                <div className="flex flex-wrap gap-3">
                  {CAPABILITIES.map((cap) => (
                    <div
                      key={cap.label}
                      className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02]"
                    >
                      <cap.icon size={14} className="text-indigo-400/60" />
                      <span className="text-[12px] font-medium text-white/40">{cap.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </main>

        <footer className="border-t border-white/[0.04] py-6 text-center">
          <p className="text-[11px] text-white/15">
            Signal — Analytics &amp; intelligence platform. Not financial advice.
          </p>
        </footer>
      </div>
    </div>
  );
}
