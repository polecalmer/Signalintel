import React, { useState, useEffect } from "react";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import {
  FileText,
  TrendingUp,
  Search,
  Filter,
  User,
  Users,
  Target,
  ArrowRight,
  Activity,
  Loader2,
  AlertTriangle,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

import { PortalLoginCard } from "@/components/PortalCard";
import portalResearchImg from "@/assets/images/portal-research.png";
import { ClipboardList } from "lucide-react";
import { useUserProfile } from "@/hooks/use-user-profile";

const TEAM_ID_KEY = "bespoke-fpl-team-id";

function ContextRow({ data, type }: { data: any; type: "TEAM" | "RIVAL" }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0 hover:bg-secondary/30 px-3 cursor-pointer group transition-colors">
      <div className="flex items-center gap-2 min-w-0">
        <div
          className={cn(
            "w-1.5 h-1.5 rounded-full shrink-0",
            data.status === "Warning"
              ? "bg-rose-500"
              : data.status === "Good"
                ? "bg-emerald-500"
                : "bg-muted-foreground"
          )}
        />
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-semibold text-foreground">{data.player}</span>
            {type === "RIVAL" && (
              <span className="text-[9px] text-muted-foreground bg-secondary px-1 border border-border">
                {data.rival_context || data.team}
              </span>
            )}
          </div>
          <div className="text-[10px] text-muted-foreground line-clamp-1">{data.note}</div>
        </div>
      </div>
      <div className="text-right shrink-0 ml-2">
        {type === "TEAM" ? (
          <span
            className={cn(
              "text-[10px] font-mono",
              data.metric.startsWith("-") || data.metric.startsWith("Out")
                ? "text-rose-500"
                : data.metric.startsWith("+") || data.status === "Good"
                  ? "text-emerald-500"
                  : "text-muted-foreground"
            )}
          >
            {data.metric}
          </span>
        ) : (
          <span
            className={cn(
              "text-[9px] font-mono",
              data.impact === "High" ? "text-rose-500" : "text-muted-foreground"
            )}
          >
            {data.impact}
          </span>
        )}
      </div>
    </div>
  );
}

function FeedItem({
  item,
  isSelected,
  onClick,
}: {
  item: any;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <div
      data-testid={`feed-item-${item.id}`}
      className={cn(
        "flex gap-3 p-3 border-b border-border hover:bg-secondary/20 cursor-pointer group transition-colors",
        isSelected && "bg-secondary/30 border-l-2 border-l-primary"
      )}
      onClick={onClick}
    >
      <div className="w-14 shrink-0 pt-1">
        <span className="text-[10px] font-mono text-muted-foreground">{item.time}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5 flex-wrap">
          <Badge
            variant="outline"
            className={cn(
              "text-[9px] px-1 py-0 h-4 rounded-none border font-mono uppercase",
              item.type === "REPORT"
                ? "border-blue-500/30 text-blue-500 bg-blue-500/5"
                : item.type === "DATA"
                  ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/5"
                  : item.type === "NEWS"
                    ? "border-rose-500/30 text-rose-500 bg-rose-500/5"
                    : item.type === "ALERT"
                      ? "border-amber-500/30 text-amber-500 bg-amber-500/5"
                      : "border-primary/30 text-primary bg-primary/5"
            )}
          >
            {item.type}
          </Badge>
          <span className="text-[10px] font-bold uppercase text-muted-foreground">
            {item.source}
          </span>
          {item.relevance && (
            <span className="text-[9px] text-muted-foreground/60 italic ml-auto">
              • {item.relevance}
            </span>
          )}
        </div>
        <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors leading-tight mb-1" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
          {item.title}
        </h3>
        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
          {item.preview}
        </p>
        {item.tags && item.tags.length > 0 && (
          <div className="flex gap-1 mt-1.5 flex-wrap">
            {item.tags.map((tag: string) => (
              <span
                key={tag}
                className="text-[8px] font-mono uppercase px-1 py-0.5 bg-secondary/50 text-muted-foreground border border-border/50"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
      <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/30 group-hover:text-muted-foreground shrink-0 mt-1 transition-colors" />
    </div>
  );
}

function InsightPanel({ item }: { item: any }) {
  if (!item) {
    return (
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center text-muted-foreground">
          <FileText className="w-8 h-8 mx-auto mb-3 opacity-30" />
          <p className="text-xs font-mono">Select an item from the feed to view details</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-2 mb-1.5">
          <Badge
            variant="outline"
            className={cn(
              "text-[9px] px-1 py-0 h-4 rounded-none border font-mono uppercase",
              item.type === "REPORT"
                ? "border-blue-500/30 text-blue-500 bg-blue-500/5"
                : item.type === "DATA"
                  ? "border-emerald-500/30 text-emerald-500 bg-emerald-500/5"
                  : item.type === "NEWS"
                    ? "border-rose-500/30 text-rose-500 bg-rose-500/5"
                    : item.type === "ALERT"
                      ? "border-amber-500/30 text-amber-500 bg-amber-500/5"
                      : "border-primary/30 text-primary bg-primary/5"
            )}
          >
            {item.type}
          </Badge>
          <span className="text-[10px] font-bold uppercase text-muted-foreground">
            {item.source}
          </span>
        </div>
        <h2 className="text-sm font-bold text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>{item.title}</h2>
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">
              Analysis
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">{item.detail}</p>
          </div>

          {item.key_stat && (
            <div className="space-y-2">
              <div className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">
                Key Stat
              </div>
              <div className="bg-background border border-border p-3">
                <div className="flex justify-between items-end mb-1.5">
                  <span className="text-xs text-foreground">{item.key_stat.label}</span>
                  <span
                    className={cn(
                      "text-sm font-mono font-bold",
                      item.key_stat.direction === "up"
                        ? "text-emerald-500"
                        : item.key_stat.direction === "down"
                          ? "text-rose-500"
                          : "text-muted-foreground"
                    )}
                  >
                    {item.key_stat.value}
                  </span>
                </div>
                <div className="w-full bg-secondary h-1.5 overflow-hidden">
                  <div
                    className={cn(
                      "h-full transition-all",
                      item.key_stat.direction === "up"
                        ? "bg-emerald-500"
                        : item.key_stat.direction === "down"
                          ? "bg-rose-500"
                          : "bg-muted-foreground"
                    )}
                    style={{ width: `${Math.min(item.key_stat.pct, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          )}

          {item.related_players && item.related_players.length > 0 && (
            <div className="border-t border-border pt-4">
              <div className="text-[10px] font-bold uppercase text-muted-foreground mb-3 tracking-wider">
                Related Assets
              </div>
              <div className="space-y-2">
                {item.related_players.map((rp: any, i: number) => (
                  <div
                    key={i}
                    className="flex items-center justify-between text-xs p-2 bg-secondary/30 border border-border"
                  >
                    <span className="font-semibold text-foreground">{rp.name}</span>
                    <span
                      className={cn(
                        "font-mono text-[10px]",
                        rp.action === "Sell Risk" || rp.action === "Sell"
                          ? "text-rose-500"
                          : rp.action === "Buy Signal" || rp.action === "Differential"
                            ? "text-emerald-500"
                            : "text-muted-foreground"
                      )}
                    >
                      {rp.action}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {item.tags && item.tags.length > 0 && (
            <div className="border-t border-border pt-4">
              <div className="text-[10px] font-bold uppercase text-muted-foreground mb-2 tracking-wider">
                Tags
              </div>
              <div className="flex gap-1.5 flex-wrap">
                {item.tags.map((tag: string) => (
                  <span
                    key={tag}
                    className="text-[9px] font-mono uppercase px-1.5 py-0.5 bg-secondary/50 text-muted-foreground border border-border"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 border-t border-border bg-background">
        <Button
          data-testid="button-run-simulation"
          className="w-full h-8 text-xs font-semibold bg-foreground text-background hover:bg-foreground/90 rounded-none font-mono uppercase"
          onClick={() => {
            window.location.href = "/simulations";
          }}
        >
          Run Simulation
        </Button>
      </div>
    </div>
  );
}

function AnalysisDashboard({ teamId }: { teamId: number }) {
  const [feedTab, setFeedTab] = useState("Relevance Feed");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const { data: researchItems = [], isLoading: researchLoading } = useQuery<any[]>({
    queryKey: ["/api/fpl/research"],
  });

  const { data: squadData, isLoading: squadLoading } = useQuery<any>({
    queryKey: [`/api/fpl/squad-impact/${teamId}`],
    enabled: !!teamId,
  });

  const squadImpact = squadData?.squad || [];
  const rivalWatch = squadData?.rivals || [];
  const alertCount = squadImpact.filter((s: any) => s.status === "Warning").length;

  const filteredItems = searchTerm
    ? researchItems.filter(
        (item: any) =>
          item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.preview.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.tags?.some((t: string) => t.toLowerCase().includes(searchTerm.toLowerCase()))
      )
    : researchItems;

  const selectedItem = researchItems.find((item: any) => item.id === selectedItemId) || null;

  useEffect(() => {
    if (researchItems.length > 0 && !selectedItemId) {
      setSelectedItemId(researchItems[0].id);
    }
  }, [researchItems, selectedItemId]);

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden">
        <div className="h-14 border-b border-border flex items-center justify-between px-4 bg-background shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-secondary/50 border border-border">
              <FileText className="w-4 h-4 text-foreground" />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-foreground" style={{ fontFamily: "system-ui, -apple-system, sans-serif" }}>
                Analysis Terminal
              </h1>
              <p className="text-[10px] text-muted-foreground font-mono">
                Squad Intelligence & Research
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-muted-foreground" />
              <input
                data-testid="input-research-search"
                className="bg-secondary/30 border border-border py-1.5 pl-8 pr-3 text-xs w-64 focus:w-80 transition-all outline-none placeholder:text-muted-foreground font-mono"
                placeholder="Query knowledge base..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <Button
              variant="outline"
              className="h-8 w-8 p-0 border-border hover:bg-secondary rounded-none"
            >
              <Filter className="w-3.5 h-3.5 text-muted-foreground" />
            </Button>
          </div>
        </div>

        <div className="flex flex-1 overflow-hidden">
          <div className="w-72 border-r border-border bg-card/10 flex flex-col shrink-0 hidden lg:flex">
            <div className="flex flex-col border-b border-border">
              <div className="p-3 bg-secondary/20 border-b border-border flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <User className="w-3 h-3" /> My Squad Impact
                </span>
                {alertCount > 0 && (
                  <Badge
                    variant="outline"
                    className="text-[9px] h-4 px-1 border-border font-mono text-muted-foreground rounded-none"
                  >
                    {alertCount} Alert{alertCount !== 1 ? "s" : ""}
                  </Badge>
                )}
              </div>
              {squadLoading ? (
                <div className="flex items-center justify-center py-6 gap-2 text-muted-foreground">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span className="text-[10px] font-mono">Loading squad...</span>
                </div>
              ) : squadImpact.length === 0 ? (
                <div className="p-3 text-center">
                  <p className="text-[10px] text-muted-foreground font-mono">
                    No squad data available
                  </p>
                </div>
              ) : (
                <ScrollArea className="max-h-[220px]">
                  {squadImpact.map((item: any) => (
                    <ContextRow key={item.id} data={item} type="TEAM" />
                  ))}
                </ScrollArea>
              )}
            </div>

            <div className="flex flex-col border-b border-border">
              <div className="p-3 bg-secondary/20 border-b border-border flex justify-between items-center">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Users className="w-3 h-3" /> Rival Watch
                </span>
              </div>
              {squadLoading ? (
                <div className="flex items-center justify-center py-4 gap-2 text-muted-foreground">
                  <Loader2 className="w-3 h-3 animate-spin" />
                  <span className="text-[10px] font-mono">Loading...</span>
                </div>
              ) : rivalWatch.length === 0 ? (
                <div className="p-3 text-center">
                  <p className="text-[10px] text-muted-foreground font-mono">
                    No rival data available
                  </p>
                </div>
              ) : (
                <div>
                  {rivalWatch.slice(0, 5).map((item: any, i: number) => (
                    <ContextRow key={i} data={item} type="RIVAL" />
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1 p-3 bg-background overflow-auto">
              <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                <Target className="w-3 h-3" /> Quick Links
              </div>
              <div className="space-y-2">
                <a
                  href="/scout"
                  className="flex items-center gap-2 bg-secondary/30 border border-border p-2.5 hover:bg-secondary/50 transition-colors group"
                >
                  <Activity className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary" />
                  <div className="flex-1">
                    <div className="text-[11px] font-semibold text-foreground">
                      Ask Scout AI
                    </div>
                    <div className="text-[9px] text-muted-foreground">
                      Chat with AI about any FPL topic
                    </div>
                  </div>
                  <ArrowRight className="w-3 h-3 text-muted-foreground group-hover:text-primary" />
                </a>
                <a
                  href="/simulations"
                  className="flex items-center gap-2 bg-secondary/30 border border-border p-2.5 hover:bg-secondary/50 transition-colors group"
                >
                  <TrendingUp className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary" />
                  <div className="flex-1">
                    <div className="text-[11px] font-semibold text-foreground">
                      GW Projections
                    </div>
                    <div className="text-[9px] text-muted-foreground">
                      View player projections & fixtures
                    </div>
                  </div>
                  <ArrowRight className="w-3 h-3 text-muted-foreground group-hover:text-primary" />
                </a>
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-col min-w-0 bg-background border-r border-border">
            <div className="h-10 border-b border-border flex items-center justify-between px-3 bg-card/20 shrink-0">
              <div className="flex gap-4">
                {["Relevance Feed", "Latest", "Saved"].map((tab) => (
                  <button
                    key={tab}
                    data-testid={`button-feed-${tab.toLowerCase().replace(/\s/g, "-")}`}
                    onClick={() => setFeedTab(tab)}
                    className={cn(
                      "text-xs font-medium h-10 px-1 transition-colors font-mono uppercase",
                      feedTab === tab
                        ? "font-semibold text-foreground border-b-2 border-primary"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 text-[10px] text-muted-foreground font-mono">
                <span>Sources: {researchItems.length > 0 ? `${new Set(researchItems.map((i: any) => i.source)).size} Active` : "..."}</span>
              </div>
            </div>

            <ScrollArea className="flex-1">
              {researchLoading ? (
                <div className="flex items-center justify-center py-16 gap-2 text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-xs font-mono">Loading research feed...</span>
                </div>
              ) : filteredItems.length === 0 ? (
                <div className="flex items-center justify-center py-16 text-muted-foreground">
                  <div className="text-center">
                    <AlertTriangle className="w-5 h-5 mx-auto mb-2 opacity-30" />
                    <p className="text-xs font-mono">
                      {searchTerm ? "No results match your search" : "No research items available"}
                    </p>
                  </div>
                </div>
              ) : (
                filteredItems.map((item: any) => (
                  <FeedItem
                    key={item.id}
                    item={item}
                    isSelected={item.id === selectedItemId}
                    onClick={() => setSelectedItemId(item.id)}
                  />
                ))
              )}
            </ScrollArea>
          </div>

          <div className="w-80 bg-card/10 flex flex-col shrink-0 hidden xl:flex">
            <InsightPanel item={selectedItem} />
          </div>
        </div>
      </div>
    </TerminalLayout>
  );
}

export default function Analysis() {
  const { teamId: linkedTeamId, profileLoading } = useUserProfile();
  const [teamId, setTeamId] = useState<number | null>(null);

  useEffect(() => {
    if (linkedTeamId) {
      setTeamId(linkedTeamId);
      localStorage.setItem(TEAM_ID_KEY, String(linkedTeamId));
      return;
    }
    const stored = localStorage.getItem(TEAM_ID_KEY);
    if (stored) {
      const id = parseInt(stored);
      if (!isNaN(id) && id > 0) setTeamId(id);
    }
  }, [linkedTeamId]);

  if (profileLoading) {
    return (
      <TerminalLayout>
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      </TerminalLayout>
    );
  }

  if (!teamId) {
    return (
      <TerminalLayout>
        <PortalLoginCard
          title="Analysis"
          tagline="Squad intelligence & research feed"
          image={portalResearchImg}
          accentColor="#f59e0b"
          icon={ClipboardList}
          onLogin={(id) => {
            setTeamId(id);
            localStorage.setItem(TEAM_ID_KEY, String(id));
          }}
          fullScreen
        />
      </TerminalLayout>
    );
  }

  return <AnalysisDashboard teamId={teamId} />;
}
