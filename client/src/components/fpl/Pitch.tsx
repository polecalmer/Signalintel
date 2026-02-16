import React from "react";
import { cn } from "@/lib/utils";
import tacticalPitch from "@/assets/images/tactical-pitch.png";

interface PickPlayer {
  element: number;
  position: number;
  multiplier: number;
  is_captain: boolean;
  is_vice_captain: boolean;
  name: string;
  full_name: string;
  team_short: string;
  element_type: string;
  price: number;
  total_points: number;
  event_points: number;
  form: number;
  ownership_pct: number;
  price_change: number;
  minutes?: number;
  has_played?: boolean;
  fixture_finished?: boolean;
  bonus?: number;
}

interface PitchProps {
  picks?: PickPlayer[];
}

interface PlayerBadgeProps {
  player: PickPlayer;
}

const PlayerBadge = ({ player }: PlayerBadgeProps) => {
  const hasPlayed = player.has_played && (player.minutes ?? 0) > 0;
  const fixtureStartedButDidntPlay = player.has_played && (player.minutes ?? 0) === 0;
  const notYetPlayed = !player.has_played;
  const displayPoints = (player.event_points || 0) * (player.multiplier || 1);

  return (
    <div className="flex flex-col items-center group cursor-pointer relative">

      <div className="absolute -top-14 opacity-0 group-hover:opacity-100 transition-all duration-150 z-30 bg-background/95 backdrop-blur-md border border-white/10 p-2 shadow-lg rounded-lg min-w-[130px] pointer-events-none">
        <div className="flex justify-between items-center text-[9px] font-mono mb-0.5">
          <span className="text-muted-foreground uppercase">GW</span>
          <span className="text-foreground tabular-nums">{displayPoints}</span>
        </div>
        <div className="flex justify-between items-center text-[9px] font-mono mb-0.5">
          <span className="text-muted-foreground uppercase">Min</span>
          <span className="text-foreground tabular-nums">{player.minutes ?? "—"}'</span>
        </div>
        <div className="flex justify-between items-center text-[9px] font-mono mb-0.5">
          <span className="text-muted-foreground uppercase">Tot</span>
          <span className="text-foreground tabular-nums">{player.total_points}</span>
        </div>
        <div className="flex justify-between items-center text-[9px] font-mono mb-0.5">
          <span className="text-muted-foreground uppercase">Form</span>
          <span className="text-foreground tabular-nums">{player.form.toFixed(1)}</span>
        </div>
        <div className="flex justify-between items-center text-[9px] font-mono">
          <span className="text-muted-foreground uppercase">Own</span>
          <span className="text-foreground tabular-nums">{player.ownership_pct.toFixed(1)}%</span>
        </div>
      </div>

      <div className={cn(
        "relative z-10 min-w-[72px] max-w-[88px] transition-opacity",
        fixtureStartedButDidntPlay && "opacity-50"
      )}>
        <div className={cn(
          "border bg-background/90 backdrop-blur-sm rounded-lg",
          player.is_captain ? "border-amber-500/50"
            : player.is_vice_captain ? "border-sky-400/40"
            : fixtureStartedButDidntPlay ? "border-red-500/30"
            : hasPlayed ? "border-white/[0.08]"
            : "border-white/[0.05]",
        )}>
          {(player.is_captain || player.is_vice_captain) && (
            <div className={cn(
              "absolute -top-0.5 -right-0.5 z-20 text-[7px] font-bold font-mono w-3.5 h-3.5 flex items-center justify-center rounded",
              player.is_captain ? "bg-amber-500/80 text-black" : "bg-sky-400/70 text-white"
            )}>
              {player.is_captain ? "C" : "V"}
            </div>
          )}

          <div className="px-1.5 pt-1.5 pb-0.5">
            <div className="flex items-center justify-between gap-1 mb-0.5">
              <span className={cn(
                "text-[10px] font-bold leading-none font-mono truncate",
                fixtureStartedButDidntPlay ? "text-red-400/60 line-through decoration-red-500/40" : "text-foreground"
              )}>{player.name}</span>
            </div>
            <span className="text-[8px] font-mono text-muted-foreground/60 uppercase">{player.team_short}</span>
          </div>

          <div className={cn(
            "px-1.5 py-1 border-t flex justify-between items-center",
            fixtureStartedButDidntPlay ? "border-red-500/20 bg-red-950/20" : "border-white/[0.06]"
          )}>
            {hasPlayed || fixtureStartedButDidntPlay ? (
              <>
                <span className={cn(
                  "text-[10px] font-mono font-bold tabular-nums",
                  fixtureStartedButDidntPlay ? "text-red-400/50"
                    : displayPoints >= 10 ? "text-emerald-400"
                    : displayPoints >= 6 ? "text-emerald-400/70"
                    : displayPoints >= 3 ? "text-foreground/80"
                    : displayPoints > 0 ? "text-amber-400/70"
                    : "text-red-400/60"
                )}>
                  {displayPoints}
                </span>
                <span className="text-[8px] font-mono text-muted-foreground/40 tabular-nums">{player.minutes}'</span>
              </>
            ) : (
              <>
                <span className="text-[9px] font-mono text-muted-foreground/50 tabular-nums">{"\u00A3"}{player.price.toFixed(1)}</span>
                <span className="text-[8px] font-mono text-muted-foreground/30">—</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export function Pitch({ picks }: PitchProps) {
  const starters = (picks || []).filter(p => p.position <= 11);

  const gk = starters.filter(p => p.element_type === "GKP");
  const def = starters.filter(p => p.element_type === "DEF");
  const mid = starters.filter(p => p.element_type === "MID");
  const fwd = starters.filter(p => p.element_type === "FWD");

  if (!picks || picks.length === 0) {
    return (
      <div className="relative w-full aspect-[3/4] md:aspect-[4/3] max-w-4xl mx-auto bg-background border border-white/[0.06] rounded-xl overflow-hidden select-none flex items-center justify-center">
        <span className="text-muted-foreground font-mono text-sm">Enter your Team ID to view your squad</span>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-[3/4] md:aspect-[4/3] max-w-4xl mx-auto bg-background border border-white/[0.06] rounded-xl overflow-hidden select-none">
      <div 
        className="absolute inset-0 z-0 opacity-[0.03] dark:opacity-[0.08]"
        style={{
          backgroundImage: `url(${tacticalPitch})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'grayscale(1)',
        }}
      />

      <div className="absolute inset-0 z-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[length:48px_48px]" />

      <div className="relative z-10 h-full flex flex-col justify-between py-6 px-3">

        <div className="flex justify-center">
          {gk.map(p => <PlayerBadge key={p.element} player={p} />)}
        </div>

        <div className="flex justify-around px-6">
          {def.map(p => <PlayerBadge key={p.element} player={p} />)}
        </div>

        <div className="flex justify-around px-2">
          {mid.map(p => <PlayerBadge key={p.element} player={p} />)}
        </div>

        <div className={cn("flex justify-center", fwd.length >= 3 ? "gap-6" : "gap-14")}>
          {fwd.map(p => <PlayerBadge key={p.element} player={p} />)}
        </div>

      </div>
    </div>
  );
}
