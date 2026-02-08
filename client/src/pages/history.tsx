import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { TerminalLayout } from "@/components/layout/TerminalLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Database, 
  Search, 
  Filter, 
  Download, 
  ChevronDown, 
  ArrowUpDown,
  MoreHorizontal
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const SEASONS = [
  "2024/25 (Current)",
  "2023/24",
  "2022/23",
  "2021/22",
  "2020/21",
  "2019/20",
  "2018/19"
];

export default function History() {
  const { toast } = useToast();
  const [selectedSeason, setSelectedSeason] = useState(SEASONS[1]);
  const [searchTerm, setSearchTerm] = useState("");

  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  const { data: players = [], isLoading } = useQuery<any[]>({ queryKey: ["/api/players"] });

  const transformedPlayers = players.map((player: any) => ({
    id: player.id,
    name: player.name,
    team: player.team,
    pos: player.position,
    price: "£" + player.price.toFixed(1) + "m",
    pts: player.total_points,
    gls: player.goals,
    ast: player.assists,
    cs: player.clean_sheets,
    mins: player.minutes_played,
    xG90: player.xG.toFixed(2),
    xA90: player.xA.toFixed(2),
    form: player.form.toFixed(1),
    own: player.ownership_pct.toFixed(0) + "%",
    ict: (player.xG * 30 + player.xA * 20 + player.form * 5).toFixed(1),
    bps: Math.round(player.total_points * 1.5),
  }));

  const filteredPlayers = transformedPlayers.filter((player: any) =>
    player.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    player.team.toLowerCase().includes(searchTerm.toLowerCase()) ||
    player.pos.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedPlayers = [...filteredPlayers].sort((a: any, b: any) => {
    return sortDir === 'desc' ? b.pts - a.pts : a.pts - b.pts;
  });

  return (
    <TerminalLayout>
      <div className="flex flex-col h-full bg-background text-foreground font-sans overflow-hidden">
        
        {/* Header */}
        <div className="h-14 border-b border-border flex items-center justify-between px-6 bg-background shrink-0">
           <div className="flex items-center gap-3">
              <div className="p-1.5 bg-secondary rounded-sm border border-border">
                 <Database className="w-4 h-4 text-foreground" />
              </div>
              <div>
                 <h1 className="text-sm font-semibold text-foreground">Player Data</h1>
                 <p className="text-[10px] text-muted-foreground font-mono">Complete FPL Season Data & Records</p>
              </div>
           </div>
           
           <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 bg-secondary/30 border border-border rounded-sm px-2 py-1.5 min-w-[180px]">
                 <span className="text-[10px] text-muted-foreground font-mono">Season:</span>
                 <div className="relative flex-1">
                    <select 
                       className="bg-transparent text-xs font-semibold outline-none text-foreground w-full appearance-none cursor-pointer"
                       value={selectedSeason}
                       onChange={(e) => setSelectedSeason(e.target.value)}
                    >
                       {SEASONS.map(season => (
                          <option key={season} value={season}>{season}</option>
                       ))}
                    </select>
                    <ChevronDown className="w-3 h-3 text-muted-foreground absolute right-0 top-1/2 -translate-y-1/2 pointer-events-none" />
                 </div>
              </div>
              
              <div className="h-8 w-px bg-border mx-2" />

              <div className="relative">
                 <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-muted-foreground" />
                 <input 
                    className="bg-secondary/30 border border-border rounded-sm py-1.5 pl-8 pr-3 text-xs w-48 focus:w-64 transition-all outline-none placeholder:text-muted-foreground" 
                    placeholder="Search player history..." 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                 />
              </div>
              <Button variant="outline" className="h-8 w-8 p-0 border-border hover:bg-secondary" onClick={() => { toast({ title: "Position Filters", description: "Filter players by position (GK, DEF, MID, FWD), price range, and ownership thresholds." }); }}>
                 <Filter className="w-3.5 h-3.5 text-muted-foreground" />
              </Button>
              <Button variant="outline" className="h-8 w-8 p-0 border-border hover:bg-secondary" onClick={() => {
                    if (sortedPlayers.length === 0) {
                       toast({ title: "No Data", description: "No player data available to export." });
                       return;
                    }
                    const headers = ["Rank","Name","Team","Pos","Price","Pts","Goals","Assists","CS","Mins","xG90","xA90","Form","Own%","ICT","BPS"];
                    const rows = sortedPlayers.map((p: any, i: number) => [i+1, p.name, p.team, p.pos, p.price, p.pts, p.gls, p.ast, p.cs, p.mins, p.xG90, p.xA90, p.form, p.own, p.ict, p.bps].join(","));
                    const csv = [headers.join(","), ...rows].join("\n");
                    const blob = new Blob([csv], { type: "text/csv" });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `player-data-${selectedSeason.replace(/[^a-zA-Z0-9]/g, "-")}.csv`;
                    a.click();
                    URL.revokeObjectURL(url);
                    toast({ title: "Export Complete", description: `Downloaded ${sortedPlayers.length} player records as CSV.` });
                 }}>
                 <Download className="w-3.5 h-3.5 text-muted-foreground" />
              </Button>
           </div>
        </div>

        {/* Data Table */}
        <div className="flex-1 overflow-hidden flex flex-col">
           {/* Table Header */}
           <div className="h-10 bg-card/50 border-b border-border flex items-center px-4 text-[10px] font-bold text-muted-foreground uppercase tracking-wider sticky top-0">
              <div className="w-12 text-center">Rank</div>
              <div className="w-64">Player / Team</div>
              <div className="w-20 text-center">Pos</div>
              <div className="w-20 text-right">Price</div>
              <div className="w-24 text-right cursor-pointer hover:text-foreground flex items-center justify-end gap-1" data-testid="button-sort-pts" onClick={() => { setSortDir(prev => prev === 'desc' ? 'asc' : 'desc'); }}>
                 Total Pts <ArrowUpDown className="w-3 h-3" />
              </div>
              <div className="w-16 text-right">Goals</div>
              <div className="w-16 text-right">Assists</div>
              <div className="w-12 text-right">CS</div>
              <div className="w-16 text-right">Mins</div>
              <div className="w-16 text-right text-muted-foreground">xG90</div>
              <div className="w-16 text-right text-muted-foreground">xA90</div>
              <div className="w-16 text-right">Form</div>
              <div className="w-16 text-right">Own%</div>
              <div className="w-16 text-right text-muted-foreground">ICT</div>
              <div className="w-16 text-right">BPS</div>
              <div className="flex-1"></div>
           </div>

           {/* Table Body */}
           <div className="flex-1 overflow-y-auto custom-scrollbar bg-background">
              {isLoading ? (
                 <div className="flex items-center justify-center h-32 text-sm text-muted-foreground font-mono">
                    Loading player data...
                 </div>
              ) : (
                 sortedPlayers.map((player: any, index: number) => (
                    <div 
                       key={player.id} 
                       className="h-12 border-b border-border flex items-center px-4 text-xs text-foreground hover:bg-secondary/20 transition-colors group cursor-pointer"
                    >
                       <div className="w-12 text-center font-mono text-muted-foreground">{index + 1}</div>
                       <div className="w-64">
                          <div className="font-semibold">{player.name}</div>
                          <div className="text-[10px] text-muted-foreground">{player.team}</div>
                       </div>
                       <div className="w-20 text-center">
                          <Badge variant="outline" className={cn(
                             "text-[9px] h-5 font-mono border-border",
                             player.pos === "FWD" ? "text-blue-400 bg-blue-400/5" :
                             player.pos === "MID" ? "text-emerald-400 bg-emerald-400/5" :
                             player.pos === "DEF" ? "text-orange-400 bg-orange-400/5" :
                             "text-yellow-400 bg-yellow-400/5"
                          )}>
                             {player.pos}
                          </Badge>
                       </div>
                       <div className="w-20 text-right font-mono text-muted-foreground">{player.price}</div>
                       <div className="w-24 text-right font-mono font-bold text-primary">{player.pts}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.gls}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.ast}</div>
                       <div className="w-12 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.cs}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.mins}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.xG90}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.xA90}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.form}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.own}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.ict}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.bps}</div>
                       <div className="flex-1 text-right pr-4 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => { toast({ title: player.name, description: `${player.team} • ${player.pos} • ${player.price} | ${player.pts} pts, ${player.gls} goals, ${player.ast} assists | Form: ${player.form} | xG90: ${player.xG90}, xA90: ${player.xA90}` }); }}>
                             <MoreHorizontal className="w-3.5 h-3.5 text-muted-foreground" />
                          </Button>
                       </div>
                    </div>
                 ))
              )}
           </div>

           {/* Footer Summary */}
           <div className="h-8 border-t border-border bg-card flex items-center px-4 justify-between shrink-0">
              <span className="text-[10px] text-muted-foreground font-mono">Showing {sortedPlayers.length} Records for {selectedSeason}</span>
              <div className="flex gap-4 text-[10px] text-muted-foreground font-mono">
                 <span>Avg Pts: {sortedPlayers.length > 0 ? Math.round(sortedPlayers.reduce((sum: number, p: any) => sum + p.pts, 0) / sortedPlayers.length) : 0}</span>
                 <span>Avg Cost: £{sortedPlayers.length > 0 ? (sortedPlayers.reduce((sum: number, p: any) => sum + parseFloat(p.price.replace("£", "").replace("m", "")), 0) / sortedPlayers.length).toFixed(1) : "0.0"}m</span>
              </div>
           </div>
        </div>
      </div>
    </TerminalLayout>
  );
}
