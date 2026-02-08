import React, { useState } from "react";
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

// --- MOCK DATA ---

const SEASONS = [
  "2024/25 (Current)",
  "2023/24",
  "2022/23",
  "2021/22",
  "2020/21",
  "2019/20",
  "2018/19"
];

const HISTORICAL_STATS = [
  { id: 1, name: "Erling Haaland", team: "MCI", pos: "FWD", pts: 272, mins: 2758, starts: 35, goals: 36, assists: 8, xG: "28.4", xA: "3.1", xGI: "31.5", xGC: "30.1", cs: 0, saves: 0, yc: 5, rc: 0, ict: "381.2", vapm: "0.85", price_start: "11.5", price_end: "12.4" },
  { id: 2, name: "Harry Kane", team: "TOT", pos: "FWD", pts: 263, mins: 3405, starts: 38, goals: 30, assists: 9, xG: "21.6", xA: "5.2", xGI: "26.8", xGC: "45.2", cs: 0, saves: 0, yc: 6, rc: 0, ict: "345.8", vapm: "0.81", price_start: "11.5", price_end: "11.2" },
  { id: 3, name: "Mohamed Salah", team: "LIV", pos: "MID", pts: 239, mins: 3012, starts: 37, goals: 19, assists: 12, xG: "18.2", xA: "7.8", xGI: "26.0", xGC: "38.5", cs: 13, saves: 0, yc: 2, rc: 0, ict: "312.4", vapm: "0.72", price_start: "13.0", price_end: "13.1" },
  { id: 4, name: "Martin Ødegaard", team: "ARS", pos: "MID", pts: 212, mins: 2980, starts: 37, goals: 15, assists: 8, xG: "10.1", xA: "8.4", xGI: "18.5", xGC: "34.1", cs: 14, saves: 0, yc: 4, rc: 0, ict: "256.1", vapm: "1.12", price_start: "6.5", price_end: "6.9" },
  { id: 5, name: "Marcus Rashford", team: "MUN", pos: "MID", pts: 205, mins: 2815, starts: 35, goals: 17, assists: 7, xG: "15.4", xA: "3.2", xGI: "18.6", xGC: "36.8", cs: 11, saves: 0, yc: 3, rc: 0, ict: "245.3", vapm: "0.98", price_start: "6.5", price_end: "7.2" },
  { id: 6, name: "Kieran Trippier", team: "NEW", pos: "DEF", pts: 198, mins: 3120, starts: 38, goals: 1, assists: 9, xG: "1.2", xA: "12.4", xGI: "13.6", xGC: "31.2", cs: 16, saves: 0, yc: 8, rc: 0, ict: "288.7", vapm: "1.25", price_start: "5.0", price_end: "6.1" },
  { id: 7, name: "Bukayo Saka", team: "ARS", pos: "MID", pts: 202, mins: 3005, starts: 38, goals: 14, assists: 12, xG: "11.8", xA: "6.9", xGI: "18.7", xGC: "34.8", cs: 14, saves: 0, yc: 6, rc: 0, ict: "299.8", vapm: "0.89", price_start: "8.0", price_end: "8.2" },
  { id: 8, name: "Ivan Toney", team: "BRE", pos: "FWD", pts: 182, mins: 2750, starts: 33, goals: 20, assists: 4, xG: "18.9", xA: "2.1", xGI: "21.0", xGC: "42.1", cs: 0, saves: 0, yc: 9, rc: 0, ict: "220.5", vapm: "0.94", price_start: "7.0", price_end: "7.1" },
  { id: 9, name: "Kevin De Bruyne", team: "MCI", pos: "MID", pts: 183, mins: 2350, starts: 28, goals: 7, assists: 18, xG: "5.4", xA: "13.8", xGI: "19.2", xGC: "28.4", cs: 10, saves: 0, yc: 1, rc: 0, ict: "295.1", vapm: "0.65", price_start: "12.0", price_end: "12.2" },
  { id: 10, name: "Gabriel Martinelli", team: "ARS", pos: "MID", pts: 198, mins: 2680, starts: 34, goals: 15, assists: 6, xG: "9.3", xA: "9.1", xGI: "18.4", xGC: "33.5", cs: 14, saves: 0, yc: 3, rc: 0, ict: "240.2", vapm: "1.15", price_start: "6.0", price_end: "6.8" },
  { id: 11, name: "Nick Pope", team: "NEW", pos: "GKP", pts: 157, mins: 3330, starts: 37, goals: 0, assists: 0, xG: "0.0", xA: "0.1", xGI: "0.1", xGC: "31.5", cs: 14, saves: 142, yc: 2, rc: 1, ict: "85.4", vapm: "1.05", price_start: "5.0", price_end: "5.4" },
  { id: 12, name: "Ben White", team: "ARS", pos: "DEF", pts: 156, mins: 3050, starts: 36, goals: 2, assists: 5, xG: "1.4", xA: "3.2", xGI: "4.6", xGC: "35.2", cs: 14, saves: 0, yc: 5, rc: 0, ict: "152.3", vapm: "1.02", price_start: "4.5", price_end: "5.0" },
];

export default function History() {
  const [selectedSeason, setSelectedSeason] = useState(SEASONS[1]); // Default to last completed season
  const [searchTerm, setSearchTerm] = useState("");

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
              <Button variant="outline" className="h-8 w-8 p-0 border-border hover:bg-secondary">
                 <Filter className="w-3.5 h-3.5 text-muted-foreground" />
              </Button>
              <Button variant="outline" className="h-8 w-8 p-0 border-border hover:bg-secondary">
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
              <div className="w-24 text-right cursor-pointer hover:text-foreground flex items-center justify-end gap-1">
                 Total Pts <ArrowUpDown className="w-3 h-3" />
              </div>
              <div className="w-16 text-right">Starts</div>
              <div className="w-16 text-right">Mins</div>
              <div className="w-16 text-right">Goals</div>
              <div className="w-16 text-right">Assists</div>
              <div className="w-16 text-right text-muted-foreground">xG</div>
              <div className="w-16 text-right text-muted-foreground">xA</div>
              <div className="w-16 text-right text-muted-foreground">xGI</div>
              <div className="w-16 text-right text-muted-foreground">xGC</div>
              <div className="w-12 text-right">CS</div>
              <div className="w-12 text-right">Saves</div>
              <div className="w-12 text-right">YC</div>
              <div className="w-12 text-right">RC</div>
              <div className="w-16 text-right text-muted-foreground">ICT</div>
              <div className="w-16 text-right text-muted-foreground">VAPM</div>
              <div className="w-16 text-right">Bonus</div>
              <div className="w-16 text-right">Start £</div>
              <div className="w-16 text-right">End £</div>
              <div className="flex-1"></div>
           </div>

           {/* Table Body */}
           <div className="flex-1 overflow-y-auto custom-scrollbar bg-background">
              {HISTORICAL_STATS.map((player, index) => (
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
                    <div className="w-24 text-right font-mono font-bold text-primary">{player.pts}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.starts}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.mins}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.goals}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.assists}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.xG}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.xA}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.xGI}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.xGC}</div>
                    <div className="w-12 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.cs}</div>
                    <div className="w-12 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.saves}</div>
                    <div className="w-12 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.yc}</div>
                    <div className="w-12 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.rc}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.ict}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.vapm}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.bonus}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground">£{player.price_start}</div>
                    <div className="w-16 text-right font-mono text-muted-foreground">£{player.price_end}</div>
                    <div className="flex-1 text-right pr-4 opacity-0 group-hover:opacity-100 transition-opacity">
                       <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                          <MoreHorizontal className="w-3.5 h-3.5 text-muted-foreground" />
                       </Button>
                    </div>
                 </div>
              ))}
              
              {/* Duplicate rows to fill screen for demo */}
              {Array.from({ length: 15 }).map((_, i) => {
                 const player = HISTORICAL_STATS[i % HISTORICAL_STATS.length];
                 return (
                    <div 
                       key={`dup-${i}`} 
                       className="h-12 border-b border-border flex items-center px-4 text-xs text-foreground hover:bg-secondary/20 transition-colors group cursor-pointer"
                    >
                       <div className="w-12 text-center font-mono text-muted-foreground">{i + 13}</div>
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
                       <div className="w-24 text-right font-mono font-bold text-primary">{Math.max(50, player.pts - (i * 5))}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{Math.floor(player.starts * 0.9)}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{Math.floor(player.mins * 0.9)}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{Math.max(0, player.goals - Math.floor(i/2))}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{Math.max(0, player.assists - Math.floor(i/3))}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.xG}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.xA}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.xGI}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.xGC}</div>
                       <div className="w-12 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.cs}</div>
                       <div className="w-12 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.saves}</div>
                       <div className="w-12 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.yc}</div>
                       <div className="w-12 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.rc}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.ict}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{player.vapm}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground group-hover:text-foreground">{Math.max(0, player.bonus - i)}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground">£{player.price_start}</div>
                       <div className="w-16 text-right font-mono text-muted-foreground">£{player.price_end}</div>
                       <div className="flex-1 text-right pr-4 opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                             <MoreHorizontal className="w-3.5 h-3.5 text-muted-foreground" />
                          </Button>
                       </div>
                    </div>
                 );
              })}
           </div>

           {/* Footer Summary */}
           <div className="h-8 border-t border-border bg-card flex items-center px-4 justify-between shrink-0">
              <span className="text-[10px] text-muted-foreground font-mono">Showing {HISTORICAL_STATS.length * 2 + 5} Records for {selectedSeason}</span>
              <div className="flex gap-4 text-[10px] text-muted-foreground font-mono">
                 <span>Avg Pts: 142</span>
                 <span>Avg Cost: £6.2m</span>
              </div>
           </div>
        </div>
      </div>
    </TerminalLayout>
  );
}
