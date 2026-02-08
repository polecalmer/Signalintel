import React from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2 } from "lucide-react";

const TYPE_COLORS: Record<string, string> = {
  "Deadline": "bg-[#ff6b6b]",
  "Summary": "bg-[#54a0ff]",
  "Injured": "bg-[#ff6b6b]",
  "Doubt": "bg-[#ff9f43]",
  "Transfers In": "bg-[#10b981]",
  "Transfers Out": "bg-[#f43f5e]",
  "Price Rise": "bg-[#10b981]",
  "Price Drop": "bg-[#f43f5e]",
  "Hot Streak": "bg-[#f59e0b]",
  "DGW Alert": "bg-[#8b5cf6]",
};

export function IntelligenceFeed() {
  const { data: items = [], isLoading } = useQuery<any[]>({
    queryKey: ["/api/fpl/intelligence"],
  });

  return (
    <div className="flex flex-col h-full bg-background border-r border-border font-mono text-xs w-full transition-colors duration-300">
      <div className="bg-secondary/30 px-3 py-1 border-b border-border flex justify-between items-center shrink-0">
        <span className="text-muted-foreground font-bold uppercase tracking-wider">INTELLIGENCE_FEED</span>
        <span className="text-emerald-500">LIVE</span>
      </div>

      {isLoading && (
        <div className="flex-1 flex items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="w-3 h-3 animate-spin" />
          <span className="text-[10px] font-mono">Loading feed...</span>
        </div>
      )}

      {!isLoading && (
        <ScrollArea className="flex-1 bg-background p-3">
          <div className="space-y-6">
            {items.map((item: any) => (
              <div key={item.id} className="group" data-testid={`feed-item-${item.id}`}>
                <div className="flex items-baseline gap-2 mb-1 flex-wrap">
                  <span className={cn(
                    "font-bold uppercase px-1 py-0.5 text-[10px] leading-none text-black border border-black dark:border-transparent shrink-0",
                    TYPE_COLORS[item.type] || "bg-[#c8d6e5]"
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
      )}
    </div>
  );
}
