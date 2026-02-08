import React from "react";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";

const NEWS_ITEMS = [
  {
    id: 1,
    source: "FPL Wire",
    type: "Podcast",
    time: "10:45",
    title: "Haaland vs Salah Captaincy Debate",
    content: "Underlying numbers suggest Haaland's home form (xG 1.24/90) significantly outweighs Salah's away metrics vs United. The panel unanimously backs Haaland for GW23 captaincy despite the 'big game' narrative. Key differential: Isak's ownership in top 10k is <15%, making him the primary rank climber this week."
  },
  {
    id: 2,
    source: "Ben Dinnery",
    type: "Injury",
    time: "09:30",
    title: "Saka Training Update",
    content: "Bukayo Saka was NOT spotted in open training today. Arteta remains coy in presser: 'We have to assess him.' Historical data shows Saka starts 85% of games when flagged yellow, but reduced minutes risk is high. Recommendation: Hold transfer, but have a playing bench option ready."
  },
  {
    id: 3,
    source: "Opta Analyst",
    type: "Research",
    time: "Yesterday",
    title: "Defensive Fragility: Man Utd",
    content: "Man Utd have conceded 14 big chances in their last 4 matches, the worst in the league. Their xGA (Expected Goals Against) is 2.4/90. Targeting their right flank (Dalot/Maguire channel) has yielded high returns for opposing wingers. Diaz/Nunez are prime assets this week."
  },
  {
    id: 4,
    source: "Fabrizio Romano",
    type: "News",
    time: "Yesterday",
    title: "Toney Transfer Rumors",
    content: "Ivan Toney's potential move to Chelsea is advancing. If completed before deadline, his price is locked until next gameweek. Brentford have already recalled reinforcements. Wissa expected to take penalties in Toney's absence - huge value at £6.0m."
  }
];

export function IntelligenceFeed() {
  return (
    <div className="flex flex-col h-full bg-background border-r border-border font-mono text-xs w-full max-w-md transition-colors duration-300">
      {/* Terminal Header */}
      <div className="bg-secondary/30 px-3 py-1 border-b border-border flex justify-between items-center shrink-0">
        <span className="text-muted-foreground font-bold uppercase tracking-wider">INTELLIGENCE_FEED</span>
        <span className="text-emerald-500">LIVE</span>
      </div>

      <ScrollArea className="flex-1 bg-background p-3">
        <div className="space-y-6">
          {NEWS_ITEMS.map((item) => (
            <div key={item.id} className="group">
              <div className="flex items-baseline gap-2 mb-1">
                <span className={cn(
                  "font-bold uppercase px-1 py-0.5 text-[10px] leading-none text-black border border-black dark:border-transparent",
                  item.type === 'Podcast' ? "bg-[#ff9f43]" :
                  item.type === 'Injury' ? "bg-[#ff6b6b]" :
                  item.type === 'Research' ? "bg-[#54a0ff]" :
                  "bg-[#c8d6e5]"
                )}>
                  {item.source}
                </span>
                <span className="text-foreground/80 font-bold">[{item.type}]</span>
                <span className="text-foreground font-bold font-serif">{item.title}</span>
              </div>
              
              <p className="text-muted-foreground leading-relaxed pl-1 border-l border-border ml-1 mb-2 font-serif">
                {item.content}
              </p>
              
              <div className="text-muted-foreground/60 text-[10px] text-right border-b border-border pb-2">
                {item.time} • GMT
              </div>
            </div>
          ))}
          
          <div className="text-center py-4">
             <span className="text-muted-foreground text-[10px] animate-pulse">-- END OF STREAM --</span>
          </div>
        </div>
      </ScrollArea>
    </div>
  );
}
