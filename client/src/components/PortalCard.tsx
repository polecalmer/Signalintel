import React, { useState } from "react";
import { ChevronRight, Loader2, AlertTriangle } from "lucide-react";

export function PortalCard({
  title,
  tagline,
  image,
  accentColor,
  icon: Icon,
  onEnter,
  stats,
  actionLabel = "Enter",
  children,
  fullScreen = false,
  bgContent,
}: {
  title: string;
  tagline: string;
  image?: string;
  accentColor: string;
  icon: React.ElementType;
  onEnter?: () => void;
  stats?: React.ReactNode;
  actionLabel?: string;
  children?: React.ReactNode;
  fullScreen?: boolean;
  bgContent?: React.ReactNode;
}) {
  return (
    <div
      data-testid={`card-portal-${title.toLowerCase().replace(/\s/g, "-")}`}
      onClick={onEnter}
      role={onEnter ? "button" : undefined}
      tabIndex={onEnter ? 0 : undefined}
      onKeyDown={onEnter ? (e) => { if (e.key === "Enter") onEnter(); } : undefined}
      className={`group relative w-full overflow-hidden transition-all duration-500 ${fullScreen ? "h-full" : ""} ${onEnter ? "cursor-pointer" : ""}`}
      style={fullScreen ? { borderRadius: "0" } : { aspectRatio: children ? undefined : "3/1", borderRadius: "1rem" }}
    >
      {image ? (
        <img
          src={image}
          alt={title}
          className="absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.03]"
        />
      ) : bgContent ? (
        <div className="absolute inset-0">{bgContent}</div>
      ) : null}
      <div
        className="absolute inset-0"
        style={{
          background: image
            ? `linear-gradient(to right, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.65) 50%, rgba(0,0,0,0.3) 100%)`
            : `linear-gradient(135deg, rgba(255,255,255,0.04) 0%, rgba(0,0,0,0) 100%)`,
        }}
      />
      <div
        className="absolute bottom-0 left-0 right-0 h-[2px] transition-all duration-300 group-hover:h-1"
        style={{ background: `linear-gradient(to right, ${accentColor}, ${accentColor}60, transparent)` }}
      />

      <div className="relative flex flex-col justify-end h-full p-6 sm:p-8">
        <div className="mb-auto" />
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <div className="w-8 h-8 flex items-center justify-center" style={{
              background: `linear-gradient(135deg, ${accentColor}30, ${accentColor}15)`,
              borderRadius: "0.5rem",
              border: `1px solid ${accentColor}25`,
            }}>
              <Icon className="w-4 h-4" style={{ color: accentColor }} />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold leading-tight text-white" style={{ fontFamily: "system-ui, -apple-system, sans-serif", letterSpacing: "-0.02em" }}>
              {title}
            </h2>
          </div>
          <p className="text-xs text-white/40" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{tagline}</p>
        </div>

        {children ? (
          <div className="mt-6">{children}</div>
        ) : (
          <div className="flex items-end justify-between gap-4 mt-4">
            {stats && <div className="flex items-center gap-3 sm:gap-4 flex-wrap">{stats}</div>}
            {onEnter && (
              <span
                className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider shrink-0 transition-all group-hover:gap-2.5 ml-auto"
                style={{ color: accentColor, fontFamily: "system-ui, -apple-system, sans-serif" }}
              >
                {actionLabel}
                <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const TEAM_ID_KEY = "bespoke-fpl-team-id";

export function PortalLoginCard({
  title,
  tagline,
  image,
  accentColor,
  icon,
  onLogin,
  fullScreen = false,
}: {
  title: string;
  tagline: string;
  image: string;
  accentColor: string;
  icon: React.ElementType;
  onLogin: (id: number) => void;
  fullScreen?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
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

  if (!expanded) {
    return (
      <PortalCard
        title={title}
        tagline={tagline}
        image={image}
        accentColor={accentColor}
        icon={icon}
        fullScreen={fullScreen}
        onEnter={() => setExpanded(true)}
        actionLabel="Login"
        stats={
          <span className="text-[10px] text-white/40" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>Enter your FPL Team ID to access</span>
        }
      />
    );
  }

  return (
    <PortalCard
      title={title}
      tagline={tagline}
      image={image}
      accentColor={accentColor}
      icon={icon}
      fullScreen={fullScreen}
    >
      <div className="space-y-3">
        <div className="text-[10px] text-white/50 uppercase tracking-wider" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>FPL Team ID</div>
        <div className="flex gap-2">
          <input
            data-testid="input-team-id"
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
            placeholder="e.g. 1234567"
            className="flex-1 bg-white/[0.05] text-white text-xs px-3 py-2.5 placeholder:text-white/20 focus:outline-none transition-all"
            style={{
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: "0.625rem",
            }}
            autoFocus
          />
          <button
            data-testid="button-login"
            onClick={handleSubmit}
            disabled={!inputValue.trim() || loading}
            className="px-5 py-2.5 text-[11px] font-semibold uppercase tracking-wider transition-all disabled:opacity-30 flex items-center gap-2"
            style={{
              background: `linear-gradient(135deg, ${accentColor}dd, ${accentColor}aa)`,
              color: "white",
              border: `1px solid ${accentColor}40`,
              borderRadius: "0.625rem",
            }}
          >
            {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
            {loading ? "Connecting" : "Enter"}
          </button>
        </div>
        {error && (
          <div className="flex items-center gap-2 text-rose-400 text-[10px]" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
            <AlertTriangle className="w-3 h-3 shrink-0" />
            {error}
          </div>
        )}
        <div className="text-[9px] text-white/25" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
          Find your Team ID: fantasy.premierleague.com/entry/<span className="text-white/50">YOUR_ID</span>/event/25
        </div>
        <button
          onClick={() => setExpanded(false)}
          className="text-[9px] text-white/30 hover:text-white/50 uppercase tracking-wider transition-colors"
          style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}
        >
          Cancel
        </button>
      </div>
    </PortalCard>
  );
}
