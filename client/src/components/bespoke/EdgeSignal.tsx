import React from "react";
import { ArrowUpRight, ArrowRight, Zap, Target, TrendingUp, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";

interface EdgeSignalProps {
  player: string;
  team: string;
  opponent: string;
  market: string;
  modelProb: number;
  marketProb: number;
  confidence: "high" | "medium" | "low";
  reason: string;
  liquidity: string;
}

export function EdgeSignal({
  player,
  team,
  opponent,
  market,
  modelProb,
  marketProb,
  confidence,
  reason,
  liquidity
}: EdgeSignalProps) {
  // Calculate Edge
  const edge = modelProb - marketProb;
  const isPositive = edge > 0;
  const edgePercent = Math.abs(edge).toFixed(1);

  return (
    <Card className="bg-card border-border/60 hover:border-primary/50 transition-all duration-300 group tech-border overflow-hidden">
      <CardContent className="p-0">
        <div className="p-4 flex flex-col gap-4">
          
          {/* Header */}
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-mono px-1.5 py-0.5 rounded bg-secondary text-muted-foreground border border-border/50">FPL GW23</span>
                <span className="text-xs font-mono text-muted-foreground">{team} vs {opponent}</span>
              </div>
              <h3 className="font-display font-bold text-lg text-foreground flex items-center gap-2">
                {player}
                <span className="text-sm font-normal text-muted-foreground">to {market}</span>
              </h3>
            </div>
            
            <div className={cn(
              "flex flex-col items-end px-2 py-1 rounded bg-primary/10 border border-primary/20",
              confidence === "high" ? "shadow-[0_0_15px_rgba(var(--primary),0.2)]" : ""
            )}>
              <span className="text-xs font-mono text-primary/80 uppercase tracking-wider">Edge</span>
              <span className="font-mono font-bold text-xl text-primary leading-none">+{edgePercent}%</span>
            </div>
          </div>

          {/* Analysis Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs font-mono text-muted-foreground">
              <span>Market Implied: <span className="text-foreground font-bold">{marketProb.toFixed(1)}%</span></span>
              <span>Model Projected: <span className="text-primary font-bold">{modelProb.toFixed(1)}%</span></span>
            </div>
            
            <div className="h-2 w-full bg-secondary rounded-full overflow-hidden relative">
              {/* Market Marker */}
              <div 
                className="absolute top-0 bottom-0 w-1 bg-foreground z-10" 
                style={{ left: `${marketProb}%` }} 
              />
              
              {/* Model Marker & Fill */}
              <div 
                className="absolute top-0 bottom-0 bg-primary/30"
                style={{ 
                  left: `${Math.min(marketProb, modelProb)}%`,
                  width: `${Math.abs(modelProb - marketProb)}%`
                }}
              />
              
              <div 
                className="absolute top-0 bottom-0 w-1 bg-primary z-10" 
                style={{ left: `${modelProb}%` }} 
              />
            </div>
            
            <p className="text-xs text-muted-foreground italic border-l-2 border-primary/30 pl-2 mt-2">
              "{reason}"
            </p>
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-between pt-2 border-t border-border/30">
            <div className="flex items-center gap-2 text-xs font-mono text-muted-foreground">
              <Zap className="w-3 h-3 text-yellow-500" />
              <span>Liq: {liquidity}</span>
            </div>
            
            <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 font-mono font-bold tracking-tight h-8 group-hover:shadow-[0_0_12px_hsl(var(--primary)_/_0.6)] transition-all">
              EXECUTE <ArrowUpRight className="ml-1 w-3 h-3" />
            </Button>
          </div>
          
        </div>
      </CardContent>
    </Card>
  );
}
