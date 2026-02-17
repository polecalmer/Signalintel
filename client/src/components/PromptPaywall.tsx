import { ArrowRight } from "lucide-react";

export function PromptPaywall({
  promptCount,
  limit,
}: {
  promptCount: number;
  limit: number;
}) {
  const sansFont = "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-sm w-full" style={{ fontFamily: sansFont }}>
        <div className="text-center mb-8">
          <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-white/25 mb-4">
            {promptCount} / {limit} prompts used
          </div>
          <div className="w-full h-px mb-8" style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.1), transparent)" }} />
          <h2 className="text-lg font-semibold text-white/90 mb-2">
            You've reached the free limit
          </h2>
          <p className="text-sm text-white/35 leading-relaxed">
            Unlock unlimited AI analysis, transfer intel, and match predictions with Signal Premium.
          </p>
        </div>

        <button
          onClick={() => window.open("https://signal-premium.replit.app", "_blank")}
          className="w-full flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium transition-all cursor-pointer rounded-lg hover:opacity-90"
          style={{
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.08)",
            color: "rgba(255,255,255,0.8)",
          }}
          data-testid="button-upgrade-premium"
        >
          Continue with Premium
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
