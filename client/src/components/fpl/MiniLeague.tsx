import React from "react";
import { TrendingUp, TrendingDown, Minus, Crown, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";

const LEAGUE_DATA = [
  { rank: 1, name: "Slot Machine", manager: "Arne Slot", gw: 82, total: 1450, change: "up", exposure: "Haaland (C)" },
  { rank: 2, name: "Pep Roulette", manager: "Pep G.", gw: 65, total: 1442, change: "down", exposure: "Foden" },
  { rank: 3, name: "Arteta Ball", manager: "Mikel A.", gw: 78, total: 1435, change: "up", exposure: "Saka" },
  { rank: 4, name: "Ange Ball", manager: "Ange P.", gw: 95, total: 1420, change: "up", exposure: "Son (C)" },
  { rank: 5, name: "Ten Hag's Eras", manager: "Erik tH", gw: 42, total: 1380, change: "down", exposure: "Onana" },
  { rank: 6, name: "Dyche Ball", manager: "Sean D.", gw: 55, total: 1350, change: "same", exposure: "Pickford" },
];

export function MiniLeague() {
  return (
    <div className="flex flex-col h-full bg-background border-t border-border overflow-hidden">
      <div className="p-3 border-b border-border bg-background flex justify-between items-center">
        <h2 className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 font-serif text-foreground">
          <Crown className="w-3 h-3 text-foreground" /> BESPOKE INVITATIONAL
        </h2>
        <Button variant="ghost" size="icon" className="h-4 w-4 hover:bg-secondary rounded-none">
           <Users className="w-3 h-3 text-muted-foreground" />
        </Button>
      </div>

      <div className="grid grid-cols-12 gap-2 px-3 py-2 border-b border-border bg-secondary/10 text-[10px] font-mono text-muted-foreground uppercase tracking-wider">
         <div className="col-span-1 text-center">Rk</div>
         <div className="col-span-5">Team</div>
         <div className="col-span-2 text-right">GW</div>
         <div className="col-span-2 text-right">Tot</div>
         <div className="col-span-2 text-right">Key</div>
      </div>

      <ScrollArea className="flex-1 custom-scrollbar bg-background">
         {LEAGUE_DATA.map((team) => (
            <div key={team.rank} className={cn(
               "grid grid-cols-12 gap-2 px-3 py-2.5 border-b border-border items-center hover:bg-secondary/5 transition-colors cursor-pointer group",
               team.name === "Arteta Ball" && "bg-secondary/5" // Highlight "You" - Removed border-l to be cleaner
            )}>
               <div className="col-span-1 flex flex-col items-center justify-center">
                  <span className={cn("text-xs font-mono font-bold", team.rank === 1 ? "text-foreground" : "text-muted-foreground")}>{team.rank}</span>
                  <div className="mt-0.5">
                    {team.change === 'up' && <TrendingUp className="w-2 h-2 text-emerald-600" />}
                    {team.change === 'down' && <TrendingDown className="w-2 h-2 text-rose-600" />}
                    {team.change === 'same' && <Minus className="w-2 h-2 text-muted-foreground" />}
                  </div>
               </div>
               
               <div className="col-span-5 flex flex-col overflow-hidden">
                  <span className="text-xs font-bold text-foreground truncate group-hover:text-primary transition-colors font-serif">{team.name}</span>
                  <span className="text-[9px] text-muted-foreground truncate font-mono uppercase">{team.manager}</span>
               </div>

               <div className="col-span-2 text-right font-mono text-xs text-foreground/80">
                  {team.gw}
               </div>

               <div className="col-span-2 text-right font-mono text-xs font-bold text-foreground">
                  {team.total}
               </div>

               <div className="col-span-2 text-right flex justify-end">
                  <span className="text-[9px] font-mono text-muted-foreground border border-border px-1.5 py-0.5 truncate inline-block max-w-full bg-background">
                     {team.exposure}
                  </span>
               </div>
            </div>
         ))}
      </ScrollArea>
    </div>
  );
}
