import { useState, useEffect } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { 
  TrendingUp, 
  Radar, 
  BarChart3, 
  ArrowRight,
  Wallet,
} from "lucide-react";

const WORDS = [
  { text: "FPL", gradient: "linear-gradient(135deg, #a855f7, #6366f1, #3b82f6)" },
  { text: "UCL", gradient: "linear-gradient(135deg, #1e40af, #60a5fa, #93c5fd)" },
  { text: "FIFA World Cup", gradient: "linear-gradient(135deg, #dc2626, #f59e0b, #16a34a)" },
  { text: "Europa League", gradient: "linear-gradient(135deg, #f97316, #facc15, #fb923c)" },
  { text: "La Liga", gradient: "linear-gradient(135deg, #ef4444, #fbbf24, #ef4444)" },
  { text: "Serie A", gradient: "linear-gradient(135deg, #1d4ed8, #22c55e, #1d4ed8)" },
];
const TYPE_SPEED = 100;
const DELETE_SPEED = 60;
const PAUSE_AFTER_TYPE = 2000;
const PAUSE_AFTER_DELETE = 400;

function useTypewriter(words: { text: string; gradient: string }[]) {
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

  return { text, gradient: words[wordIndex].gradient };
}

export default function LandingPage() {
  const { login } = usePrivy();
  const { text: typedWord, gradient: typedGradient } = useTypewriter(WORDS);

  const sansFont = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
  const monoFont = "'JetBrains Mono', 'SF Mono', 'Fira Code', monospace";

  return (
    <div style={{
      minHeight: "100vh",
      background: "linear-gradient(135deg, #0a0a0f 0%, #0d0d18 40%, #0f0a1a 70%, #0a0a0f 100%)",
      color: "#e4e4e7",
      overflowY: "auto",
    }}>
      <div style={{
        position: "fixed",
        inset: 0,
        background: "radial-gradient(ellipse at 30% 20%, rgba(139,92,246,0.06) 0%, transparent 50%), radial-gradient(ellipse at 70% 80%, rgba(59,130,246,0.04) 0%, transparent 50%)",
        pointerEvents: "none",
      }} />

      <div style={{ position: "relative", zIndex: 10 }}>
        <header style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "16px 24px",
          maxWidth: "72rem",
          margin: "0 auto",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{
              width: "24px",
              height: "24px",
              border: "1px solid rgba(255,255,255,0.8)",
              borderRadius: "6px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}>
              <div style={{
                width: "16px",
                height: "16px",
                backgroundColor: "rgba(255,255,255,0.8)",
                transform: "rotate(45deg)",
                borderRadius: "3px",
              }} />
            </div>
            <span style={{
              fontFamily: sansFont,
              fontWeight: 500,
              fontSize: "18px",
              letterSpacing: "-0.01em",
              color: "rgba(255,255,255,0.9)",
            }}>Signal</span>
            <span style={{
              fontFamily: monoFont,
              fontSize: "9px",
              textTransform: "uppercase",
              border: "1px solid rgba(255,255,255,0.3)",
              padding: "2px 6px",
              borderRadius: "6px",
              color: "rgba(255,255,255,0.5)",
            }}>Beta</span>
          </div>
          <button
            onClick={() => login()}
            style={{
              fontFamily: sansFont,
              fontSize: "12px",
              fontWeight: 500,
              padding: "10px 20px",
              border: "1px solid rgba(255,255,255,0.15)",
              borderRadius: "8px",
              background: "transparent",
              color: "rgba(255,255,255,0.8)",
              cursor: "pointer",
              letterSpacing: "0.05em",
            }}
            data-testid="button-header-login"
          >
            SIGN IN
          </button>
        </header>

        <main style={{
          maxWidth: "72rem",
          margin: "0 auto",
          padding: "96px 24px 80px",
        }}>
          <div style={{ textAlign: "center", maxWidth: "56rem", margin: "0 auto 96px" }}>
            <div style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "8px 16px",
              borderRadius: "9999px",
              border: "1px solid rgba(168,85,247,0.2)",
              background: "rgba(168,85,247,0.05)",
              marginBottom: "40px",
            }}>
              <div style={{
                width: "6px",
                height: "6px",
                borderRadius: "50%",
                backgroundColor: "#10b981",
                animation: "pulse 2s infinite",
              }} />
              <span style={{
                fontFamily: monoFont,
                fontSize: "12px",
                color: "rgba(196,167,231,0.8)",
              }}>675+ live prediction markets</span>
            </div>

            <h1 style={{
              fontFamily: sansFont,
              fontWeight: 700,
              letterSpacing: "-0.02em",
              lineHeight: 1.05,
              marginBottom: "32px",
            }}>
              <span style={{
                display: "block",
                color: "white",
                fontSize: "clamp(2rem, 5vw, 3.75rem)",
              }}>The Intelligence</span>
              <span style={{
                display: "block",
                fontSize: "clamp(2rem, 5vw, 3.75rem)",
              }}>
                <span style={{ color: "white" }}>Platform for </span>
                <span style={{
                  background: typedGradient,
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  transition: "background 0.3s ease",
                }}>{typedWord}</span>
                <span style={{
                  display: "inline-block",
                  width: "3px",
                  height: "0.8em",
                  background: "linear-gradient(135deg, #a855f7, #6366f1)",
                  marginLeft: "4px",
                  verticalAlign: "baseline",
                  animation: "blink 1s step-end infinite",
                  WebkitTextFillColor: "initial",
                }} />
              </span>
            </h1>

            <p style={{
              fontFamily: sansFont,
              fontSize: "clamp(16px, 2vw, 20px)",
              color: "rgba(255,255,255,0.4)",
              maxWidth: "32rem",
              margin: "0 auto 48px",
              lineHeight: 1.7,
            }}>
              AI-powered analytics, live prediction markets, and squad intelligence. 
              Create your wallet to start trading insights.
            </p>

            <button
              onClick={() => login()}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "12px",
                padding: "20px 40px",
                fontSize: "14px",
                fontWeight: 600,
                fontFamily: sansFont,
                letterSpacing: "0.05em",
                textTransform: "uppercase" as const,
                background: "linear-gradient(135deg, rgba(139,92,246,0.9), rgba(99,102,241,0.9))",
                borderRadius: "16px",
                color: "white",
                border: "1px solid rgba(139,92,246,0.3)",
                cursor: "pointer",
              }}
              data-testid="button-create-wallet"
            >
              <Wallet size={20} />
              Create Wallet & Get Started
              <ArrowRight size={16} />
            </button>

            <p style={{
              fontFamily: monoFont,
              fontSize: "12px",
              color: "rgba(255,255,255,0.25)",
              marginTop: "20px",
            }}>
              Email or crypto wallet. Free to start — 5 AI prompts included.
            </p>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "16px",
            maxWidth: "56rem",
            margin: "0 auto",
          }}>
            {[
              {
                icon: Radar,
                title: "Scout AI",
                description: "Ask anything about FPL — player comparisons, transfer targets, captain picks. Powered by live data.",
                accent: "#a855f7",
              },
              {
                icon: TrendingUp,
                title: "Prediction Markets",
                description: "Scope title races, relegation battles, and Champions League odds. Trade on Polymarket.",
                accent: "#3b82f6",
              },
              {
                icon: BarChart3,
                title: "Live Analytics",
                description: "Real-time GW projections, mini-league rankings, edge signals, and fixture difficulty.",
                accent: "#10b981",
              },
            ].map((feature) => (
              <div
                key={feature.title}
                style={{
                  position: "relative",
                  overflow: "hidden",
                  padding: "24px",
                  background: `linear-gradient(135deg, ${feature.accent}08, ${feature.accent}04, rgba(20,20,30,0.8))`,
                  borderRadius: "16px",
                  border: `1px solid ${feature.accent}15`,
                  transition: "transform 0.2s",
                }}
                data-testid={`card-feature-${feature.title.toLowerCase().replace(/\s/g, "-")}`}
              >
                <div style={{
                  position: "absolute",
                  inset: 0,
                  opacity: 0.2,
                  pointerEvents: "none",
                  background: `radial-gradient(ellipse at 80% 20%, ${feature.accent}20 0%, transparent 60%)`,
                }} />
                <div style={{ position: "relative", zIndex: 1 }}>
                  <div style={{
                    width: "40px",
                    height: "40px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: "8px",
                    marginBottom: "16px",
                    background: `${feature.accent}15`,
                    border: `1px solid ${feature.accent}20`,
                  }}>
                    <feature.icon size={20} style={{ color: feature.accent }} />
                  </div>
                  <h3 style={{
                    fontFamily: sansFont,
                    fontSize: "14px",
                    fontWeight: 600,
                    color: "rgba(255,255,255,0.8)",
                    marginBottom: "8px",
                  }}>
                    {feature.title}
                  </h3>
                  <p style={{
                    fontFamily: sansFont,
                    fontSize: "12px",
                    color: "rgba(255,255,255,0.3)",
                    lineHeight: 1.7,
                  }}>
                    {feature.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </main>

        <footer style={{
          borderTop: "1px solid rgba(255,255,255,0.04)",
          padding: "24px 0",
          textAlign: "center",
        }}>
          <p style={{
            fontFamily: monoFont,
            fontSize: "10px",
            color: "rgba(255,255,255,0.15)",
          }}>
            Signal Beta — Analytics-only. Not financial advice.
          </p>
        </footer>
      </div>
    </div>
  );
}
