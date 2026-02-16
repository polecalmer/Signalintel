import React, { useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, Loader2, ArrowRight } from "lucide-react";

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const body: Record<string, string> = { email, password };
      if (mode === "register" && firstName.trim()) {
        body.firstName = firstName.trim();
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Something went wrong");
        setLoading(false);
        return;
      }

      queryClient.setQueryData(["/api/auth/user"], data);
      setLocation("/scout");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4" style={{
      background: "linear-gradient(135deg, #0a0a0f 0%, #0d0d18 40%, #0f0a1a 70%, #0a0a0f 100%)",
    }}>
      <div style={{
        position: "fixed",
        inset: 0,
        background: "radial-gradient(ellipse at 30% 20%, rgba(139,92,246,0.06) 0%, transparent 50%), radial-gradient(ellipse at 70% 80%, rgba(59,130,246,0.04) 0%, transparent 50%)",
        pointerEvents: "none",
      }} />

      <div className="relative z-10 w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-3">
            <div className="w-7 h-7 border border-white/80 flex items-center justify-center">
              <div className="w-4 h-4 bg-white/80 transform rotate-45" />
            </div>
            <span className="font-serif font-medium text-2xl tracking-tight text-white/90">Signal</span>
          </div>
          <p className="text-sm text-white/40 font-mono uppercase tracking-widest">Sports Intelligence Platform</p>
        </div>

        <div style={{
          background: "linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.02))",
          borderRadius: "1.25rem",
          border: "1px solid rgba(255,255,255,0.08)",
          padding: "2rem",
          backdropFilter: "blur(20px)",
        }}>
          <div className="flex mb-6" style={{
            background: "rgba(255,255,255,0.04)",
            borderRadius: "0.625rem",
            padding: "3px",
          }}>
            <button
              onClick={() => { setMode("login"); setError(""); }}
              className="flex-1 py-2 text-sm font-medium transition-all"
              style={{
                borderRadius: "0.5rem",
                background: mode === "login" ? "rgba(255,255,255,0.1)" : "transparent",
                color: mode === "login" ? "white" : "rgba(255,255,255,0.4)",
              }}
              data-testid="button-tab-login"
            >
              Sign In
            </button>
            <button
              onClick={() => { setMode("register"); setError(""); }}
              className="flex-1 py-2 text-sm font-medium transition-all"
              style={{
                borderRadius: "0.5rem",
                background: mode === "register" ? "rgba(255,255,255,0.1)" : "transparent",
                color: mode === "register" ? "white" : "rgba(255,255,255,0.4)",
              }}
              data-testid="button-tab-register"
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-4 px-3 py-2 text-sm" style={{
              background: "rgba(239,68,68,0.1)",
              border: "1px solid rgba(239,68,68,0.2)",
              borderRadius: "0.5rem",
              color: "rgba(239,68,68,0.9)",
            }} data-testid="text-auth-error">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-white/40 mb-1.5">Name</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="Your name (optional)"
                  className="w-full px-3 py-2.5 text-sm text-white placeholder-white/20 outline-none transition-all"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: "0.625rem",
                  }}
                  data-testid="input-name"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-white/40 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@email.com"
                required
                className="w-full px-3 py-2.5 text-sm text-white placeholder-white/20 outline-none transition-all"
                style={{
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: "0.625rem",
                }}
                data-testid="input-email"
              />
            </div>

            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-white/40 mb-1.5">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === "register" ? "Min 8 characters" : "Enter password"}
                  required
                  className="w-full px-3 py-2.5 text-sm text-white placeholder-white/20 outline-none transition-all pr-10"
                  style={{
                    background: "rgba(255,255,255,0.04)",
                    border: "1px solid rgba(255,255,255,0.08)",
                    borderRadius: "0.625rem",
                  }}
                  data-testid="input-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                  data-testid="button-toggle-password"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 text-sm font-medium flex items-center justify-center gap-2 transition-all"
              style={{
                background: "linear-gradient(135deg, rgba(139,92,246,0.85), rgba(99,102,241,0.85))",
                borderRadius: "0.625rem",
                color: "white",
                border: "1px solid rgba(139,92,246,0.3)",
                opacity: loading ? 0.7 : 1,
              }}
              data-testid="button-auth-submit"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  {mode === "login" ? "Sign In" : "Create Account"}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-white/20 mt-6 font-mono">
          Signal &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
