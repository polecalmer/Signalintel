import { Lock, Zap } from "lucide-react";

export function PromptPaywall({
  promptCount,
  limit,
}: {
  promptCount: number;
  limit: number;
}) {
  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-lg w-full text-center" style={{
        background: "linear-gradient(135deg, rgba(59,130,246,0.08), rgba(59,130,246,0.06), rgba(20,20,30,0.95))",
        borderRadius: "1.5rem",
        border: "1px solid rgba(59,130,246,0.15)",
        padding: "3rem 2rem",
        position: "relative",
        overflow: "hidden",
      }}>
        <div style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse at 50% 0%, rgba(59,130,246,0.12) 0%, transparent 60%)",
          pointerEvents: "none",
        }} />
        <div className="relative z-10">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 flex items-center justify-center" style={{
              background: "linear-gradient(135deg, rgba(245,158,11,0.2), rgba(239,68,68,0.15))",
              borderRadius: "1rem",
              border: "1px solid rgba(245,158,11,0.2)",
            }}>
              <Lock className="w-8 h-8 text-amber-400" />
            </div>
          </div>
          <h2 className="text-2xl font-bold mb-3 text-white" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
            Free Prompts Used
          </h2>
          <p className="text-muted-foreground mb-2 text-sm leading-relaxed">
            You've used all {limit} free Intelligence prompts.
          </p>
          <p className="text-muted-foreground mb-6 text-sm leading-relaxed">
            Upgrade to Signal Premium for unlimited AI-powered analysis, transfer recommendations, and match predictions.
          </p>

          <div className="mb-6 p-3" style={{
            background: "rgba(255,255,255,0.03)",
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: "0.75rem",
          }}>
            <div className="flex items-center justify-between text-xs font-mono text-white/40 mb-2">
              <span>Prompts used</span>
              <span>{promptCount} / {limit}</span>
            </div>
            <div className="w-full h-1.5 rounded-full" style={{ background: "rgba(255,255,255,0.06)" }}>
              <div className="h-full rounded-full" style={{
                width: "100%",
                background: "linear-gradient(90deg, #f59e0b, #ef4444)",
              }} />
            </div>
          </div>

          <button
            onClick={() => window.open("https://signal-premium.replit.app", "_blank")}
            className="inline-flex items-center gap-2 px-6 py-3 font-medium text-sm transition-all cursor-pointer"
            style={{
              background: "linear-gradient(135deg, rgba(245,158,11,0.9), rgba(239,68,68,0.85))",
              borderRadius: "0.75rem",
              color: "white",
              border: "1px solid rgba(245,158,11,0.3)",
            }}
            data-testid="button-upgrade-premium"
          >
            <Zap className="w-4 h-4" />
            Upgrade to Premium
          </button>
        </div>
      </div>
    </div>
  );
}
