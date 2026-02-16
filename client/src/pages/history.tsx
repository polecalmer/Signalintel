import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Database, 
  Search, 
  Download, 
  ArrowUpDown,
  MoreHorizontal,
  Loader2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

type SortField = 'pts' | 'price' | 'goals' | 'assists' | 'minutes' | 'xG' | 'xA' | 'form' | 'own' | 'ict' | 'bps' | 'ppg';

const POSITIONS = ["All", "GKP", "DEF", "MID", "FWD"];

export default function History() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<SortField>('pts');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [posFilter, setPosFilter] = useState("All");

  const { data, isLoading, error } = useQuery<any>({
    queryKey: ["/api/fpl/players"],
  });

  const players = data?.players || [];
  const currentGW = data?.currentGW || 0;

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(prev => prev === 'desc' ? 'asc' : 'desc');
    } else {
      setSortField(field);
      setSortDir('desc');
    }
  };

  const filteredPlayers = useMemo(() => {
    let result = players;
    if (posFilter !== "All") {
      result = result.filter((p: any) => p.position === posFilter);
    }
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter((p: any) =>
        p.name.toLowerCase().includes(term) ||
        p.full_name.toLowerCase().includes(term) ||
        p.team.toLowerCase().includes(term) ||
        p.team_short.toLowerCase().includes(term)
      );
    }
    return result;
  }, [players, posFilter, searchTerm]);

  const sortedPlayers = useMemo(() => {
    const fieldMap: Record<SortField, string> = {
      pts: 'total_points', price: 'price', goals: 'goals', assists: 'assists',
      minutes: 'minutes', xG: 'xG', xA: 'xA', form: 'form',
      own: 'ownership_pct', ict: 'ict', bps: 'bps', ppg: 'ppg',
    };
    const key = fieldMap[sortField];
    return [...filteredPlayers].sort((a: any, b: any) =>
      sortDir === 'desc' ? b[key] - a[key] : a[key] - b[key]
    );
  }, [filteredPlayers, sortField, sortDir]);

  const SortHeader = ({ field, label, className }: { field: SortField; label: string; className?: string }) => (
    <div
      className={cn("cursor-pointer hover:text-foreground flex items-center gap-0.5 select-none", className)}
      onClick={() => handleSort(field)}
      data-testid={`button-sort-${field}`}
    >
      {label}
      {sortField === field && (
        <ArrowUpDown className="w-2.5 h-2.5 text-foreground" />
      )}
    </div>
  );

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden">
        
        <div className="h-14 border-b border-white/[0.04] flex items-center justify-between px-6 bg-white/[0.03] backdrop-blur-md shrink-0">
           <div className="flex items-center gap-3">
              <div className="p-1.5 bg-white/[0.06] rounded-xl">
                 <Database className="w-4 h-4 text-foreground" />
              </div>
              <div>
                 <h1 className="text-sm font-semibold text-foreground">Player Data</h1>
                 <p className="text-[10px] text-muted-foreground">Live FPL Data — GW{currentGW} — {players.length} Players</p>
              </div>
           </div>
           
           <div className="flex items-center gap-2">
              <div className="flex items-center bg-white/[0.04] rounded-lg p-0.5">
                 {POSITIONS.map(pos => (
                    <button
                       key={pos}
                       data-testid={`button-filter-${pos.toLowerCase()}`}
                       onClick={() => setPosFilter(pos)}
                       className={cn(
                          "px-2 py-1 text-[10px] rounded-lg transition-colors",
                          posFilter === pos ? "bg-white/[0.12] text-foreground font-bold" : "text-muted-foreground hover:text-foreground"
                       )}
                    >{pos}</button>
                 ))}
              </div>

              <div className="h-8 w-px bg-white/[0.06] mx-1" />

              <div className="relative">
                 <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-muted-foreground" />
                 <input 
                    data-testid="input-search-players"
                    className="bg-white/[0.04] border border-white/[0.04] rounded-lg py-1.5 pl-8 pr-3 text-xs w-48 focus:w-64 transition-all outline-none placeholder:text-muted-foreground" 
                    placeholder="Search players..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                 />
              </div>
              <Button variant="outline" className="h-8 w-8 p-0 border-white/[0.04] hover:bg-white/[0.06] rounded-lg" data-testid="button-export-csv" onClick={() => {
                    if (sortedPlayers.length === 0) return;
                    const headers = ["Rank","Name","Team","Pos","Price","Pts","Goals","Assists","CS","Mins","xG","xA","Form","Own%","ICT","BPS","PPG"];
                    const rows = sortedPlayers.map((p: any, i: number) => [i+1, p.name, p.team_short, p.position, p.price, p.total_points, p.goals, p.assists, p.clean_sheets, p.minutes, p.xG.toFixed(2), p.xA.toFixed(2), p.form.toFixed(1), p.ownership_pct.toFixed(1), p.ict.toFixed(1), p.bps, p.ppg.toFixed(1)].join(","));
                    const csv = [headers.join(","), ...rows].join("\n");
                    const blob = new Blob([csv], { type: "text/csv" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `fpl-player-data-gw${currentGW}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                    toast({ title: "Export Complete", description: `Downloaded ${sortedPlayers.length} player records as CSV.` });
                 }}>
                 <Download className="w-3.5 h-3.5 text-muted-foreground" />
              </Button>
           </div>
        </div>

        <div className="flex-1 overflow-hidden flex flex-col">
           <div className="h-10 bg-white/[0.03] backdrop-blur-md border-b border-white/[0.04] flex items-center px-4 text-[10px] font-bold text-white/40 sticky top-0">
              <div className="w-12 text-center">Rank</div>
              <div className="w-56">Player / Team</div>
              <div className="w-16 text-center">Pos</div>
              <SortHeader field="price" label="Price" className="w-20 text-right justify-end" />
              <SortHeader field="pts" label="Total Pts" className="w-20 text-right justify-end" />
              <SortHeader field="goals" label="Goals" className="w-14 text-right justify-end" />
              <SortHeader field="assists" label="Ast" className="w-14 text-right justify-end" />
              <div className="w-12 text-right">CS</div>
              <SortHeader field="minutes" label="Mins" className="w-16 text-right justify-end" />
              <SortHeader field="xG" label="xG" className="w-14 text-right justify-end" />
              <SortHeader field="xA" label="xA" className="w-14 text-right justify-end" />
              <SortHeader field="form" label="Form" className="w-14 text-right justify-end" />
              <SortHeader field="own" label="Own%" className="w-16 text-right justify-end" />
              <SortHeader field="ict" label="ICT" className="w-14 text-right justify-end" />
              <SortHeader field="bps" label="BPS" className="w-14 text-right justify-end" />
              <SortHeader field="ppg" label="PPG" className="w-14 text-right justify-end" />
              <div className="flex-1"></div>
           </div>

           <div className="flex-1 overflow-y-auto custom-scrollbar bg-background">
              {isLoading && (
                 <div className="flex items-center justify-center h-32 gap-2 text-muted-foreground">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-sm">Loading FPL player data...</span>
                 </div>
              )}
              {error && (
                 <div className="flex items-center justify-center h-32 text-rose-500 text-sm">
                    Failed to load player data. Please try again.
                 </div>
              )}
              {!isLoading && sortedPlayers.map((player: any, index: number) => (
                 <div 
                    key={player.id}
                    data-testid={`row-player-${player.id}`}
                    className="h-11 border-b border-white/[0.02] flex items-center px-4 text-xs text-foreground hover:bg-white/[0.04] transition-colors group cursor-pointer"
                 >
                    <div className="w-12 text-center font-mono tabular-nums text-muted-foreground">{index + 1}</div>
                    <div className="w-56">
                       <div className="font-semibold truncate">{player.name}</div>
                       <div className="text-[10px] text-muted-foreground">{player.team_short}</div>
                    </div>
                    <div className="w-16 text-center">
                       <Badge variant="outline" className={cn(
                          "text-[9px] h-5 border-white/[0.04]",
                          player.position === "FWD" ? "text-blue-400 bg-blue-400/5" :
                          player.position === "MID" ? "text-emerald-400 bg-emerald-400/5" :
                          player.position === "DEF" ? "text-orange-400 bg-orange-400/5" :
                          "text-yellow-400 bg-yellow-400/5"
                       )}>
                          {player.position}
                       </Badge>
                    </div>
                    <div className="w-20 text-right font-mono tabular-nums text-muted-foreground">£{player.price.toFixed(1)}m</div>
                    <div className="w-20 text-right font-mono tabular-nums font-bold text-primary">{player.total_points}</div>
                    <div className="w-14 text-right font-mono tabular-nums text-muted-foreground group-hover:text-foreground">{player.goals}</div>
                    <div className="w-14 text-right font-mono tabular-nums text-muted-foreground group-hover:text-foreground">{player.assists}</div>
                    <div className="w-12 text-right font-mono tabular-nums text-muted-foreground group-hover:text-foreground">{player.clean_sheets}</div>
                    <div className="w-16 text-right font-mono tabular-nums text-muted-foreground group-hover:text-foreground">{player.minutes.toLocaleString()}</div>
                    <div className="w-14 text-right font-mono tabular-nums text-muted-foreground group-hover:text-foreground">{player.xG.toFixed(2)}</div>
                    <div className="w-14 text-right font-mono tabular-nums text-muted-foreground group-hover:text-foreground">{player.xA.toFixed(2)}</div>
                    <div className={cn("w-14 text-right font-mono tabular-nums", player.form >= 6 ? "text-emerald-500" : player.form >= 4 ? "text-foreground" : "text-muted-foreground")}>{player.form.toFixed(1)}</div>
                    <div className="w-16 text-right font-mono tabular-nums text-muted-foreground group-hover:text-foreground">{player.ownership_pct.toFixed(1)}%</div>
                    <div className="w-14 text-right font-mono tabular-nums text-muted-foreground group-hover:text-foreground">{player.ict.toFixed(1)}</div>
                    <div className="w-14 text-right font-mono tabular-nums text-muted-foreground group-hover:text-foreground">{player.bps}</div>
                    <div className="w-14 text-right font-mono tabular-nums text-muted-foreground group-hover:text-foreground">{player.ppg.toFixed(1)}</div>
                    <div className="flex-1 text-right pr-4 opacity-0 group-hover:opacity-100 transition-opacity">
                       <Button variant="ghost" size="sm" className="h-6 w-6 p-0" data-testid={`button-player-detail-${player.id}`} onClick={() => { toast({ title: player.full_name, description: `${player.team} • ${player.position} • £${player.price.toFixed(1)}m | ${player.total_points} pts, ${player.goals}G ${player.assists}A | Form: ${player.form.toFixed(1)} | xG: ${player.xG.toFixed(2)}, xA: ${player.xA.toFixed(2)} | Own: ${player.ownership_pct.toFixed(1)}%` }); }}>
                          <MoreHorizontal className="w-3.5 h-3.5 text-muted-foreground" />
                       </Button>
                    </div>
                 </div>
              ))}
           </div>

           <div className="h-8 border-t border-white/[0.04] bg-white/[0.03] backdrop-blur-md flex items-center px-4 justify-between shrink-0">
              <span className="text-[10px] text-muted-foreground">
                 {sortedPlayers.length} of {players.length} Players — GW{currentGW} — Sorted by {sortField.toUpperCase()} {sortDir === 'desc' ? '↓' : '↑'}
              </span>
              <div className="flex gap-4 text-[10px] text-muted-foreground">
                 <span>Avg Pts: <span className="font-mono tabular-nums">{sortedPlayers.length > 0 ? Math.round(sortedPlayers.reduce((sum: number, p: any) => sum + p.total_points, 0) / sortedPlayers.length) : 0}</span></span>
                 <span>Avg Cost: <span className="font-mono tabular-nums">£{sortedPlayers.length > 0 ? (sortedPlayers.reduce((sum: number, p: any) => sum + p.price, 0) / sortedPlayers.length).toFixed(1) : "0.0"}m</span></span>
              </div>
           </div>
        </div>
      </div>
    </TerminalLayout>
  );
}
