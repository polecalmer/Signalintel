import { useEffect } from "react";
import { useLocation } from "wouter";
import { usePrivy } from "@privy-io/react-auth";
import { Loader2 } from "lucide-react";

export default function AuthPage() {
  const [, setLocation] = useLocation();
  const { ready, authenticated, login } = usePrivy();

  useEffect(() => {
    if (ready && authenticated) {
      setLocation("/scout");
      return;
    }
    if (ready && !authenticated) {
      login();
    }
  }, [ready, authenticated, login, setLocation]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4" style={{
      background: "linear-gradient(135deg, #0a0a0f 0%, #0d0d18 40%, #0f0a1a 70%, #0a0a0f 100%)",
    }}>
      <div style={{
        position: "fixed",
        inset: 0,
        background: "radial-gradient(ellipse at 30% 20%, rgba(59,130,246,0.06) 0%, transparent 50%), radial-gradient(ellipse at 70% 80%, rgba(59,130,246,0.04) 0%, transparent 50%)",
        pointerEvents: "none",
      }} />

      <div className="relative z-10 w-full max-w-md text-center">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="w-7 h-7 border border-white/80 flex items-center justify-center">
            <div className="w-4 h-4 bg-white/80 transform rotate-45" />
          </div>
          <span className="font-medium text-2xl tracking-tight text-white/90" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Signal</span>
        </div>
        <Loader2 className="w-6 h-6 animate-spin text-purple-400 mx-auto mb-4" />
        <p className="text-sm text-white/40 font-mono">Loading authentication...</p>
      </div>
    </div>
  );
}
