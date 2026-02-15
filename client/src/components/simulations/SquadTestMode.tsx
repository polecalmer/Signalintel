import React, { useState, useMemo, useCallback, useEffect, useRef } from "react";
import {
  Bot,
  ChevronUp,
  Crown,
  Loader2,
  Radar,
  RefreshCw,
  Shield,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface PlayerProjection {
  id: number;
  name: string;
  team: string;
  team_short: string;
  position: string;
  price: number;
  form: number;
  ownership_pct: number;
  xG: number;
  xA: number;
  xGI: number;
  ppg: number;
  minutes: number;
  starts: number;
  total_points: number;
  projected_pts: number;
  projected_3gw: number;
  floor: number;
  ceiling: number;
  prob_return: number;
  fixture_difficulty: number;
  opponent: string;
  fixtures_3gw: string[];
  availability: number;
  defcon: number;
}

interface SquadPlayer {
  id: number;
  name: string;
  team_short: string;
  position: string;
  price: number;
  form: number;
  projected_pts: number;
  projected_3gw: number;
  ownership_pct: number;
  prob_return: number;
  xGI: number;
  fixtures_3gw: string[];
  slot: number;
  is_starter: boolean;
  is_captain: boolean;
  is_vice_captain: boolean;
}

type Formation = "4-4-2" | "4-3-3" | "3-5-2" | "3-4-3" | "5-3-2" | "5-4-1" | "4-5-1";

const FORMATIONS: Record<Formation, { DEF: number; MID: number; FWD: number }> = {
  "4-4-2": { DEF: 4, MID: 4, FWD: 2 },
  "4-3-3": { DEF: 4, MID: 3, FWD: 3 },
  "3-5-2": { DEF: 3, MID: 5, FWD: 2 },
  "3-4-3": { DEF: 3, MID: 4, FWD: 3 },
  "5-3-2": { DEF: 5, MID: 3, FWD: 2 },
  "5-4-1": { DEF: 5, MID: 4, FWD: 1 },
  "4-5-1": { DEF: 4, MID: 5, FWD: 1 },
};

function detectFormation(starters: { position: string }[]): Formation {
  const def = starters.filter(p => p.position === "DEF").length;
  const mid = starters.filter(p => p.position === "MID").length;
  const fwd = starters.filter(p => p.position === "FWD").length;
  for (const [f, req] of Object.entries(FORMATIONS)) {
    if (req.DEF === def && req.MID === mid && req.FWD === fwd) return f as Formation;
  }
  return "4-4-2";
}

const VALID_POSITIONS = new Set(["GKP", "DEF", "MID", "FWD"]);
function normalizePosition(pos: string): string {
  if (VALID_POSITIONS.has(pos)) return pos;
  const map: Record<string, string> = { GK: "GKP", Goalkeeper: "GKP", Defender: "DEF", Midfielder: "MID", Forward: "FWD" };
  return map[pos] || "MID";
}

function buildSquadFromLivePicks(
  picks: Array<{ element: number; position: number; is_captain: boolean; is_vice_captain: boolean; element_type: string; name: string; team_short: string; price: number; form: number; total_points: number; ownership_pct: number }>,
  players: PlayerProjection[]
): { squad: SquadPlayer[]; formation: Formation } | null {
  if (!picks || picks.length < 15) return null;

  const playerMap = new Map(players.map(p => [p.id, p]));
  const squad: SquadPlayer[] = [];
  let captainCount = 0;
  let vcCount = 0;

  for (const pick of picks) {
    const proj = playerMap.get(pick.element);
    const is_starter = pick.position <= 11;
    const rawPos = proj?.position || pick.element_type;
    const position = normalizePosition(rawPos);

    const isCaptain = pick.is_captain && captainCount === 0;
    const isVC = pick.is_vice_captain && vcCount === 0 && !isCaptain;
    if (isCaptain) captainCount++;
    if (isVC) vcCount++;

    squad.push({
      id: pick.element,
      name: proj?.name || pick.name,
      team_short: proj?.team_short || pick.team_short,
      position,
      price: proj?.price || pick.price,
      form: proj?.form || pick.form,
      projected_pts: proj?.projected_pts || 0,
      projected_3gw: proj?.projected_3gw || 0,
      ownership_pct: proj?.ownership_pct || pick.ownership_pct,
      prob_return: proj?.prob_return || 0,
      xGI: proj?.xGI || 0,
      fixtures_3gw: proj?.fixtures_3gw || [],
      slot: pick.position,
      is_starter,
      is_captain: isCaptain,
      is_vice_captain: isVC,
    });
  }

  const starters = squad.filter(p => p.is_starter);
  const formation = detectFormation(starters);
  return { squad, formation };
}

function buildSquadFromProjections(players: PlayerProjection[], formation: Formation): SquadPlayer[] {
  const fReq = FORMATIONS[formation];
  const byPos: Record<string, PlayerProjection[]> = { GKP: [], DEF: [], MID: [], FWD: [] };
  for (const p of players) {
    if (byPos[p.position]) byPos[p.position].push(p);
  }
  for (const pos of Object.keys(byPos)) {
    byPos[pos].sort((a, b) => b.projected_pts - a.projected_pts);
  }

  const squad: SquadPlayer[] = [];
  let slot = 1;

  const gkStarters = byPos.GKP.slice(0, 1);
  for (const p of gkStarters) {
    squad.push({ ...p, slot: slot++, is_starter: true, is_captain: false, is_vice_captain: false });
  }

  const defStarters = byPos.DEF.slice(0, fReq.DEF);
  for (const p of defStarters) {
    squad.push({ ...p, slot: slot++, is_starter: true, is_captain: false, is_vice_captain: false });
  }

  const midStarters = byPos.MID.slice(0, fReq.MID);
  for (const p of midStarters) {
    squad.push({ ...p, slot: slot++, is_starter: true, is_captain: false, is_vice_captain: false });
  }

  const fwdStarters = byPos.FWD.slice(0, fReq.FWD);
  for (const p of fwdStarters) {
    squad.push({ ...p, slot: slot++, is_starter: true, is_captain: false, is_vice_captain: false });
  }

  if (squad.length > 0) {
    const bestStarter = [...squad].sort((a, b) => b.projected_pts - a.projected_pts);
    if (bestStarter.length > 0) bestStarter[0].is_captain = true;
    if (bestStarter.length > 1) bestStarter[1].is_vice_captain = true;
  }

  const starterIds = new Set(squad.map(s => s.id));

  const benchGk = byPos.GKP.filter(p => !starterIds.has(p.id)).slice(0, 1);
  for (const p of benchGk) {
    squad.push({ ...p, slot: slot++, is_starter: false, is_captain: false, is_vice_captain: false });
  }

  const benchOutfield = [...byPos.DEF, ...byPos.MID, ...byPos.FWD]
    .filter(p => !starterIds.has(p.id))
    .sort((a, b) => b.projected_pts - a.projected_pts)
    .slice(0, 3);
  for (const p of benchOutfield) {
    squad.push({ ...p, slot: slot++, is_starter: false, is_captain: false, is_vice_captain: false });
  }

  return squad;
}

function isValidFormation(starters: SquadPlayer[]): boolean {
  const counts: Record<string, number> = { GKP: 0, DEF: 0, MID: 0, FWD: 0 };
  for (const p of starters) counts[p.position] = (counts[p.position] || 0) + 1;
  return counts.GKP === 1 && counts.DEF >= 3 && counts.MID >= 2 && counts.FWD >= 1 && starters.length === 11;
}

function PitchPlayerCard({ 
  player, 
  isSelected, 
  onSelect, 
  onCaptain, 
  onViceCaptain,
  compact 
}: { 
  player: SquadPlayer; 
  isSelected: boolean;
  onSelect: () => void; 
  onCaptain: () => void;
  onViceCaptain: () => void;
  compact?: boolean;
}) {
  const ptColor = player.projected_pts >= 6 ? "text-emerald-400" : player.projected_pts >= 4 ? "text-foreground" : "text-muted-foreground/60";

  return (
    <div
      data-testid={`squad-player-${player.id}`}
      onClick={onSelect}
      className={cn(
        "relative cursor-pointer transition-all duration-150 group",
        compact ? "w-[80px]" : "w-[100px]",
        isSelected 
          ? "ring-1 ring-amber-400/60 bg-amber-500/10" 
          : "hover:bg-secondary/30"
      )}
    >
      <div className={cn(
        "border border-border bg-background/90 backdrop-blur-sm",
        compact ? "px-2 py-1.5" : "px-2.5 py-2"
      )}>
        <div className="flex items-center gap-0.5 mb-0.5">
          {player.is_captain && (
            <span className={cn("font-mono font-bold text-amber-400 bg-amber-400/10 border border-amber-400/30 px-0.5 leading-tight", compact ? "text-[7px]" : "text-[8px]")} data-testid={`captain-badge-${player.id}`}>C</span>
          )}
          {player.is_vice_captain && (
            <span className={cn("font-mono font-bold text-blue-400 bg-blue-400/10 border border-blue-400/30 px-0.5 leading-tight", compact ? "text-[7px]" : "text-[8px]")} data-testid={`vc-badge-${player.id}`}>V</span>
          )}
          <span className={cn("font-mono font-bold truncate", compact ? "text-[9px]" : "text-[10px]")}>
            {player.name}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className={cn("font-mono text-muted-foreground/50", compact ? "text-[7px]" : "text-[8px]")}>{player.team_short}</span>
          <span className={cn("font-mono font-bold tabular-nums", compact ? "text-[10px]" : "text-[11px]", ptColor)}>
            {player.projected_pts.toFixed(1)}
          </span>
        </div>
        <div className="flex items-center justify-between mt-0.5">
          <span className={cn("font-mono text-muted-foreground/30", compact ? "text-[6px]" : "text-[7px]")}>£{player.price.toFixed(1)}</span>
          <span className={cn("font-mono text-muted-foreground/30", compact ? "text-[6px]" : "text-[7px]")}>{player.form.toFixed(1)}f</span>
        </div>
      </div>

      <div className="absolute -top-1.5 -right-1.5 flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity z-10">
        <button
          data-testid={`set-captain-${player.id}`}
          className="w-5 h-5 bg-amber-500/80 text-black flex items-center justify-center text-[8px] font-bold hover:bg-amber-400"
          onClick={(e) => { e.stopPropagation(); onCaptain(); }}
          title="Set Captain"
        >
          C
        </button>
        <button
          data-testid={`set-vc-${player.id}`}
          className="w-5 h-5 bg-blue-500/80 text-white flex items-center justify-center text-[8px] font-bold hover:bg-blue-400"
          onClick={(e) => { e.stopPropagation(); onViceCaptain(); }}
          title="Set Vice Captain"
        >
          V
        </button>
      </div>
    </div>
  );
}

export default function SquadTestMode({ players }: { players: PlayerProjection[] }) {
  const teamId = useMemo(() => {
    const stored = localStorage.getItem("bespoke-fpl-team-id");
    if (stored) {
      const id = parseInt(stored);
      if (!isNaN(id) && id > 0) return id;
    }
    return null;
  }, []);

  const { data: teamData } = useQuery<any>({
    queryKey: [`/api/fpl/team/${teamId}`],
    enabled: !!teamId,
  });

  const liveSquadResult = useMemo(() => {
    if (!teamData?.picks || !players.length) return null;
    return buildSquadFromLivePicks(teamData.picks, players);
  }, [teamData, players]);

  type ChipType = "none" | "tc" | "bb" | "fh" | "wc";
  const [formation, setFormation] = useState<Formation>("4-4-2");
  const [squad, setSquad] = useState<SquadPlayer[]>(() => buildSquadFromProjections(players, "4-4-2"));
  const [liveLoaded, setLiveLoaded] = useState(false);
  const [userEdited, setUserEdited] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showReplacePicker, setShowReplacePicker] = useState(false);
  const [activeChip, setActiveChip] = useState<ChipType>("none");
  const [scoutOpen, setScoutOpen] = useState(false);
  const [scoutContent, setScoutContent] = useState("");
  const [scoutStreaming, setScoutStreaming] = useState(false);
  const scoutScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!liveLoaded && !userEdited && liveSquadResult) {
      setSquad(liveSquadResult.squad);
      setFormation(liveSquadResult.formation);
      setLiveLoaded(true);
    }
  }, [liveLoaded, userEdited, liveSquadResult]);

  const changeFormation = useCallback((f: Formation) => {
    setFormation(f);
    const [d, m, fw] = f.split("-").map(Number);
    const needed: Record<string, number> = { GKP: 1, DEF: d, MID: m, FWD: fw };

    setSquad(prev => {
      const allByPos: Record<string, SquadPlayer[]> = { GKP: [], DEF: [], MID: [], FWD: [] };
      for (const p of prev) {
        allByPos[p.position]?.push(p);
      }
      for (const pos of Object.keys(allByPos)) {
        allByPos[pos].sort((a, b) => b.projected_pts - a.projected_pts);
      }

      const newSquad: SquadPlayer[] = [];
      let slot = 0;
      for (const pos of ["GKP", "DEF", "MID", "FWD"] as const) {
        const count = needed[pos];
        const posPlayers = allByPos[pos];
        for (let i = 0; i < posPlayers.length; i++) {
          newSquad.push({
            ...posPlayers[i],
            slot: slot++,
            is_starter: i < count,
          });
        }
      }

      const hasCaptain = newSquad.some(p => p.is_captain && p.is_starter);
      const hasVc = newSquad.some(p => p.is_vice_captain && p.is_starter);
      if (!hasCaptain) {
        for (const p of newSquad) p.is_captain = false;
        const bestStarter = newSquad.filter(p => p.is_starter).sort((a, b) => b.projected_pts - a.projected_pts)[0];
        if (bestStarter) bestStarter.is_captain = true;
      }
      if (!hasVc) {
        for (const p of newSquad) p.is_vice_captain = false;
        const bestNonCap = newSquad.filter(p => p.is_starter && !p.is_captain).sort((a, b) => b.projected_pts - a.projected_pts)[0];
        if (bestNonCap) bestNonCap.is_vice_captain = true;
      }

      return newSquad;
    });
    setSelectedPlayer(null);
  }, []);

  const resetSquad = useCallback(() => {
    if (liveSquadResult) {
      setSquad(liveSquadResult.squad);
      setFormation(liveSquadResult.formation);
    } else {
      setSquad(buildSquadFromProjections(players, formation));
    }
    setSelectedPlayer(null);
    setSearchQuery("");
    setShowReplacePicker(false);
    setUserEdited(false);
  }, [players, formation, liveSquadResult]);

  const starters = squad.filter(p => p.is_starter);
  const bench = squad.filter(p => !p.is_starter);

  const startersByPosition = useMemo(() => {
    const gk = starters.filter(p => p.position === "GKP");
    const def = starters.filter(p => p.position === "DEF");
    const mid = starters.filter(p => p.position === "MID");
    const fwd = starters.filter(p => p.position === "FWD");
    return { gk, def, mid, fwd };
  }, [starters]);

  const totalProjected = useMemo(() => {
    let pts = 0;
    const scorers = activeChip === "bb" ? squad : starters;
    for (const p of scorers) {
      const captainMult = p.is_captain ? (activeChip === "tc" ? 3 : 2) : 1;
      pts += p.projected_pts * captainMult;
    }
    return pts;
  }, [starters, squad, activeChip]);

  const total3GW = useMemo(() => {
    let pts = 0;
    const scorers = activeChip === "bb" ? squad : starters;
    for (const p of scorers) {
      const captainMult = p.is_captain ? (activeChip === "tc" ? 3 : 2) : 1;
      pts += p.projected_3gw * captainMult;
    }
    return pts;
  }, [starters, squad, activeChip]);

  const chipDelta = useMemo(() => {
    if (activeChip === "none") return 0;
    let base = 0;
    for (const p of starters) {
      const mult = p.is_captain ? 2 : 1;
      base += p.projected_pts * mult;
    }
    return totalProjected - base;
  }, [totalProjected, starters, activeChip]);

  const totalValue = useMemo(() => squad.reduce((s, p) => s + p.price, 0), [squad]);
  const liveBudget = useMemo(() => {
    if (teamData?.entry) {
      return (teamData.entry.team_value + teamData.entry.bank);
    }
    return 100.0;
  }, [teamData]);
  const remaining = liveBudget - totalValue;

  const violations = useMemo(() => {
    const issues: Array<{ type: "team_limit" | "budget" | "squad_size"; message: string; severity: "error" | "warning" }> = [];

    if (activeChip !== "fh") {
      const teamCounts: Record<string, string[]> = {};
      for (const p of squad) {
        if (!teamCounts[p.team_short]) teamCounts[p.team_short] = [];
        teamCounts[p.team_short].push(p.name);
      }
      for (const [team, names] of Object.entries(teamCounts)) {
        if (names.length > 3) {
          issues.push({
            type: "team_limit",
            message: `${team}: ${names.length} players (max 3) — ${names.join(", ")}`,
            severity: "error",
          });
        }
      }
    }

    if (remaining < 0 && activeChip !== "fh" && activeChip !== "wc") {
      issues.push({
        type: "budget",
        message: `Over budget by £${Math.abs(remaining).toFixed(1)}m`,
        severity: "error",
      });
    }

    if (squad.length !== 15) {
      issues.push({
        type: "squad_size",
        message: `Squad has ${squad.length} players (need 15)`,
        severity: "error",
      });
    }

    const gkCount = squad.filter(p => p.position === "GKP").length;
    const defCount = squad.filter(p => p.position === "DEF").length;
    const midCount = squad.filter(p => p.position === "MID").length;
    const fwdCount = squad.filter(p => p.position === "FWD").length;
    if (gkCount !== 2) issues.push({ type: "squad_size", message: `${gkCount} GKs (need 2)`, severity: "error" });
    if (defCount !== 5) issues.push({ type: "squad_size", message: `${defCount} DEFs (need 5)`, severity: "error" });
    if (midCount !== 5) issues.push({ type: "squad_size", message: `${midCount} MIDs (need 5)`, severity: "error" });
    if (fwdCount !== 3) issues.push({ type: "squad_size", message: `${fwdCount} FWDs (need 3)`, severity: "error" });

    return issues;
  }, [squad, remaining, activeChip]);

  const handleSelectPlayer = useCallback((id: number) => {
    if (selectedPlayer === id) {
      setSelectedPlayer(null);
      return;
    }
    if (selectedPlayer !== null) {
      setSquad(prev => {
        const p1 = prev.find(p => p.id === selectedPlayer);
        const p2 = prev.find(p => p.id === id);
        if (!p1 || !p2) return prev;

        setUserEdited(true);
        const bothStarters = p1.is_starter && p2.is_starter;
        const bothBench = !p1.is_starter && !p2.is_starter;

        if (bothStarters || bothBench) {
          return prev.map(p => {
            if (p.id === p1.id) return { ...p, slot: p2.slot };
            if (p.id === p2.id) return { ...p, slot: p1.slot };
            return p;
          });
        }

        const starter = p1.is_starter ? p1 : p2;
        const benchP = p1.is_starter ? p2 : p1;

        let newSquad = prev.map(p => {
          if (p.id === starter.id) return { ...p, is_starter: false, slot: benchP.slot, is_captain: false, is_vice_captain: false };
          if (p.id === benchP.id) return { ...p, is_starter: true, slot: starter.slot, is_captain: false, is_vice_captain: false };
          return p;
        });

        if (!isValidFormation(newSquad.filter(p => p.is_starter))) {
          return prev;
        }

        const newStarters = newSquad.filter(p => p.is_starter);
        const hasCaptain = newStarters.some(p => p.is_captain);
        if (!hasCaptain) {
          const best = [...newStarters].sort((a, b) => b.projected_pts - a.projected_pts);
          if (best.length > 0) {
            newSquad = newSquad.map(p => p.id === best[0].id ? { ...p, is_captain: true } : p);
          }
        }
        const hasVC = newSquad.filter(p => p.is_starter).some(p => p.is_vice_captain);
        if (!hasVC) {
          const best = newSquad.filter(p => p.is_starter && !p.is_captain).sort((a, b) => b.projected_pts - a.projected_pts);
          if (best.length > 0) {
            newSquad = newSquad.map(p => p.id === best[0].id ? { ...p, is_vice_captain: true } : p);
          }
        }

        return newSquad;
      });
      setSelectedPlayer(null);
    } else {
      setSelectedPlayer(id);
    }
  }, [selectedPlayer]);

  const setCaptain = useCallback((id: number) => {
    setSquad(prev => {
      const target = prev.find(p => p.id === id);
      if (!target || !target.is_starter) return prev;
      const currentCaptain = prev.find(p => p.is_captain);
      return prev.map(p => ({
        ...p,
        is_captain: p.id === id,
        is_vice_captain: p.id === id ? false : (p.id === currentCaptain?.id ? true : (p.is_vice_captain && p.id !== id)),
      }));
    });
  }, []);

  const setViceCaptain = useCallback((id: number) => {
    setSquad(prev => {
      const target = prev.find(p => p.id === id);
      if (!target || !target.is_starter) return prev;
      if (target.is_captain) return prev;
      return prev.map(p => ({
        ...p,
        is_vice_captain: p.id === id ? true : false,
      }));
    });
  }, []);

  const replacePlayer = useCallback((oldId: number, newPlayer: PlayerProjection) => {
    setUserEdited(true);
    setSquad(prev => {
      const old = prev.find(p => p.id === oldId);
      if (!old) return prev;
      const alreadyInSquad = prev.find(p => p.id === newPlayer.id);
      if (alreadyInSquad) return prev;

      return prev.map(p => {
        if (p.id === oldId) {
          return {
            ...newPlayer,
            slot: old.slot,
            is_starter: old.is_starter,
            is_captain: old.is_captain,
            is_vice_captain: old.is_vice_captain,
          };
        }
        return p;
      });
    });
    setSelectedPlayer(null);
    setShowReplacePicker(false);
    setSearchQuery("");
  }, []);

  const selectedPlayerData = selectedPlayer !== null ? squad.find(p => p.id === selectedPlayer) : null;

  const squadIds = new Set(squad.map(p => p.id));
  const teamCountsForReplace = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of squad) {
      counts[p.team_short] = (counts[p.team_short] || 0) + 1;
    }
    return counts;
  }, [squad]);

  const replaceOptions = useMemo(() => {
    if (!selectedPlayerData) return [];
    const q = searchQuery.toLowerCase();
    const removedTeam = selectedPlayerData.team_short;
    const maxAffordable = remaining + selectedPlayerData.price;

    return players
      .filter(p => !squadIds.has(p.id) && p.position === selectedPlayerData.position)
      .filter(p => q.length < 2 || p.name.toLowerCase().includes(q) || p.team_short.toLowerCase().includes(q))
      .map(p => {
        const teamCount = (teamCountsForReplace[p.team_short] || 0) - (p.team_short === removedTeam ? 1 : 0);
        const overTeamLimit = (activeChip === "fh" || activeChip === "wc") ? false : teamCount >= 3;
        const overBudget = (activeChip === "fh" || activeChip === "wc") ? false : p.price > maxAffordable;
        return { ...p, overTeamLimit, overBudget };
      })
      .sort((a, b) => {
        const aBlocked = a.overTeamLimit || a.overBudget ? 1 : 0;
        const bBlocked = b.overTeamLimit || b.overBudget ? 1 : 0;
        if (aBlocked !== bBlocked) return aBlocked - bBlocked;
        return b.projected_pts - a.projected_pts;
      })
      .slice(0, 30);
  }, [selectedPlayerData, players, squadIds, searchQuery, remaining, teamCountsForReplace, activeChip]);

  const askScout = useCallback(async () => {
    if (scoutStreaming) return;
    setScoutOpen(true);
    setScoutStreaming(true);
    setScoutContent("");

    const squadSummary = squad.map(p => {
      const role = p.is_captain ? "(C)" : p.is_vice_captain ? "(VC)" : "";
      const spot = p.is_starter ? "XI" : "Bench";
      return `${p.name} ${role} [${p.position}, ${p.team_short}, £${p.price.toFixed(1)}m, proj ${p.projected_pts.toFixed(1)}pts, 3gw ${p.projected_3gw.toFixed(1)}] ${spot}`;
    }).join("\n");

    const chipLabel = activeChip !== "none" ? `Active chip: ${activeChip.toUpperCase()}` : "No chip active";
    const prompt = `Analyze my FPL squad for this gameweek and give me concise, actionable suggestions. Focus on:\n1. Captain choice — is my current captain optimal?\n2. Transfer targets — which 1-2 transfers would most improve my projected points?\n3. Chip advice — should I play any chip this week (TC/BB/FH/WC) and why?\n4. Bench order — are my bench players optimally ordered?\n5. Any risks or issues you see.\n\nBe specific with player names and numbers. Keep it under 200 words.\n\n${chipLabel}\nFormation: ${formation}\nBudget remaining: £${remaining.toFixed(1)}m\nProjected GW: ${totalProjected.toFixed(1)} pts\n\nSquad:\n${squadSummary}`;

    try {
      const convRes = await apiRequest("POST", "/api/scout/conversations", { title: "Squad Analysis" });
      const conv = await convRes.json();
      const storedTeamId = localStorage.getItem("bespoke-fpl-team-id");

      const response = await fetch(`/api/scout/chat/${conv.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: prompt, teamId: storedTeamId || undefined }),
      });

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No reader");

      const decoder = new TextDecoder();
      let fullText = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const json = JSON.parse(line.slice(6));
            if (json.type === "chunk") {
              fullText += json.text;
              setScoutContent(fullText);
            } else if (json.type === "done") {
              setScoutContent(json.text);
            } else if (json.type === "error") {
              setScoutContent(`Error: ${json.text}`);
            }
          } catch {}
        }
      }
    } catch (error: any) {
      setScoutContent(`Connection error: ${error.message}`);
    } finally {
      setScoutStreaming(false);
    }
  }, [squad, activeChip, formation, remaining, totalProjected, scoutStreaming]);

  useEffect(() => {
    if (scoutScrollRef.current) {
      scoutScrollRef.current.scrollTop = scoutScrollRef.current.scrollHeight;
    }
  }, [scoutContent]);

  const renderPitchRow = (rowPlayers: SquadPlayer[], label: string) => (
    <div className="flex flex-col items-center gap-1">
      <span className="text-[7px] font-mono text-muted-foreground/30 uppercase tracking-widest">{label}</span>
      <div className="flex items-center justify-center gap-2 flex-wrap">
        {rowPlayers.map(p => (
          <PitchPlayerCard
            key={p.id}
            player={p}
            isSelected={selectedPlayer === p.id}
            onSelect={() => handleSelectPlayer(p.id)}
            onCaptain={() => setCaptain(p.id)}
            onViceCaptain={() => setViceCaptain(p.id)}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex flex-1 overflow-hidden">
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="border-b border-border px-2 sm:px-3 py-1.5 sm:py-0 sm:h-9 sm:flex sm:items-center sm:justify-between shrink-0 space-y-1 sm:space-y-0">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <Users className="w-3 h-3 text-muted-foreground/50 hidden sm:block" />
            <span className="text-[9px] sm:text-[10px] font-bold text-muted-foreground font-mono uppercase tracking-wider">Squad Test</span>
            {liveLoaded && !userEdited && (
              <span className="text-[7px] sm:text-[8px] font-mono text-green-500/80 border border-green-500/30 px-1 sm:px-1.5 py-0.5 bg-green-500/5">LIVE SQUAD</span>
            )}
            {!teamId && (
              <span className="text-[7px] sm:text-[8px] font-mono text-amber-500/80 border border-amber-500/30 px-1 sm:px-1.5 py-0.5 bg-amber-500/5">NO TEAM ID</span>
            )}
            {violations.length > 0 && (
              <span className="text-[7px] sm:text-[8px] font-mono text-rose-400 border border-rose-500/30 px-1 sm:px-1.5 py-0.5 bg-rose-500/5" data-testid="badge-violations">{violations.length} VIOLATION{violations.length > 1 ? "S" : ""}</span>
            )}
            {violations.length === 0 && squad.length === 15 && (
              <span className="text-[7px] sm:text-[8px] font-mono text-emerald-400 border border-emerald-500/30 px-1 sm:px-1.5 py-0.5 bg-emerald-500/5" data-testid="badge-valid">VALID</span>
            )}
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            <div className="flex border border-border shrink-0">
              {(Object.keys(FORMATIONS) as Formation[]).map(f => (
                <button
                  key={f}
                  data-testid={`formation-${f}`}
                  className={cn(
                    "text-[7px] sm:text-[8px] font-mono px-1.5 sm:px-2 py-0.5 transition-colors border-r border-border last:border-r-0",
                    formation === f ? "bg-foreground text-background font-bold" : "text-muted-foreground/50 hover:text-foreground hover:bg-secondary/20"
                  )}
                  onClick={() => changeFormation(f)}
                >
                  {f}
                </button>
              ))}
            </div>
            <div className="flex border border-border">
              {([
                { key: "none" as ChipType, label: "No Chip" },
                { key: "tc" as ChipType, label: "TC" },
                { key: "bb" as ChipType, label: "BB" },
                { key: "fh" as ChipType, label: "FH" },
                { key: "wc" as ChipType, label: "WC" },
              ]).map(c => (
                <button
                  key={c.key}
                  data-testid={`chip-${c.key}`}
                  className={cn(
                    "text-[8px] font-mono px-2 py-0.5 transition-colors border-r border-border last:border-r-0",
                    activeChip === c.key
                      ? c.key === "none" ? "bg-foreground/10 text-foreground font-bold" : "bg-amber-500/20 text-amber-400 font-bold border-amber-500/30"
                      : "text-muted-foreground/50 hover:text-foreground hover:bg-secondary/20"
                  )}
                  onClick={() => setActiveChip(c.key)}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <button
              data-testid="reset-squad"
              className="text-[8px] font-mono px-2 py-0.5 border border-border text-muted-foreground/50 hover:text-foreground hover:bg-secondary/20 flex items-center gap-1"
              onClick={resetSquad}
            >
              <RefreshCw className="w-2.5 h-2.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto relative">
          <div className="absolute inset-0 bg-gradient-to-b from-emerald-950/20 via-emerald-900/10 to-emerald-950/20" />
          <div className="absolute inset-0 opacity-[0.03]" style={{
            backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 40px, rgba(255,255,255,0.1) 40px, rgba(255,255,255,0.1) 41px)',
          }} />

          <div className="relative z-10 flex flex-col items-center justify-center gap-6 py-6 min-h-full">
            {renderPitchRow(startersByPosition.fwd, "forwards")}
            {renderPitchRow(startersByPosition.mid, "midfield")}
            {renderPitchRow(startersByPosition.def, "defence")}
            {renderPitchRow(startersByPosition.gk, "goalkeeper")}

            <div className="w-full border-t border-dashed border-muted-foreground/20 mt-2" />

            <div className={cn("flex flex-col items-center gap-1", activeChip === "bb" && "bg-amber-500/5 border border-amber-500/20 px-4 py-2")}>
              <span className={cn("text-[7px] font-mono uppercase tracking-widest", activeChip === "bb" ? "text-amber-400/70" : "text-muted-foreground/30")}>
                {activeChip === "bb" ? "bench boost active" : "bench"}
              </span>
              <div className="flex items-center justify-center gap-2">
                {bench.map(p => (
                  <PitchPlayerCard
                    key={p.id}
                    player={p}
                    isSelected={selectedPlayer === p.id}
                    onSelect={() => handleSelectPlayer(p.id)}
                    onCaptain={() => setCaptain(p.id)}
                    onViceCaptain={() => setViceCaptain(p.id)}
                    compact
                  />
                ))}
              </div>
            </div>

            {selectedPlayer !== null && (
              <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 bg-background/95 border border-border backdrop-blur-sm px-5 py-3 flex items-center gap-4 shadow-xl">
                <span className="text-[10px] font-mono text-muted-foreground/60 font-bold">
                  {selectedPlayerData?.name} selected
                </span>
                <span className="text-[9px] font-mono text-muted-foreground/40">
                  Tap another player to swap
                </span>
                <button
                  data-testid="button-replace-player"
                  className="text-[10px] font-mono px-3 py-1.5 border border-amber-500/40 text-amber-400 hover:bg-amber-500/10 font-bold"
                  onClick={() => setShowReplacePicker(true)}
                >
                  Replace
                </button>
                <button
                  data-testid="button-deselect"
                  className="text-[10px] font-mono px-3 py-1.5 border border-border text-muted-foreground/50 hover:text-foreground"
                  onClick={() => { setSelectedPlayer(null); setShowReplacePicker(false); }}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        <div className={cn("border-t border-border bg-background shrink-0 transition-all duration-300", scoutOpen ? "max-h-64" : "max-h-9")}>
          <button
            data-testid="toggle-scout-panel"
            className="w-full h-9 flex items-center justify-between px-3 hover:bg-secondary/20 transition-colors"
            onClick={() => { if (!scoutOpen && !scoutContent) { askScout(); } else { setScoutOpen(!scoutOpen); } }}
          >
            <div className="flex items-center gap-2">
              <Radar className="w-3.5 h-3.5 text-cyan-400" />
              <span className="text-[9px] font-mono font-bold text-cyan-400 uppercase tracking-wider">Scout AI</span>
              {scoutStreaming && <Loader2 className="w-3 h-3 text-cyan-400 animate-spin" />}
              {!scoutStreaming && scoutContent && (
                <span className="text-[7px] font-mono text-cyan-400/50 border border-cyan-500/20 px-1 bg-cyan-500/5">READY</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!scoutContent && !scoutStreaming && (
                <span className="text-[8px] font-mono text-muted-foreground/40">Click to analyze squad</span>
              )}
              <ChevronUp className={cn("w-3 h-3 text-muted-foreground/40 transition-transform", scoutOpen && "rotate-180")} />
            </div>
          </button>

          {scoutOpen && (
            <div className="flex flex-col" style={{ height: "calc(100% - 36px)" }}>
              <div ref={scoutScrollRef} className="flex-1 overflow-y-auto px-3 py-2 custom-scrollbar">
                {scoutContent ? (
                  <div className="flex gap-2">
                    <Bot className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <div className="text-[10px] font-mono text-foreground/80 leading-relaxed whitespace-pre-wrap">
                      {scoutContent}
                      {scoutStreaming && <span className="inline-block w-1.5 h-3 bg-cyan-400 animate-pulse ml-0.5" />}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-4 h-4 text-cyan-400 animate-spin" />
                    <span className="text-[9px] font-mono text-muted-foreground/40 ml-2">Analyzing your squad...</span>
                  </div>
                )}
              </div>
              <div className="px-3 py-1.5 border-t border-border/50 flex items-center justify-between">
                <span className="text-[7px] font-mono text-muted-foreground/30 uppercase">Powered by Scout AI · Claude</span>
                <button
                  data-testid="button-refresh-scout"
                  className="text-[7px] font-mono text-cyan-400/60 hover:text-cyan-400 flex items-center gap-1 px-1.5 py-0.5 border border-cyan-500/20 hover:bg-cyan-500/5"
                  onClick={(e) => { e.stopPropagation(); askScout(); }}
                  disabled={scoutStreaming}
                >
                  <RefreshCw className={cn("w-2.5 h-2.5", scoutStreaming && "animate-spin")} />
                  Re-analyze
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="w-80 border-l border-border bg-background flex flex-col shrink-0">
        <div className="p-3 border-b border-border space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono text-muted-foreground/50 uppercase tracking-wider">Projected GW</span>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-mono font-bold text-foreground tabular-nums" data-testid="text-projected-gw">{totalProjected.toFixed(1)}</span>
              {chipDelta !== 0 && (
                <span className={cn("text-[9px] font-mono font-bold tabular-nums", chipDelta > 0 ? "text-emerald-400" : "text-rose-400")}>
                  {chipDelta > 0 ? "+" : ""}{chipDelta.toFixed(1)}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono text-muted-foreground/50 uppercase tracking-wider">Projected 3GW</span>
            <span className="text-sm font-mono font-bold text-foreground/80 tabular-nums" data-testid="text-projected-3gw">{total3GW.toFixed(1)}</span>
          </div>
          {activeChip !== "none" && (
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-mono text-muted-foreground/50 uppercase">Active Chip</span>
              <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-1.5 py-0.5">
                {activeChip === "tc" ? "TRIPLE CAPTAIN" : activeChip === "bb" ? "BENCH BOOST" : activeChip === "fh" ? "FREE HIT" : "WILDCARD"}
              </span>
            </div>
          )}
          <div className="h-px bg-border" />
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono text-muted-foreground/50 uppercase">Squad Value</span>
            <span className="text-[11px] font-mono text-foreground/70 tabular-nums">£{totalValue.toFixed(1)}m</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono text-muted-foreground/50 uppercase">Budget Left</span>
            <span className={cn("text-[11px] font-mono tabular-nums", remaining >= 0 ? "text-emerald-400/80" : "text-rose-400")}>
              £{remaining.toFixed(1)}m
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-mono text-muted-foreground/50 uppercase">Formation</span>
            <span className="text-[11px] font-mono text-foreground/70">{formation}</span>
          </div>
          {liveBudget !== 100.0 && (
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-mono text-muted-foreground/50 uppercase">Sell Value</span>
              <span className="text-[11px] font-mono text-foreground/70 tabular-nums">£{liveBudget.toFixed(1)}m</span>
            </div>
          )}
        </div>

        {violations.length > 0 && (
          <div className="p-2 border-b border-rose-500/30 bg-rose-500/5 space-y-1" data-testid="violations-panel">
            <div className="flex items-center gap-1.5">
              <Shield className="w-3 h-3 text-rose-400" />
              <span className="text-[8px] font-mono font-bold text-rose-400 uppercase tracking-wider">FPL Rule Violations</span>
              <span className="text-[7px] font-mono text-rose-400/60 bg-rose-500/15 px-1 border border-rose-500/20">{violations.length}</span>
            </div>
            {violations.map((v, i) => (
              <div key={i} className="flex items-start gap-1.5 ml-4">
                <X className="w-2.5 h-2.5 text-rose-400 shrink-0 mt-0.5" />
                <span className="text-[8px] font-mono text-rose-300/80 leading-tight">{v.message}</span>
              </div>
            ))}
          </div>
        )}

        {showReplacePicker && selectedPlayerData ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="p-2 border-b border-border space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[8px] font-mono text-muted-foreground/50 uppercase">Replace {selectedPlayerData.name}</span>
                <button
                  data-testid="close-replace-picker"
                  className="p-0.5 hover:bg-secondary/50 text-muted-foreground/40"
                  onClick={() => { setShowReplacePicker(false); setSearchQuery(""); }}
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
              <input
                data-testid="input-replace-search"
                className="w-full bg-secondary/20 border border-border px-2 py-1 text-[10px] font-mono text-foreground placeholder:text-muted-foreground/30 focus:outline-none focus:border-foreground/30"
                placeholder={`Search ${selectedPlayerData.position}s...`}
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                autoFocus
              />
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar">
              {replaceOptions.map(p => {
                const blocked = p.overTeamLimit || p.overBudget;
                return (
                  <button
                    key={p.id}
                    data-testid={`replace-option-${p.id}`}
                    className={cn(
                      "w-full text-left px-2.5 py-2 border-b border-border/20 flex items-center justify-between",
                      blocked ? "opacity-40 cursor-not-allowed" : "hover:bg-secondary/30 cursor-pointer"
                    )}
                    onClick={() => !blocked && replacePlayer(selectedPlayerData.id, p)}
                    disabled={blocked}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-mono font-bold text-foreground truncate">{p.name}</span>
                        {p.overTeamLimit && <span className="text-[7px] font-mono text-rose-400 border border-rose-500/30 px-0.5 bg-rose-500/10 shrink-0">3+ {p.team_short}</span>}
                        {p.overBudget && <span className="text-[7px] font-mono text-rose-400 border border-rose-500/30 px-0.5 bg-rose-500/10 shrink-0">£</span>}
                      </div>
                      <div className="text-[8px] font-mono text-muted-foreground/40">{p.team_short} · £{p.price.toFixed(1)} · {p.ownership_pct.toFixed(0)}%</div>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                      <div className={cn("text-[10px] font-mono font-bold tabular-nums", blocked ? "text-muted-foreground/30" : p.projected_pts >= 6 ? "text-emerald-400" : "text-foreground/70")}>{p.projected_pts.toFixed(1)}</div>
                      <div className="text-[8px] font-mono text-muted-foreground/40">3gw: {p.projected_3gw.toFixed(1)}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <div className="p-2 border-b border-border">
              <span className="text-[8px] font-mono text-muted-foreground/40 uppercase tracking-wider">Starting XI</span>
            </div>
            {starters.sort((a, b) => {
              const posOrder: Record<string, number> = { GKP: 0, DEF: 1, MID: 2, FWD: 3 };
              return (posOrder[a.position] ?? 4) - (posOrder[b.position] ?? 4) || b.projected_pts - a.projected_pts;
            }).map(p => {
              const teamOver = (teamCountsForReplace[p.team_short] || 0) > 3;
              return (
              <div
                key={p.id}
                data-testid={`sidebar-player-${p.id}`}
                className={cn(
                  "px-2.5 py-2 border-b border-border/20 flex items-center justify-between hover:bg-secondary/20 cursor-pointer transition-colors",
                  selectedPlayer === p.id && "bg-amber-500/10",
                  teamOver && "bg-rose-500/5"
                )}
                onClick={() => handleSelectPlayer(p.id)}
              >
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  {p.is_captain && <span className="text-[8px] font-mono font-bold text-amber-400 bg-amber-400/10 border border-amber-400/30 px-0.5">C</span>}
                  {p.is_vice_captain && <span className="text-[8px] font-mono font-bold text-blue-400 bg-blue-400/10 border border-blue-400/30 px-0.5">V</span>}
                  <span className="text-[10px] font-mono font-bold text-foreground truncate">{p.name}</span>
                  <span className="text-[8px] font-mono text-muted-foreground/30">{p.team_short}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className={cn(
                    "text-[8px] font-mono px-1 py-0.5 border",
                    p.position === "GKP" ? "text-amber-400/60 border-amber-500/20" :
                    p.position === "DEF" ? "text-blue-400/60 border-blue-500/20" :
                    p.position === "MID" ? "text-emerald-400/60 border-emerald-500/20" :
                    "text-rose-400/60 border-rose-500/20"
                  )}>
                    {p.position}
                  </span>
                  <span className={cn("text-[10px] font-mono font-bold tabular-nums", p.projected_pts >= 6 ? "text-emerald-400" : "text-foreground/70")}>
                    {p.projected_pts.toFixed(1)}
                  </span>
                </div>
              </div>
              );
            })}
            <div className="p-2 border-b border-border mt-1">
              <span className="text-[8px] font-mono text-muted-foreground/40 uppercase tracking-wider">Bench</span>
            </div>
            {bench.map(p => (
              <div
                key={p.id}
                data-testid={`sidebar-bench-${p.id}`}
                className={cn(
                  "px-2.5 py-2 border-b border-border/20 flex items-center justify-between hover:bg-secondary/20 cursor-pointer transition-colors opacity-60",
                  selectedPlayer === p.id && "bg-amber-500/10 opacity-100"
                )}
                onClick={() => handleSelectPlayer(p.id)}
              >
                <div className="flex items-center gap-1.5 flex-1 min-w-0">
                  <span className="text-[10px] font-mono text-foreground/60 truncate">{p.name}</span>
                  <span className="text-[8px] font-mono text-muted-foreground/20">{p.team_short}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[8px] font-mono text-muted-foreground/30 border border-border/30 px-1 py-0.5">{p.position}</span>
                  <span className="text-[10px] font-mono text-muted-foreground/50 tabular-nums">{p.projected_pts.toFixed(1)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
