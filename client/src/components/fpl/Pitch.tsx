import React from "react";
import { cn } from "@/lib/utils";
import { User, Shield, AlertCircle, TrendingUp } from "lucide-react";
import tacticalPitch from "@/assets/images/tactical-pitch.png";

// Mock Data for a Fantasy Team (4-4-2)
const TEAM_DATA = {
  goalkeeper: [
    { id: 1, name: "Raya", team: "ARS", price: 5.6, points: 102, xP: 4.2, mkt: "45% CS", edge: "+12%" }
  ],
  defenders: [
    { id: 2, name: "Porro", team: "TOT", price: 5.8, points: 88, xP: 3.8, mkt: "12% G/A", edge: "-2%" },
    { id: 3, name: "Saliba", team: "ARS", price: 6.0, points: 95, xP: 4.5, mkt: "48% CS", edge: "+8%" },
    { id: 4, name: "Gabriel", team: "ARS", price: 6.1, points: 98, xP: 4.4, mkt: "48% CS", edge: "+7%" },
    { id: 5, name: "TAA", team: "LIV", price: 7.0, points: 110, xP: 5.1, mkt: "28% G/A", edge: "+15%" },
  ],
  midfielders: [
    { id: 6, name: "Saka", team: "ARS", price: 10.1, points: 145, xP: 6.8, mkt: "42% Sc", edge: "+5%" },
    { id: 7, name: "Palmer", team: "CHE", price: 10.8, points: 160, xP: 7.2, mkt: "55% G/A", edge: "+18%" },
    { id: 8, name: "Salah", team: "LIV", price: 13.1, points: 175, xP: 7.5, mkt: "48% Sc", edge: "+3%" },
    { id: 9, name: "Mbeumo", team: "BRE", price: 7.2, points: 115, xP: 5.2, mkt: "30% G/A", edge: "-5%" },
  ],
  forwards: [
    { id: 10, name: "Haaland", team: "MCI", price: 15.2, points: 180, xP: 8.5, mkt: "68% Sc", edge: "+10%" },
    { id: 11, name: "Isak", team: "NEW", price: 8.4, points: 120, xP: 5.8, mkt: "45% Sc", edge: "+8%" },
  ]
};

interface PlayerBadgeProps {
  player: typeof TEAM_DATA.goalkeeper[0];
  position: string;
}

const PlayerBadge = ({ player, position }: PlayerBadgeProps) => {
  const hasPositiveEdge = player.edge.startsWith("+");
  
  return (
    <div className="flex flex-col items-center group cursor-pointer relative">
      
      {/* Edge Indicator Popup (Hover) */}
      <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-all duration-200 z-20 bg-card border border-primary/30 p-2 rounded-sm shadow-xl min-w-[140px] pointer-events-none">
         <div className="flex justify-between items-center text-[10px] font-mono mb-1">
            <span className="text-muted-foreground">Mkt Implied</span>
            <span className="text-foreground">{player.mkt}</span>
         </div>
         <div className="flex justify-between items-center text-[10px] font-mono">
            <span className="text-muted-foreground">Edge</span>
            <span className={cn("font-bold", hasPositiveEdge ? "text-primary" : "text-destructive")}>{player.edge}</span>
         </div>
      </div>

      {/* Shirt / Icon */}
      <div className={cn(
        "w-12 h-12 rounded-full border-2 flex items-center justify-center shadow-lg transition-transform group-hover:scale-110 relative bg-card z-10",
        hasPositiveEdge ? "border-primary shadow-sm" : "border-muted-foreground/30"
      )}>
         <User className="w-6 h-6 text-foreground/80" />
         
         {/* Team Badge Mini */}
         <div className="absolute -bottom-1 -right-1 bg-background text-foreground text-[8px] font-bold px-1 py-0.5 border border-border rounded-none font-mono">
            {player.team}
         </div>
      </div>

      {/* Info Box */}
      <div className="mt-1 bg-background border border-border rounded-none px-2 py-1 text-center min-w-[80px] shadow-sm z-10 relative">
        <div className="text-xs font-bold text-foreground leading-none mb-0.5 font-serif">{player.name}</div>
        <div className="flex justify-between items-center gap-2">
           <span className="text-[10px] font-mono text-muted-foreground">£{player.price}</span>
           <span className={cn("text-[10px] font-mono font-bold", hasPositiveEdge ? "text-primary" : "text-muted-foreground")}>
              {player.edge}
           </span>
        </div>
      </div>
    </div>
  );
};

export function Pitch() {
  return (
    <div className="relative w-full aspect-[3/4] md:aspect-[4/3] max-w-4xl mx-auto bg-background rounded-none border border-border overflow-hidden select-none">
      {/* Background Image - Only visible in dark mode or very faint in light mode */}
      <div 
         className="absolute inset-0 z-0 opacity-5 dark:opacity-60 grayscale"
         style={{
            backgroundImage: `url(${tacticalPitch})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
         }}
      />
      
      {/* Pitch Grid Overlay - Stronger in light mode for wireframe look */}
      <div className="absolute inset-0 z-0 bg-[linear-gradient(rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.05)_1px,transparent_1px)] dark:bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[length:40px_40px]" />
      
      {/* Center Circle Wireframe */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 border border-black/5 dark:border-white/5 rounded-full z-0" />
      <div className="absolute top-0 left-1/4 right-1/4 h-32 border-b border-l border-r border-black/5 dark:border-white/5 z-0" />
      <div className="absolute bottom-0 left-1/4 right-1/4 h-32 border-t border-l border-r border-black/5 dark:border-white/5 z-0" />

      {/* Formation Layout */}
      <div className="relative z-10 h-full flex flex-col justify-between py-8 px-4">
        
        {/* GK */}
        <div className="flex justify-center">
          {TEAM_DATA.goalkeeper.map(p => <PlayerBadge key={p.id} player={p} position="GK" />)}
        </div>

        {/* DEF */}
        <div className="flex justify-around px-8">
          {TEAM_DATA.defenders.map(p => <PlayerBadge key={p.id} player={p} position="DEF" />)}
        </div>

        {/* MID */}
        <div className="flex justify-around px-4">
          {TEAM_DATA.midfielders.map(p => <PlayerBadge key={p.id} player={p} position="MID" />)}
        </div>

        {/* FWD */}
        <div className="flex justify-center gap-16">
          {TEAM_DATA.forwards.map(p => <PlayerBadge key={p.id} player={p} position="FWD" />)}
        </div>

      </div>
    </div>
  );
}
