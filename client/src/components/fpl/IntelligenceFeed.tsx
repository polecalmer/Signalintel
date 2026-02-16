import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, TrendingUp, TrendingDown, Minus, ExternalLink, ArrowRightLeft, Shield, Zap, Bot, X } from "lucide-react";
import { useLocation } from "wouter";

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
  "Market": "bg-[#3b82f6]",
};

function FplActionCard({ label, icon, url, variant = "default", internal, onClick }: {
  label: string;
  icon: React.ReactNode;
  url?: string;
  variant?: "default" | "urgent" | "transfer" | "dgw";
  internal?: boolean;
  onClick?: () => void;
}) {
  const [, navigate] = useLocation();
  const colorMap = {
    default: "border-foreground/20 bg-foreground/5 hover:bg-foreground/10 text-foreground/80 hover:text-foreground",
    urgent: "border-red-500/30 bg-red-500/5 hover:bg-red-500/15 text-red-400 hover:text-red-300",
    transfer: "border-emerald-500/30 bg-emerald-500/5 hover:bg-emerald-500/15 text-emerald-400 hover:text-emerald-300",
    dgw: "border-purple-500/30 bg-purple-500/5 hover:bg-purple-500/15 text-purple-400 hover:text-purple-300",
  };

  if (onClick) {
    return (
      <button
        onClick={onClick}
        data-testid={`fpl-action-${label.toLowerCase().replace(/\s+/g, "-")}`}
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-[9px] font-mono uppercase tracking-wider transition-all cursor-pointer group",
          colorMap[variant]
        )}
      >
        {icon}
        <span className="font-bold">{label}</span>
      </button>
    );
  }

  if (internal) {
    return (
      <button
        onClick={() => url && navigate(url)}
        data-testid={`fpl-action-${label.toLowerCase().replace(/\s+/g, "-")}`}
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-[9px] font-mono uppercase tracking-wider transition-all cursor-pointer group",
          colorMap[variant]
        )}
      >
        {icon}
        <span className="font-bold">{label}</span>
      </button>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      data-testid={`fpl-action-${label.toLowerCase().replace(/\s+/g, "-")}`}
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1.5 border text-[9px] font-mono uppercase tracking-wider transition-all cursor-pointer group",
        colorMap[variant]
      )}
    >
      {icon}
      <span className="font-bold">{label}</span>
      <ExternalLink className="w-2.5 h-2.5 opacity-50 group-hover:opacity-100 transition-opacity" />
    </a>
  );
}

function parsePlayerFromTitle(title: string): { name: string; team: string } {
  const match = title.match(/^(.+?)\s*\((\w+)\)/);
  if (match) return { name: match[1].trim(), team: match[2].trim() };
  return { name: title.split("—")[0].trim(), team: "" };
}

function parsePositionFromContent(content: string): string {
  const lower = content.toLowerCase();
  if (lower.includes("goalkeeper") || lower.includes("gkp")) return "GKP";
  if (lower.includes("defender") || lower.includes("def")) return "DEF";
  if (lower.includes("midfielder") || lower.includes("mid")) return "MID";
  if (lower.includes("forward") || lower.includes("fwd") || lower.includes("striker")) return "FWD";
  return "";
}

function parsePriceFromContent(content: string): string {
  const match = content.match(/£([\d.]+)m/);
  return match ? match[1] : "6.0";
}

function ReplacementPopup({ item, onClose }: { item: any; onClose: () => void }) {
  const { name, team } = parsePlayerFromTitle(item.title);
  const position = parsePositionFromContent(item.content);
  const price = parsePriceFromContent(item.content);

  const { data, isLoading, error } = useQuery<{ recommendation: string }>({
    queryKey: ["quick-rec", name, team],
    queryFn: async () => {
      const res = await fetch("/api/scout/quick-rec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerName: name, teamShort: team, position, price }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    staleTime: 5 * 60 * 1000,
  });

  return (
    <div className="mt-2 border border-border bg-background relative" data-testid="replacement-popup">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border bg-secondary/10">
        <div className="flex items-center gap-1.5">
          <Bot className="w-3 h-3 text-foreground" />
          <span className="text-[9px] font-mono uppercase font-bold tracking-wider text-foreground">Scout Recommendation</span>
        </div>
        <button
          onClick={onClose}
          className="p-0.5 hover:bg-secondary/30 transition-colors"
          data-testid="button-close-replacement"
        >
          <X className="w-3 h-3 text-muted-foreground" />
        </button>
      </div>

      <div className="px-3 py-2.5">
        {isLoading && (
          <div className="flex items-center gap-2 text-muted-foreground py-3">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span className="text-[10px] font-mono">Analyzing replacements for {name}...</span>
          </div>
        )}

        {error && (
          <div className="text-[10px] font-mono text-red-400 py-2">
            Scout is unavailable right now. Try the full Scout chat instead.
          </div>
        )}

        {data?.recommendation && (
          <div className="text-[11px] text-foreground/90 leading-relaxed whitespace-pre-wrap" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
            {data.recommendation}
          </div>
        )}
      </div>

      {data?.recommendation && (
        <div className="px-3 py-2 border-t border-border/30 flex gap-2">
          <FplActionCard
            label="Make Transfer"
            icon={<ArrowRightLeft className="w-3 h-3" />}
            url="https://fantasy.premierleague.com/transfers"
            variant="transfer"
          />
        </div>
      )}
    </div>
  );
}

function getActionCardsForItem(item: any): React.ReactNode[] {
  const cards: React.ReactNode[] = [];

  if (item.type === "Deadline") {
    cards.push(
      <FplActionCard
        key="lock-team"
        label="Lock in Your Team"
        icon={<Shield className="w-3 h-3" />}
        url="https://fantasy.premierleague.com/my-team"
        variant="urgent"
      />
    );
    cards.push(
      <FplActionCard
        key="make-transfers"
        label="Make Transfers"
        icon={<ArrowRightLeft className="w-3 h-3" />}
        url="https://fantasy.premierleague.com/transfers"
        variant="transfer"
      />
    );
  }

  if (item.type === "DGW Alert") {
    cards.push(
      <FplActionCard
        key="plan-dgw"
        label="Plan DGW Transfers"
        icon={<Zap className="w-3 h-3" />}
        url="https://fantasy.premierleague.com/transfers"
        variant="dgw"
      />
    );
    cards.push(
      <FplActionCard
        key="set-captain"
        label="Set Captain"
        icon={<Shield className="w-3 h-3" />}
        url="https://fantasy.premierleague.com/my-team"
        variant="dgw"
      />
    );
  }

  if (item.type === "Price Rise" || item.type === "Transfers In") {
    cards.push(
      <FplActionCard
        key="buy-now"
        label="Buy Before Price Rise"
        icon={<TrendingUp className="w-3 h-3" />}
        url="https://fantasy.premierleague.com/transfers"
        variant="transfer"
      />
    );
  }

  if (item.type === "Price Drop" || item.type === "Transfers Out") {
    cards.push(
      <FplActionCard
        key="sell-now"
        label="Sell Before Price Drop"
        icon={<TrendingDown className="w-3 h-3" />}
        url="https://fantasy.premierleague.com/transfers"
        variant="urgent"
      />
    );
  }

  if (item.type === "Hot Streak") {
    cards.push(
      <FplActionCard
        key="transfer-in"
        label="Transfer In"
        icon={<ArrowRightLeft className="w-3 h-3" />}
        url="https://fantasy.premierleague.com/transfers"
        variant="transfer"
      />
    );
  }

  if (item.type === "Summary") {
    cards.push(
      <FplActionCard
        key="view-team"
        label="View Your Team"
        icon={<Shield className="w-3 h-3" />}
        url="https://fantasy.premierleague.com/my-team"
        variant="default"
      />
    );
  }

  return cards;
}

function FeedItem({ item }: { item: any }) {
  const [showRec, setShowRec] = useState(false);
  const isInjuryItem = item.type === "Injured" || item.type === "Doubt";
  const actionCards = getActionCardsForItem(item);

  return (
    <div className="group" data-testid={`feed-item-${item.id}`}>
      <div className="flex items-baseline gap-2 mb-1 flex-wrap">
        <span className={cn(
          "font-bold uppercase px-1 py-0.5 text-[10px] leading-none text-black border border-black dark:border-transparent shrink-0",
          TYPE_COLORS[item.type] || "bg-[#c8d6e5]"
        )}>
          {item.source}
        </span>
        <span className="text-foreground/80 font-bold">[{item.type}]</span>
        <span className="text-foreground font-bold" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{item.title}</span>
      </div>

      <p className="text-muted-foreground leading-relaxed pl-1 border-l border-white/[0.06] rounded-sm ml-1 mb-2" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
        {item.content}
      </p>

      <div className="flex flex-wrap gap-1.5 mb-2 pl-1 ml-1">
        {isInjuryItem && (
          <FplActionCard
            label={showRec ? "Hide Recommendation" : "Find Replacement"}
            icon={showRec ? <X className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
            variant="urgent"
            onClick={() => setShowRec(!showRec)}
          />
        )}
        {actionCards}
      </div>

      {showRec && isInjuryItem && (
        <div className="pl-1 ml-1 mb-2">
          <ReplacementPopup item={item} onClose={() => setShowRec(false)} />
        </div>
      )}

      <div className="text-muted-foreground/60 text-[10px] text-right border-b border-border pb-2">
        {item.time} • GMT
      </div>
    </div>
  );
}

function MarketCard({ item }: { item: any }) {
  const [, navigate] = useLocation();
  const changePct = item.change_pct || "+0%";
  const isUp = changePct.startsWith("+") && changePct !== "+0%" && changePct !== "+0.0%";
  const isDown = changePct.startsWith("-");

  return (
    <div
      data-testid={`feed-market-${item.id}`}
      className="border border-border bg-secondary/5 hover:bg-secondary/15 transition-colors cursor-pointer group"
      onClick={() => navigate("/markets")}
    >
      <div className="px-2.5 py-1.5 border-b border-border/50 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="font-bold uppercase px-1 py-0.5 text-[10px] leading-none text-black border border-black dark:border-transparent bg-[#3b82f6] shrink-0">
            POLYMARKET
          </span>
          <span className="text-foreground/80 font-bold text-xs">[Market]</span>
        </div>
        <span className="text-muted-foreground/60 text-[10px]">{item.time}</span>
      </div>

      <div className="px-2.5 py-2">
        <div className="text-[11px] font-bold text-foreground leading-tight mb-2 group-hover:text-primary transition-colors" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
          {item.title}
        </div>

        <div className="flex items-center gap-3 mb-1.5">
          <div className="flex items-center gap-1">
            <span className="text-[9px] font-mono text-muted-foreground uppercase">Yes</span>
            <span className="text-xs font-mono font-bold text-emerald-500 tabular-nums">{item.yes_price}¢</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="text-[9px] font-mono text-muted-foreground uppercase">No</span>
            <span className="text-xs font-mono font-bold text-red-400 tabular-nums">{item.no_price}¢</span>
          </div>
          <div className="flex items-center gap-1 ml-auto">
            {isUp ? (
              <TrendingUp className="w-3 h-3 text-emerald-500" />
            ) : isDown ? (
              <TrendingDown className="w-3 h-3 text-red-400" />
            ) : (
              <Minus className="w-3 h-3 text-muted-foreground" />
            )}
            <span className={cn(
              "text-[10px] font-mono font-bold tabular-nums",
              isUp ? "text-emerald-500" : isDown ? "text-red-400" : "text-muted-foreground"
            )}>
              {changePct}
            </span>
          </div>
        </div>

        {item.volume > 0 && (
          <div className="text-[9px] font-mono text-muted-foreground/60">
            Vol: {item.volume >= 1_000_000 ? `$${(item.volume / 1_000_000).toFixed(1)}M` : item.volume >= 1_000 ? `$${(item.volume / 1_000).toFixed(0)}K` : `$${item.volume}`}
          </div>
        )}
      </div>
    </div>
  );
}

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
            {items.map((item: any) => {
              if (item.type === "Market") {
                return <MarketCard key={item.id} item={item} />;
              }
              return <FeedItem key={item.id} item={item} />;
            })}

            <div className="text-center py-4">
              <span className="text-muted-foreground text-[10px] animate-pulse">-- END OF STREAM --</span>
            </div>
          </div>
        </ScrollArea>
      )}
    </div>
  );
}

export { FplActionCard };
