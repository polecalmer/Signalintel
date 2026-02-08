import React from "react";
import { cn } from "@/lib/utils";
import { User } from "lucide-react";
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
}

interface PitchProps {
  picks?: PickPlayer[];
}

interface PlayerBadgeProps {
  player: PickPlayer;
}

const PlayerBadge = ({ player }: PlayerBadgeProps) => {
  const priceChangeStr = player.price_change >= 0 ? `+${Math.round(player.ownership_pct)}%` : `-${Math.round(player.ownership_pct)}%`;
  const isPositiveOwnership = player.ownership_pct > 15;
  
  return (
    <div className="flex flex-col items-center group cursor-pointer relative">
      
      <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-all duration-200 z-20 bg-card border border-primary/30 p-2 rounded-sm shadow-xl min-w-[140px] pointer-events-none">
         <div className="flex justify-between items-center text-[10px] font-mono mb-1">
            <span className="text-muted-foreground">Points</span>
            <span className="text-foreground">{player.total_points} pts</span>
         </div>
         <div className="flex justify-between items-center text-[10px] font-mono mb-1">
            <span className="text-muted-foreground">Form</span>
            <span className="text-foreground">{player.form.toFixed(1)}</span>
         </div>
         <div className="flex justify-between items-center text-[10px] font-mono">
            <span className="text-muted-foreground">Owned</span>
            <span className="text-foreground">{player.ownership_pct.toFixed(1)}%</span>
         </div>
      </div>

      <div className={cn(
        "w-12 h-12 rounded-full border-2 flex items-center justify-center shadow-lg transition-transform group-hover:scale-110 relative bg-card z-10",
        player.is_captain ? "border-yellow-400 shadow-yellow-400/20" : player.is_vice_captain ? "border-blue-400 shadow-blue-400/20" : "border-muted-foreground/30"
      )}>
         <User className="w-6 h-6 text-foreground/80" />
         
         <div className="absolute -bottom-1 -right-1 bg-background text-foreground text-[8px] font-bold px-1 py-0.5 border border-border rounded-none font-mono">
            {player.team_short}
         </div>
         {player.is_captain && (
           <div className="absolute -top-1 -left-1 bg-yellow-400 text-black text-[7px] font-bold w-4 h-4 flex items-center justify-center rounded-full">C</div>
         )}
         {player.is_vice_captain && (
           <div className="absolute -top-1 -left-1 bg-blue-400 text-white text-[7px] font-bold w-4 h-4 flex items-center justify-center rounded-full">V</div>
         )}
      </div>

      <div className="mt-1 bg-background border border-border rounded-none px-2 py-1 text-center min-w-[80px] shadow-sm z-10 relative">
        <div className="text-xs font-bold text-foreground leading-none mb-0.5 font-serif">{player.name}</div>
        <div className="flex justify-between items-center gap-2">
           <span className="text-[10px] font-mono text-muted-foreground">{"\u00A3"}{player.price.toFixed(1)}</span>
           <span className={cn("text-[10px] font-mono font-bold", player.price_change > 0 ? "text-primary" : player.price_change < 0 ? "text-destructive" : "text-muted-foreground")}>
              {player.price_change > 0 ? "+" : ""}{player.price_change >= 0 ? `+${player.ownership_pct.toFixed(0)}%` : `-${player.ownership_pct.toFixed(0)}%`}
           </span>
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
      <div className="relative w-full aspect-[3/4] md:aspect-[4/3] max-w-4xl mx-auto bg-background rounded-none border border-border overflow-hidden select-none flex items-center justify-center">
        <span className="text-muted-foreground font-mono text-sm">Enter your Team ID to view your squad</span>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-[3/4] md:aspect-[4/3] max-w-4xl mx-auto bg-background rounded-none border border-border overflow-hidden select-none">
      <div 
         className="absolute inset-0 z-0 opacity-5 dark:opacity-60 grayscale"
         style={{
            backgroundImage: `url(${tacticalPitch})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
         }}
      />
      
      <div className="absolute inset-0 z-0 bg-[linear-gradient(rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.05)_1px,transparent_1px)] dark:bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[length:40px_40px]" />
      
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 border border-black/5 dark:border-white/5 rounded-full z-0" />
      <div className="absolute top-0 left-1/4 right-1/4 h-32 border-b border-l border-r border-black/5 dark:border-white/5 z-0" />
      <div className="absolute bottom-0 left-1/4 right-1/4 h-32 border-t border-l border-r border-black/5 dark:border-white/5 z-0" />

      <div className="relative z-10 h-full flex flex-col justify-between py-8 px-4">
        
        <div className="flex justify-center">
          {gk.map(p => <PlayerBadge key={p.element} player={p} />)}
        </div>

        <div className="flex justify-around px-8">
          {def.map(p => <PlayerBadge key={p.element} player={p} />)}
        </div>

        <div className="flex justify-around px-4">
          {mid.map(p => <PlayerBadge key={p.element} player={p} />)}
        </div>

        <div className={cn("flex justify-center", fwd.length >= 3 ? "gap-8" : "gap-16")}>
          {fwd.map(p => <PlayerBadge key={p.element} player={p} />)}
        </div>

      </div>
    </div>
  );
}
