import React, { useState } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { Loader2, AlertTriangle } from "lucide-react";

const TEAM_ID_KEY = "bespoke-fpl-team-id";

export function TeamIdGate({ onLogin, title, subtitle }: { onLogin: (id: number) => void; title?: string; subtitle?: string }) {
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseInt(inputValue.trim());
    if (isNaN(id) || id < 1) {
      setError("Please enter a valid FPL Team ID (a number).");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`/api/fpl/team/${id}`);
      if (!res.ok) {
        const data = await res.json();
        setError(data.message || "Team not found. Check your ID and try again.");
        setLoading(false);
        return;
      }
      localStorage.setItem(TEAM_ID_KEY, id.toString());
      onLogin(id);
    } catch {
      setError("Failed to connect. Please try again.");
    }
    setLoading(false);
  };

  return (
    <TerminalLayout>
      <div className="flex items-center justify-center h-full bg-background">
        <div className="w-full max-w-md p-8 border border-white/[0.08] bg-background/80 backdrop-blur-sm rounded-2xl">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-foreground mb-2" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{title || "SIGNAL TERMINAL"}</h1>
            <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider">{subtitle || "FPL Analytics Dashboard"}</p>
          </div>

          <div className="border border-white/[0.06] rounded-xl p-6 mb-6">
            <div className="text-[10px] font-mono uppercase text-muted-foreground mb-4 tracking-wider">Enter your FPL Team ID to continue</div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="text-xs font-mono uppercase text-muted-foreground mb-1.5 block">Team ID</label>
                <input
                  data-testid="input-team-id"
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="e.g. 1234567"
                  className="w-full bg-background border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-foreground transition-colors"
                  autoFocus
                />
              </div>
              {error && (
                <div className="flex items-center gap-2 text-destructive text-xs font-mono">
                  <AlertTriangle className="w-3 h-3 shrink-0" />
                  {error}
                </div>
              )}
              <Button
                data-testid="button-login"
                type="submit"
                disabled={loading}
                className="w-full bg-foreground text-background hover:bg-foreground/90 font-bold h-10 rounded-lg text-sm font-mono uppercase"
              >
                {loading ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Connecting...</> : "Connect"}
              </Button>
            </form>
          </div>

          <div className="text-[10px] font-mono text-muted-foreground text-center space-y-1">
            <p>Find your Team ID in the FPL app URL:</p>
            <p className="text-foreground">fantasy.premierleague.com/entry/<span className="text-primary">YOUR_ID</span>/event/25</p>
          </div>
        </div>
      </div>
    </TerminalLayout>
  );
}
