import { useState } from "react";
import { Loader2, Shield, ArrowRight } from "lucide-react";

const TEAM_ID_KEY = "bespoke-fpl-team-id";

export function TeamIdModal({
  onLink,
  isLinking,
  error,
}: {
  onLink: (teamId: number) => Promise<void>;
  isLinking: boolean;
  error: string | null;
}) {
  const [inputValue, setInputValue] = useState("");
  const [localError, setLocalError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseInt(inputValue.trim());
    if (isNaN(id) || id < 1) {
      setLocalError("Please enter a valid FPL Team ID (a number).");
      return;
    }
    setLocalError("");
    try {
      await onLink(id);
      localStorage.setItem(TEAM_ID_KEY, String(id));
    } catch {
    }
  };

  const displayError = localError || error;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{
      background: "rgba(0,0,0,0.7)",
      backdropFilter: "blur(8px)",
    }}>
      <div className="w-full max-w-md" style={{
        background: "linear-gradient(135deg, rgba(255,255,255,0.06), rgba(255,255,255,0.02))",
        borderRadius: "1.25rem",
        border: "1px solid rgba(255,255,255,0.1)",
        padding: "2rem",
      }}>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 flex items-center justify-center" style={{
            background: "linear-gradient(135deg, rgba(139,92,246,0.2), rgba(59,130,246,0.15))",
            borderRadius: "0.75rem",
            border: "1px solid rgba(139,92,246,0.2)",
          }}>
            <Shield className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
              Link Your FPL Team
            </h2>
            <p className="text-xs text-white/40 font-mono">Personalise your Signal experience</p>
          </div>
        </div>

        <p className="text-sm text-white/50 mb-5 leading-relaxed">
          Enter your FPL Team ID to unlock personalised insights, squad analysis, and transfer recommendations tailored to your team.
        </p>

        <div className="mb-4 p-3" style={{
          background: "rgba(139,92,246,0.06)",
          border: "1px solid rgba(139,92,246,0.12)",
          borderRadius: "0.625rem",
        }}>
          <p className="text-xs text-white/40 font-mono leading-relaxed">
            Find your Team ID at fantasy.premierleague.com → Points → check the URL number after /entry/
          </p>
        </div>

        {displayError && (
          <div className="mb-4 px-3 py-2 text-sm" style={{
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.2)",
            borderRadius: "0.5rem",
            color: "rgba(239,68,68,0.9)",
          }} data-testid="text-team-link-error">
            {displayError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-white/40 mb-1.5">
              FPL Team ID
            </label>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="e.g. 1234567"
              autoFocus
              className="w-full px-3 py-2.5 text-sm text-white placeholder-white/20 outline-none transition-all"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: "0.625rem",
              }}
              data-testid="input-team-id"
            />
          </div>

          <button
            type="submit"
            disabled={isLinking}
            className="w-full py-2.5 text-sm font-medium flex items-center justify-center gap-2 transition-all cursor-pointer"
            style={{
              background: "linear-gradient(135deg, rgba(139,92,246,0.85), rgba(99,102,241,0.85))",
              borderRadius: "0.625rem",
              color: "white",
              border: "1px solid rgba(139,92,246,0.3)",
              opacity: isLinking ? 0.7 : 1,
            }}
            data-testid="button-link-team"
          >
            {isLinking ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                Link Team
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
