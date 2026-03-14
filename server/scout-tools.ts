import { fetchPolymarketSports, fetchPriceHistory, fetchOrderbook } from "./polymarket";
import { fetchSimulations } from "./simulations";
import { getBootstrapData, FPL_BASE, fetchWithTimeout } from "./fpl-cache";
import { fetchTeamSeasonPoints } from "./fpl";
import { isApiFootballEnabled, getPlayerVsOpponent, formatPlayerVsOpponent } from "./api-football";

interface MarketImpact {
  sizeUsd: number;
  avgPrice: number;
  sharesFilled: number;
  worstPrice: number;
  priceImpact: number;
  fillPct: number;
}

function computeMarketBuyImpact(asks: Array<{ price: number; size: number }>, sizeUsd: number): MarketImpact {
  const sortedAsks = [...asks].sort((a, b) => a.price - b.price);
  let remaining = sizeUsd;
  let sharesFilled = 0;
  let totalCost = 0;
  let worstPrice = 0;

  for (const level of sortedAsks) {
    if (remaining <= 0) break;
    const levelCostPerShare = level.price;
    const maxSharesAtLevel = level.size;
    const maxCostAtLevel = levelCostPerShare * maxSharesAtLevel;

    if (maxCostAtLevel <= remaining) {
      sharesFilled += maxSharesAtLevel;
      totalCost += maxCostAtLevel;
      remaining -= maxCostAtLevel;
      worstPrice = levelCostPerShare;
    } else {
      const sharesCanBuy = remaining / levelCostPerShare;
      sharesFilled += sharesCanBuy;
      totalCost += remaining;
      worstPrice = levelCostPerShare;
      remaining = 0;
    }
  }

  const avgPrice = sharesFilled > 0 ? totalCost / sharesFilled : 0;
  const bestAsk = sortedAsks.length > 0 ? sortedAsks[0].price : 0;
  const priceImpact = bestAsk > 0 ? ((worstPrice - bestAsk) / bestAsk) * 100 : 0;
  const fillPct = sizeUsd > 0 ? ((sizeUsd - remaining) / sizeUsd) * 100 : 0;

  return { sizeUsd, avgPrice, sharesFilled, worstPrice, priceImpact, fillPct };
}

function computeMarketSellImpact(bids: Array<{ price: number; size: number }>, sizeUsd: number): MarketImpact {
  const sortedBids = [...bids].sort((a, b) => b.price - a.price);
  let remaining = sizeUsd;
  let sharesFilled = 0;
  let totalProceeds = 0;
  let worstPrice = 0;

  for (const level of sortedBids) {
    if (remaining <= 0) break;
    const levelPricePerShare = level.price;
    const maxSharesAtLevel = level.size;
    const maxProceedsAtLevel = levelPricePerShare * maxSharesAtLevel;

    if (maxProceedsAtLevel <= remaining) {
      sharesFilled += maxSharesAtLevel;
      totalProceeds += maxProceedsAtLevel;
      remaining -= maxProceedsAtLevel;
      worstPrice = levelPricePerShare;
    } else {
      const sharesCanSell = remaining / levelPricePerShare;
      sharesFilled += sharesCanSell;
      totalProceeds += remaining;
      worstPrice = levelPricePerShare;
      remaining = 0;
    }
  }

  const avgPrice = sharesFilled > 0 ? totalProceeds / sharesFilled : 0;
  const bestBid = sortedBids.length > 0 ? sortedBids[0].price : 0;
  const priceImpact = bestBid > 0 ? ((bestBid - worstPrice) / bestBid) * 100 : 0;
  const fillPct = sizeUsd > 0 ? ((sizeUsd - remaining) / sizeUsd) * 100 : 0;

  return { sizeUsd, avgPrice, sharesFilled, worstPrice, priceImpact, fillPct };
}

function formatImpactLine(impact: MarketImpact, bestPrice: number): string {
  const sizeStr = `$${impact.sizeUsd.toLocaleString()}`;
  if (impact.fillPct < 100) {
    return `${sizeStr}: PARTIAL FILL — only ${impact.fillPct.toFixed(0)}% executable ($${((impact.sizeUsd * impact.fillPct / 100)).toFixed(0)} fills). Avg: ${(impact.avgPrice * 100).toFixed(1)}¢, worst: ${(impact.worstPrice * 100).toFixed(1)}¢, impact: ${impact.priceImpact.toFixed(1)}%`;
  }
  return `${sizeStr}: Avg ${(impact.avgPrice * 100).toFixed(1)}¢ (vs best ${(bestPrice * 100).toFixed(1)}¢), worst fill: ${(impact.worstPrice * 100).toFixed(1)}¢, impact: ${impact.priceImpact.toFixed(1)}%, ${impact.sharesFilled.toFixed(0)} shares`;
}

function formatCompactImpact(book: { bids: Array<{ price: number; size: number }>; asks: Array<{ price: number; size: number }>; topBid: number; topAsk: number }): string {
  const sizes = [500, 1000, 2000];
  const buyImpacts = sizes.map(s => computeMarketBuyImpact(book.asks, s));
  const sellImpacts = sizes.map(s => computeMarketSellImpact(book.bids, s));

  const buy1k = buyImpacts[1];
  const sell1k = sellImpacts[1];

  if (buy1k.fillPct < 50 && sell1k.fillPct < 50) {
    return `ILLIQUID — $1K buy/sell <50% fillable`;
  }

  const buyImpactStr = buy1k.fillPct >= 100
    ? `Buy$1K: ${buy1k.priceImpact.toFixed(1)}% impact`
    : `Buy$1K: ${buy1k.fillPct.toFixed(0)}% fill`;
  const sellImpactStr = sell1k.fillPct >= 100
    ? `Sell$1K: ${sell1k.priceImpact.toFixed(1)}% impact`
    : `Sell$1K: ${sell1k.fillPct.toFixed(0)}% fill`;

  return `${buyImpactStr}, ${sellImpactStr}`;
}

function pearsonCorr(x: number[], y: number[]): number {
  const n = x.length;
  if (n === 0) return 0;
  const mx = x.reduce((a, b) => a + b, 0) / n;
  const my = y.reduce((a, b) => a + b, 0) / n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    const xi = x[i] - mx, yi = y[i] - my;
    num += xi * yi;
    dx += xi * xi;
    dy += yi * yi;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : num / denom;
}

function buildMaps(bootstrap: any) {
  const teamMap: Record<number, string> = {};
  const teamFullMap: Record<number, string> = {};
  for (const t of bootstrap.teams) {
    teamMap[t.id] = t.short_name;
    teamFullMap[t.id] = t.name;
  }
  const posMap: Record<number, string> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };
  const elementMap: Record<number, any> = {};
  for (const el of bootstrap.elements) elementMap[el.id] = el;
  const currentGW = bootstrap.events.find((e: any) => e.is_current);
  const nextGW = bootstrap.events.find((e: any) => e.is_next);
  return { teamMap, teamFullMap, posMap, elementMap, currentGW, nextGW };
}

export const scoutToolDefinitions = [
  {
    name: "get_player_stats" as const,
    description: "Look up detailed stats for one or more FPL players by name. Returns price, form, points, xG, xA, xGI, ownership, ICT, goals, assists, clean sheets, bonus, status, news, and upcoming fixtures. Use this for any question about specific players.",
    input_schema: {
      type: "object" as const,
      properties: {
        player_names: {
          type: "array" as const,
          items: { type: "string" as const },
          description: "List of player surnames or web_names to look up (e.g. ['Salah', 'Palmer', 'Haaland'])"
        }
      },
      required: ["player_names"]
    }
  },
  {
    name: "get_player_history" as const,
    description: "Get gameweek-by-gameweek history for specific players. Returns current season GW history plus past seasons summary. IMPORTANT: When the 'opponent' parameter is provided, this tool fetches MULTI-SEASON match-by-match data against that opponent going back 4 seasons (via API-Football), not just the current season. This gives detailed historical fixture stats (goals, assists, minutes, ratings) for every game the player has played against that opponent across multiple seasons. Always use the opponent parameter when users ask about historical records vs a specific team or 'how does X do against Y' — it returns rich historical data, not just current season.",
    input_schema: {
      type: "object" as const,
      properties: {
        player_names: {
          type: "array" as const,
          items: { type: "string" as const },
          description: "Player surnames to get GW history for"
        },
        opponent: {
          type: "string" as const,
          description: "Optional: filter to show performance against this specific team (e.g. 'Aston Villa', 'AVL', 'Arsenal'). Returns BOTH current season FPL data AND historical match-by-match stats going back 4 seasons from API-Football. ALWAYS include this when users ask about historical records, previous seasons vs a team, or matchup analysis."
        }
      },
      required: ["player_names"]
    }
  },
  {
    name: "get_fixture_difficulty" as const,
    description: "Get upcoming fixture difficulty ratings for specified teams. Returns fixtures with opponent and FDR (1=easy to 5=hard). Also detects DGW/BGW status. Use max_fixtures to control how many fixtures to return (default 6, use 0 or a large number for all remaining fixtures through end of season).",
    input_schema: {
      type: "object" as const,
      properties: {
        team_names: {
          type: "array" as const,
          items: { type: "string" as const },
          description: "Team short names (e.g. ['ARS', 'LIV', 'MCI']) or full names"
        },
        max_fixtures: {
          type: "number" as const,
          description: "Max fixtures to return per team. Default 6. Use 0 for ALL remaining fixtures through end of season."
        }
      },
      required: ["team_names"]
    }
  },
  {
    name: "get_user_team" as const,
    description: "Get the user's current FPL squad including starting XI, bench, captain, bank, team value, chips available, recent transfers, and squad validation (club counts, position counts, transfer blacklist).",
    input_schema: {
      type: "object" as const,
      properties: {
        team_id: {
          type: "number" as const,
          description: "The FPL team ID"
        }
      },
      required: ["team_id"]
    }
  },
  {
    name: "get_mini_league" as const,
    description: "Get mini-league standings, rival squads, and gap analysis for a specific league. Returns rankings, points, GW scores, and actual squad compositions of competitors.",
    input_schema: {
      type: "object" as const,
      properties: {
        team_id: {
          type: "number" as const,
          description: "The user's FPL team ID (to identify their leagues)"
        },
        league_name: {
          type: "string" as const,
          description: "Optional league name to filter. If empty, returns all leagues."
        }
      },
      required: ["team_id"]
    }
  },
  {
    name: "get_injury_news" as const,
    description: "Get all players with injury/doubt status, news, and chance of playing. Filters to players who are flagged (not fully available).",
    input_schema: {
      type: "object" as const,
      properties: {
        team_filter: {
          type: "string" as const,
          description: "Optional team short name to filter injuries for a specific club (e.g. 'ARS')"
        }
      },
      required: []
    }
  },
  {
    name: "get_ownership_eo" as const,
    description: "Get ownership percentages, transfer activity, and effective ownership data for players. Useful for differential picks and captaincy analysis.",
    input_schema: {
      type: "object" as const,
      properties: {
        player_names: {
          type: "array" as const,
          items: { type: "string" as const },
          description: "Player names to check ownership for. Leave empty for top owned players."
        },
        top_n: {
          type: "number" as const,
          description: "Number of top owned players to return if no names specified. Default 20."
        }
      },
      required: []
    }
  },
  {
    name: "compare_players" as const,
    description: "Compare two or more players side-by-side on key metrics: price, form, points, xGI, xG, xA, ownership, ICT, upcoming fixtures. Use for transfer decisions.",
    input_schema: {
      type: "object" as const,
      properties: {
        player_names: {
          type: "array" as const,
          items: { type: "string" as const },
          description: "Players to compare (2-5 names)"
        }
      },
      required: ["player_names"]
    }
  },
  {
    name: "get_standings_results" as const,
    description: "Get current Premier League table and recent match results. Returns full standings with points, GD, form, and latest results.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: []
    }
  },
  {
    name: "get_gw_projections" as const,
    description: "Get projected points for the upcoming gameweek. Returns top projected players with 1GW and 3GW projections and fixture info.",
    input_schema: {
      type: "object" as const,
      properties: {
        top_n: {
          type: "number" as const,
          description: "Number of top projections to return. Default 30."
        }
      },
      required: []
    }
  },
  {
    name: "get_prediction_markets" as const,
    description: "Get live Polymarket prediction market odds for football/soccer events. Returns market names, YES/NO prices, volume, and price changes.",
    input_schema: {
      type: "object" as const,
      properties: {
        search: {
          type: "string" as const,
          description: "Optional search term to filter markets (e.g. 'Arsenal', 'Champions League')"
        }
      },
      required: []
    }
  },
  {
    name: "get_transfer_suggestions" as const,
    description: "Get transfer suggestions for a position at a budget. Returns top available players filtered by position and price, sorted by form.",
    input_schema: {
      type: "object" as const,
      properties: {
        position: {
          type: "string" as const,
          enum: ["GKP", "DEF", "MID", "FWD"],
          description: "Position to find replacements for"
        },
        max_price: {
          type: "number" as const,
          description: "Maximum price in millions (e.g. 8.5)"
        },
        exclude_teams: {
          type: "array" as const,
          items: { type: "string" as const },
          description: "Team short names to exclude (clubs at 3/3 limit)"
        }
      },
      required: ["position", "max_price"]
    }
  },
  {
    name: "get_dgw_bgw_intel" as const,
    description: "Get Double Gameweek and Blank Gameweek intelligence for upcoming gameweeks. Shows which teams play twice, which blank, fixture lists, and deadlines.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: []
    }
  },
  {
    name: "predict_rival_transfers" as const,
    description: "Analyze rival managers in a mini-league to predict their likely transfers based on squad weaknesses, injured players, fixture difficulty, and transfer patterns.",
    input_schema: {
      type: "object" as const,
      properties: {
        team_id: {
          type: "number" as const,
          description: "The user's FPL team ID"
        },
        league_name: {
          type: "string" as const,
          description: "Optional league name to focus on"
        }
      },
      required: ["team_id"]
    }
  },
  {
    name: "get_chip_tracker" as const,
    description: "Track which chips each rival in a mini-league has used and which they still have available. Critical for chip strategy planning.",
    input_schema: {
      type: "object" as const,
      properties: {
        team_id: {
          type: "number" as const,
          description: "The user's FPL team ID"
        }
      },
      required: ["team_id"]
    }
  },
  {
    name: "get_effective_ownership" as const,
    description: "Calculate effective ownership (EO) of players within a specific mini-league. Shows how many rivals own each player and captaincy rates. Key for differential strategy.",
    input_schema: {
      type: "object" as const,
      properties: {
        team_id: {
          type: "number" as const,
          description: "The user's FPL team ID"
        },
        league_name: {
          type: "string" as const,
          description: "Optional league name to focus on"
        }
      },
      required: ["team_id"]
    }
  },
  {
    name: "trade_signal" as const,
    description: "Output a structured trade recommendation when the user asks about prediction markets or expresses trading/betting intent. Fill ALL fields for deep analysis. Include the market_id from the [ID:xxx] prefix in the market data.",
    input_schema: {
      type: "object" as const,
      properties: {
        type: { type: "string" as const, enum: ["BUY_YES", "BUY_NO", "SELL", "HEDGE", "COMPARE", "AVOID"], description: "Type of trade signal" },
        market: { type: "string" as const, description: "Exact market name" },
        market_id: { type: "string" as const, description: "The market ID from context" },
        yes_price: { type: "number" as const, description: "Current YES price as decimal" },
        no_price: { type: "number" as const, description: "Current NO price as decimal" },
        confidence: { type: "string" as const, enum: ["LOW", "MEDIUM", "HIGH"], description: "Confidence level" },
        edge: { type: "string" as const, description: "Estimated edge as percentage or description" },
        mispricing_verdict: { type: "string" as const, enum: ["MISPRICED", "FAIR", "GENEROUS"], description: "Whether the current price is mispriced, fair, or generous relative to true probability" },
        trade_type: { type: "string" as const, enum: ["VALUE_BET", "MOMENTUM_SWING", "HEDGE", "AVOID"], description: "Classification of the trade opportunity" },
        entry_price: { type: "number" as const, description: "Recommended entry price as decimal" },
        exit_targets: {
          type: "array" as const,
          items: { type: "object" as const, properties: { price: { type: "number" as const }, condition: { type: "string" as const } }, required: ["price", "condition"] },
          description: "Exit price targets with conditions (e.g. sell at 0.38 if X happens)"
        },
        stop_loss: { type: "string" as const, description: "Hard stop / cut condition with price level" },
        key_catalysts: {
          type: "array" as const,
          items: { type: "string" as const },
          description: "Specific events/dates that will move the price (e.g. 'GW34 Arsenal vs City')"
        },
        reasoning: { type: "string" as const, description: "Full verdict summary — expected value assessment, what the edge is, and final recommendation" },
      },
      required: ["type", "market", "market_id", "confidence", "edge", "mispricing_verdict", "trade_type", "entry_price", "exit_targets", "stop_loss", "key_catalysts", "reasoning"],
    },
  },
  {
    name: "analyze_price_form_correlation" as const,
    description: "Run statistical correlation analysis between a Premier League team's market price movement and their season form (cumulative league points). Computes Pearson correlation, rolling 5-match correlation windows, lead/lag analysis (does form lead price or vice versa), key divergence periods, and regime detection. Use when users ask about correlation, form vs price, leading/lagging indicators, or whether on-pitch results drive market prices.",
    input_schema: {
      type: "object" as const,
      properties: {
        team_name: {
          type: "string" as const,
          description: "Premier League team name (e.g. 'Arsenal', 'Man City', 'Liverpool')"
        },
        market_id: {
          type: "string" as const,
          description: "The Polymarket market ID for this team's outcome (from [ID:xxx] in market data)"
        }
      },
      required: ["team_name", "market_id"]
    }
  },
  {
    name: "compute_expected_value" as const,
    description: "Calculate expected value (EV) for a prediction market position. Takes the current market price (implied probability), your estimated true probability, and stake size. Returns EV per unit, ROI%, edge magnitude, confidence-adjusted EV, and risk assessment. Use this whenever evaluating whether a market position has positive expected value.",
    input_schema: {
      type: "object" as const,
      properties: {
        market_name: { type: "string" as const, description: "Name of the market being evaluated" },
        market_id: { type: "string" as const, description: "Market ID from [ID:xxx]" },
        implied_probability: { type: "number" as const, description: "Current market YES price as decimal (e.g. 0.28 for 28c)" },
        true_probability: { type: "number" as const, description: "Your estimated true probability as decimal (e.g. 0.35)" },
        stake: { type: "number" as const, description: "Proposed stake in USDC" },
        confidence: { type: "number" as const, description: "Confidence in your probability estimate (0-1, e.g. 0.7 for 70% confident)" },
        side: { type: "string" as const, enum: ["YES", "NO"], description: "Which side to bet on" }
      },
      required: ["market_name", "implied_probability", "true_probability", "stake", "side"]
    }
  },
  {
    name: "kelly_criterion" as const,
    description: "Calculate optimal position sizing using the Kelly Criterion. Returns full Kelly fraction, recommended fractional Kelly (quarter and half), max recommended stake as % of bankroll, and risk-of-ruin analysis. Use this to determine how much to allocate to a position given your edge estimate.",
    input_schema: {
      type: "object" as const,
      properties: {
        true_probability: { type: "number" as const, description: "Your estimated true probability (0-1)" },
        market_price: { type: "number" as const, description: "Current market price / implied probability (0-1)" },
        bankroll: { type: "number" as const, description: "Total bankroll in USDC" },
        side: { type: "string" as const, enum: ["YES", "NO"], description: "Betting YES or NO" },
        existing_exposure: { type: "number" as const, description: "Current exposure to correlated positions in USDC (default 0)" }
      },
      required: ["true_probability", "market_price", "bankroll", "side"]
    }
  },
  {
    name: "scan_pl_correlations" as const,
    description: "Scan all Premier League teams in the EPL Winner market for statistical edges. Fetches season points and price data for every PL team with an active market position, computes correlation metrics, and ranks teams by divergence score (where price deviates most from form). Returns a ranked table of opportunities. Use when users want a broad market scan or ask 'where are the edges?'",
    input_schema: {
      type: "object" as const,
      properties: {
        min_volume: { type: "number" as const, description: "Minimum market volume to consider (default 0)" }
      },
      required: []
    }
  },
  {
    name: "get_orderbook_depth" as const,
    description: "Fetch live orderbook and compute market impact for a Polymarket market. Returns: best bid/ask/spread, market buy/sell impact at $500/$1K/$2K (average fill price, worst fill, price impact %, partial fill warnings), top-of-book levels, and an executability verdict. Shows whether quoted prices are actually executable or phantom. Essential before recommending any trade.",
    input_schema: {
      type: "object" as const,
      properties: {
        market_id: { type: "string" as const, description: "The Polymarket market ID to fetch orderbook for" }
      },
      required: ["market_id"]
    }
  },
  {
    name: "project_league_table" as const,
    description: "Run a Monte Carlo simulation of the remaining Premier League season to project final standings probabilities. Uses current standings, remaining fixtures, and form-weighted Poisson model to simulate thousands of possible outcomes. Returns probability distributions for title, top 4, relegation, and each team's expected final points range. Use for season-long market pricing validation.",
    input_schema: {
      type: "object" as const,
      properties: {
        simulations: { type: "number" as const, description: "Number of Monte Carlo simulations to run (default 1000, max 5000)" },
        focus_teams: {
          type: "array" as const,
          items: { type: "string" as const },
          description: "Optional: specific teams to provide detailed projections for"
        }
      },
      required: []
    }
  },
  {
    name: "get_fpl_crowd_signals" as const,
    description: "Compute FPL crowd intelligence signals for all Premier League teams. Based on the Bespoke Research finding that FPL ownership trajectory signals (ownership_slope, transfer_momentum, transfer_acceleration) carry independent predictive information for season-long outcomes (top-4, relegation) that may NOT be priced into futures markets. Returns per-team: ownership_slope (rate of crowd accumulation/dumping over recent GWs — the #1 predictive signal), transfer_momentum (net transfer flow direction), transfer_acceleration (is buying/selling accelerating?), squad_value_trend, and crowd_conviction (how concentrated is ownership in few players vs spread). These signals are most valuable for SEASON-LONG market analysis (top 4, relegation, title), NOT individual match prediction. Research shows FPL crowd captures ~72% of bookmaker skill for matches but adds genuinely independent signal for season arcs.",
    input_schema: {
      type: "object" as const,
      properties: {
        focus_teams: {
          type: "array" as const,
          items: { type: "string" as const },
          description: "Optional: specific teams to focus on. If empty, returns all 20 PL teams."
        },
        lookback_gws: {
          type: "number" as const,
          description: "Number of recent gameweeks to compute slope over (default: 8, range: 3-15)"
        }
      },
      required: []
    }
  },
];

export function findPlayers(bootstrap: any, names: string[]): any[] {
  const { teamMap, posMap } = buildMaps(bootstrap);
  const results: any[] = [];
  for (const name of names) {
    const lower = name.toLowerCase().trim();

    const initialMatch = lower.match(/^([a-z])[\.\s]\s*(.+)$/);
    const hasInitial = initialMatch && initialMatch[1] && initialMatch[2];
    const initial = hasInitial ? initialMatch![1] : "";
    const surname = hasInitial ? initialMatch![2] : "";

    const scored = bootstrap.elements.map((p: any) => {
      const webName = p.web_name.toLowerCase();
      const firstName = (p.first_name || "").toLowerCase();
      const secondName = (p.second_name || "").toLowerCase();
      const fullName = `${firstName} ${secondName}`;
      let score = 0;

      if (webName === lower || fullName === lower) {
        score = 100;
      } else if (hasInitial && secondName === surname && firstName.startsWith(initial)) {
        score = 90;
      } else if (hasInitial && webName === surname && firstName.startsWith(initial)) {
        score = 85;
      } else if (webName === lower.replace(/\./g, "")) {
        score = 80;
      } else if (hasInitial && (secondName.includes(surname) || webName.includes(surname)) && firstName.startsWith(initial)) {
        score = 70;
      } else if (!hasInitial && fullName.includes(lower)) {
        score = 50;
      } else if (!hasInitial && webName.includes(lower)) {
        score = 40;
      } else if (!hasInitial && lower.includes(webName)) {
        score = 30;
      }

      return { player: p, score };
    }).filter((x: any) => x.score > 0);

    scored.sort((a: any, b: any) => b.score - a.score || b.player.total_points - a.player.total_points);

    if (scored.length > 0) {
      const topScore = scored[0].score;
      const bestMatches = scored.filter((x: any) => x.score >= topScore - 10 || (topScore < 60 && x.score > 0));
      const playersToReturn = bestMatches.length > 1 ? bestMatches.slice(0, 5) : bestMatches.slice(0, 1);

      for (const { player: p } of playersToReturn) {
        results.push({
          id: p.id,
          name: p.web_name,
          full_name: `${p.first_name} ${p.second_name}`,
          club: teamMap[p.team],
          position: posMap[p.element_type],
          price: (p.now_cost / 10).toFixed(1),
          form: p.form,
          ppg: p.points_per_game,
          total_points: p.total_points,
          goals: p.goals_scored,
          assists: p.assists,
          clean_sheets: p.clean_sheets,
          minutes: p.minutes,
          xG: p.expected_goals,
          xA: p.expected_assists,
          xGI: p.expected_goal_involvements,
          ownership: `${p.selected_by_percent}%`,
          ict: p.ict_index,
          influence: p.influence,
          creativity: p.creativity,
          threat: p.threat,
          bonus: p.bonus,
          bps: p.bps,
          status: p.status,
          news: p.news || "",
          chance_next: p.chance_of_playing_next_round,
          transfers_in: p.transfers_in_event,
          transfers_out: p.transfers_out_event,
          starts: p.starts,
          event_points: p.event_points,
          _match_note: playersToReturn.length > 1 ? `Multiple matches for "${name}" — pick the one matching the user's context (form, ownership, price etc.)` : undefined,
        });
      }
    }
  }
  return results;
}

function resolveTeams(bootstrap: any, names: string[]): number[] {
  const ids: number[] = [];
  for (const name of names) {
    const lower = name.toLowerCase();
    const team = bootstrap.teams.find((t: any) =>
      t.short_name.toLowerCase() === lower || t.name.toLowerCase().includes(lower)
    );
    if (team) ids.push(team.id);
  }
  return ids;
}

export async function executeScoutTool(toolName: string, input: any): Promise<string> {
  const bootstrap = await getBootstrapData();
  if (!bootstrap) return "FPL API unavailable.";

  const { teamMap, teamFullMap, posMap, elementMap, currentGW, nextGW } = buildMaps(bootstrap);
  const gwId = currentGW?.id || 1;

  switch (toolName) {
    case "get_player_stats": {
      const players = findPlayers(bootstrap, input.player_names || []);
      if (players.length === 0) return `No players found matching: ${(input.player_names || []).join(", ")}`;

      const fixturesRes = await fetchWithTimeout(`${FPL_BASE}/fixtures/`).catch(() => null);
      let fdrData: Record<number, string[]> = {};
      if (fixturesRes?.ok) {
        const allFix = await fixturesRes.json();
        const upcoming = allFix.filter((f: any) => !f.finished).sort((a: any, b: any) => a.event - b.event);
        for (const p of players) {
          const teamId = bootstrap.elements.find((el: any) => el.web_name === p.name)?.team;
          if (teamId) {
            const teamFix = upcoming.filter((f: any) => f.team_h === teamId || f.team_a === teamId).slice(0, 5);
            fdrData[teamId] = teamFix.map((f: any) => {
              const isHome = f.team_h === teamId;
              const opp = isHome ? teamMap[f.team_a] : teamMap[f.team_h];
              const diff = isHome ? f.team_h_difficulty : f.team_a_difficulty;
              return `${opp}(${isHome ? "H" : "A"},FDR${diff})`;
            });
          }
        }
      }

      return players.map(p => {
        const teamId = bootstrap.elements.find((el: any) => el.web_name === p.name)?.team;
        const fixtures = teamId && fdrData[teamId] ? `Next fixtures: ${fdrData[teamId].join(", ")}` : "";
        return `${p.name} (${p.club}, ${p.position}) — £${p.price}m
  Form: ${p.form}, PPG: ${p.ppg}, Pts: ${p.total_points}, Mins: ${p.minutes}
  xG: ${p.xG}, xA: ${p.xA}, xGI: ${p.xGI}
  G: ${p.goals}, A: ${p.assists}, CS: ${p.clean_sheets}, Bon: ${p.bonus}
  Own: ${p.ownership}, ICT: ${p.ict}, BPS: ${p.bps}
  Transfers: +${p.transfers_in} / -${p.transfers_out}
  Status: ${p.status === "a" ? "Available" : `${p.status} — ${p.news}`}${p.chance_next !== null ? `, ${p.chance_next}% chance next GW` : ""}
  ${fixtures}`;
      }).join("\n\n");
    }

    case "get_player_history": {
      const names = input.player_names || [];
      const opponentFilter = input.opponent ? String(input.opponent).toLowerCase() : null;
      const players = findPlayers(bootstrap, names);
      if (players.length === 0) return `No players found matching: ${names.join(", ")}`;

      let opponentTeamIds: number[] = [];
      if (opponentFilter) {
        const teams = bootstrap.teams || [];
        opponentTeamIds = teams
          .filter((t: any) =>
            t.name?.toLowerCase().includes(opponentFilter) ||
            t.short_name?.toLowerCase() === opponentFilter
          )
          .map((t: any) => t.id);
      }

      const results: string[] = [];
      for (const p of players) {
        try {
          const res = await fetchWithTimeout(`${FPL_BASE}/element-summary/${p.id}/`);
          if (!res.ok) continue;
          const data = await res.json();

          const sections: string[] = [];
          sections.push(`${p.name} (${p.club}, ${p.position})`);

          const pastSeasons = data.history_past || [];
          if (pastSeasons.length > 0) {
            sections.push(`\n  PAST SEASONS:`);
            for (const s of pastSeasons) {
              const cost = s.start_cost ? `£${(s.start_cost / 10).toFixed(1)}m` : "";
              sections.push(`  ${s.season_name}: ${s.total_points}pts, ${s.minutes}min, ${s.goals_scored}G, ${s.assists}A, xG:${parseFloat(s.expected_goals || "0").toFixed(1)}, xA:${parseFloat(s.expected_assists || "0").toFixed(1)}${s.clean_sheets ? `, ${s.clean_sheets}CS` : ""} ${cost}`);
            }
          }

          let gwHistory = data.history || [];

          if (opponentTeamIds.length > 0) {
            const vsHistory = gwHistory.filter((h: any) => opponentTeamIds.includes(h.opponent_team));
            if (vsHistory.length > 0) {
              const oppName = opponentFilter!.toUpperCase();
              const totalPts = vsHistory.reduce((s: number, h: any) => s + h.total_points, 0);
              const totalGoals = vsHistory.reduce((s: number, h: any) => s + h.goals_scored, 0);
              const totalAssists = vsHistory.reduce((s: number, h: any) => s + h.assists, 0);
              const totalMins = vsHistory.reduce((s: number, h: any) => s + h.minutes, 0);
              const homeGames = vsHistory.filter((h: any) => h.was_home);
              const awayGames = vsHistory.filter((h: any) => !h.was_home);
              const homePts = homeGames.reduce((s: number, h: any) => s + h.total_points, 0);
              const awayPts = awayGames.reduce((s: number, h: any) => s + h.total_points, 0);
              const avgPts = (totalPts / vsHistory.length).toFixed(1);
              const totalXg = vsHistory.reduce((s: number, h: any) => s + parseFloat(h.expected_goals || "0"), 0);
              const totalXa = vsHistory.reduce((s: number, h: any) => s + parseFloat(h.expected_assists || "0"), 0);

              sections.push(`\n  VS ${oppName} THIS SEASON (${vsHistory.length} appearances):`);
              sections.push(`  Aggregate: ${totalPts}pts, ${totalGoals}G, ${totalAssists}A, xG:${totalXg.toFixed(2)}, xA:${totalXa.toFixed(2)}, ${totalMins}min`);
              sections.push(`  Avg: ${avgPts}pts/game`);
              if (homeGames.length > 0) sections.push(`  Home (${homeGames.length}): ${homePts}pts, avg ${(homePts / homeGames.length).toFixed(1)}`);
              if (awayGames.length > 0) sections.push(`  Away (${awayGames.length}): ${awayPts}pts, avg ${(awayPts / awayGames.length).toFixed(1)}`);
              sections.push(`  Games:`);
              for (const h of vsHistory) {
                sections.push(`    GW${h.round}: ${h.total_points}pts, ${h.minutes}min${h.goals_scored ? `, ${h.goals_scored}G` : ""}${h.assists ? `, ${h.assists}A` : ""}${h.bonus ? `, ${h.bonus}bon` : ""} (${h.was_home ? "H" : "A"}) [${h.team_h_score}-${h.team_a_score}]`);
              }
            } else {
              sections.push(`\n  VS ${opponentFilter!.toUpperCase()} THIS SEASON: No appearances found`);
            }

            if (isApiFootballEnabled()) {
              try {
                const searchName = p.web_name && p.first_name ? `${p.first_name} ${p.web_name}` : p.name;
                console.log(`[scout-tools] API-Football lookup: "${searchName}" vs "${opponentFilter}"`);
                const historicalData = await getPlayerVsOpponent(searchName, opponentFilter!, 4);
                if (historicalData && historicalData.stats.length > 0) {
                  sections.push(`\n  ${formatPlayerVsOpponent(historicalData)}`);
                } else {
                  console.log(`[scout-tools] API-Football: no historical data found for "${searchName}" vs "${opponentFilter}"`);
                }
              } catch (e) {
                console.error("[scout-tools] API-Football error:", (e as Error).message);
              }
            }

            sections.push(`\n  FULL SEASON (${gwHistory.length} GWs):`);
          } else {
            sections.push(`\n  CURRENT SEASON:`);
          }

          const historyLines = gwHistory.map((h: any) =>
            `  GW${h.round}: ${h.total_points}pts, ${h.minutes}min${h.goals_scored ? `, ${h.goals_scored}G` : ""}${h.assists ? `, ${h.assists}A` : ""}${h.clean_sheets ? `, CS` : ""}${h.bonus ? `, ${h.bonus}bon` : ""} vs ${teamMap[h.opponent_team] || "?"}(${h.was_home ? "H" : "A"})`
          );
          sections.push(historyLines.join("\n"));

          results.push(sections.join("\n"));
        } catch (e) { console.error("[scout-tools] Tool error:", (e as Error).message); }
      }
      return results.join("\n\n") || "No history data available.";
    }

    case "get_fixture_difficulty": {
      const teamIds = resolveTeams(bootstrap, input.team_names || []);
      if (teamIds.length === 0) return `No teams found matching: ${(input.team_names || []).join(", ")}`;

      const fixturesRes = await fetchWithTimeout(`${FPL_BASE}/fixtures/`);
      if (!fixturesRes.ok) return "Could not fetch fixtures.";
      const allFix = await fixturesRes.json();
      const upcoming = allFix.filter((f: any) => !f.finished).sort((a: any, b: any) => a.event - b.event);

      const maxFix = input.max_fixtures === 0 ? 999 : (input.max_fixtures || 6);

      const results: string[] = [];
      for (const tid of teamIds) {
        const teamFix = upcoming.filter((f: any) => f.team_h === tid || f.team_a === tid).slice(0, maxFix);
        const lines = teamFix.map((f: any) => {
          const isHome = f.team_h === tid;
          const opp = isHome ? teamFullMap[f.team_a] : teamFullMap[f.team_h];
          const diff = isHome ? f.team_h_difficulty : f.team_a_difficulty;
          return `GW${f.event}: ${opp} (${isHome ? "H" : "A"}) — FDR ${diff}`;
        });

        const gwCounts: Record<number, number> = {};
        for (const f of teamFix) {
          gwCounts[f.event] = (gwCounts[f.event] || 0) + 1;
        }
        const dgwGWs = Object.entries(gwCounts).filter(([, c]) => c >= 2).map(([gw]) => `GW${gw}`);
        const dgwNote = dgwGWs.length > 0 ? ` [DGW: ${dgwGWs.join(", ")}]` : "";

        results.push(`${teamFullMap[tid]} (${teamMap[tid]})${dgwNote}:\n  ${lines.join("\n  ")}`);
      }
      return results.join("\n\n");
    }

    case "get_user_team": {
      const teamId = input.team_id;
      if (!teamId) return "No team ID provided.";

      const [entryRes, historyRes, transfersRes] = await Promise.all([
        fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/`).catch(() => null),
        fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/history/`).catch(() => null),
        fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/transfers/`).catch(() => null),
      ]);

      const sections: string[] = [];

      if (entryRes?.ok) {
        const e = await entryRes.json();
        sections.push(`Manager: ${e.player_first_name} ${e.player_last_name} — "${e.name}"
Overall Rank: ${e.summary_overall_rank?.toLocaleString() || "N/A"}, Points: ${e.summary_overall_points || 0}
GW Points: ${e.summary_event_points || 0}
Team Value: £${((e.last_deadline_value || 0) / 10).toFixed(1)}m, Bank: £${((e.last_deadline_bank || 0) / 10).toFixed(1)}m`);
      }

      let chips: any[] = [];
      if (historyRes?.ok) {
        const history = await historyRes.json();
        chips = history.chips || [];
      }

      const fhUsedThisGW = chips.some((c: any) => c.name === "freehit" && c.event === gwId);
      let picksGW = gwId;
      let fhWarning = "";

      if (fhUsedThisGW && gwId > 1) {
        picksGW = gwId - 1;
        fhWarning = `⚠ FREE HIT was active in GW${gwId}. The squad shown below is from GW${picksGW} (pre-FH), which is the ACTUAL underlying squad that reverts for GW${gwId + 1}. The FH team is temporary and irrelevant for future planning.`;
      }

      const picksRes = await fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/event/${picksGW}/picks/`).catch(() => null);

      if (fhWarning) {
        sections.push(fhWarning);
      }

      if (picksRes?.ok) {
        const picks = await picksRes.json();
        const lineup = picks.picks || [];
        const starters = lineup.filter((p: any) => p.position <= 11);
        const bench = lineup.filter((p: any) => p.position > 11);

        const formatPick = (pick: any) => {
          const el = elementMap[pick.element];
          if (!el) return `Unknown (ID: ${pick.element})`;
          const cap = pick.is_captain ? " (C)" : pick.is_vice_captain ? " (VC)" : "";
          const currentPrice = (el.now_cost / 10).toFixed(1);
          const sellPrice = pick.selling_price ? (pick.selling_price / 10).toFixed(1) : currentPrice;
          const purchasePrice = pick.purchase_price ? (pick.purchase_price / 10).toFixed(1) : currentPrice;
          const priceInfo = pick.selling_price ? `Buy: £${purchasePrice}m, Sell: £${sellPrice}m, Current: £${currentPrice}m` : `£${currentPrice}m`;
          return `${el.web_name} (${teamMap[el.team]}, ${posMap[el.element_type]}) — ${priceInfo}, Form: ${el.form}, Pts: ${el.total_points}${cap}`;
        };

        const totalSellValue = lineup.reduce((sum: number, pick: any) => {
          return sum + (pick.selling_price || elementMap[pick.element]?.now_cost || 0);
        }, 0);

        const gwLabel = fhUsedThisGW ? `GW${picksGW} (pre-FH underlying squad)` : `GW${gwId}`;
        sections.push(`Starting XI (${gwLabel}):\n${starters.map(formatPick).join("\n")}\n\nBench:\n${bench.map(formatPick).join("\n")}\n\nChip Active This GW: ${fhUsedThisGW ? `Free Hit (GW${gwId})` : picks.active_chip || "None"}\n\nTotal Squad Sell Value: £${(totalSellValue / 10).toFixed(1)}m (this is what you'd get if you sold everyone — NOT the same as current market value)`);

        const clubCount: Record<string, string[]> = {};
        const posCount: Record<string, number> = { GKP: 0, DEF: 0, MID: 0, FWD: 0 };
        for (const pick of lineup) {
          const el = elementMap[pick.element];
          if (!el) continue;
          const club = teamMap[el.team] || "???";
          const pos = posMap[el.element_type] || "???";
          if (!clubCount[club]) clubCount[club] = [];
          clubCount[club].push(`${el.web_name} (${pos})`);
          if (posCount[pos] !== undefined) posCount[pos]++;
        }

        const clubLines = Object.entries(clubCount)
          .sort((a, b) => b[1].length - a[1].length)
          .map(([club, players]) => `${club}: ${players.length}/3 — ${players.join(", ")}${players.length >= 3 ? " [FULL]" : ""}`);
        const lockedClubs = Object.entries(clubCount).filter(([, p]) => p.length >= 3).map(([c]) => c);

        sections.push(`Squad Validation:\nClub Counts: ${clubLines.join("; ")}\nPositions: GKP:${posCount.GKP} DEF:${posCount.DEF} MID:${posCount.MID} FWD:${posCount.FWD}${lockedClubs.length > 0 ? `\nBLOCKED CLUBS (3/3 — cannot add): ${lockedClubs.join(", ")}` : ""}`);
      }

      if (transfersRes?.ok) {
        const transfers = await transfersRes.json();
        const recent = (transfers as any[]).slice(0, 10);
        if (recent.length > 0) {
          sections.push(`Recent Transfers:\n${recent.map((t: any) => {
            const pIn = elementMap[t.element_in];
            const pOut = elementMap[t.element_out];
            return `GW${t.event}: OUT ${pOut?.web_name || "?"} (£${(t.element_out_cost / 10).toFixed(1)}m) → IN ${pIn?.web_name || "?"} (£${(t.element_in_cost / 10).toFixed(1)}m)`;
          }).join("\n")}`);
        }
      }

      const allChips = ["wildcard", "freehit", "bboost", "3xc"];
      const used = chips.map((c: any) => `${c.name} (GW${c.event})`);
      const remaining = allChips.filter(ch => !chips.some((c: any) => c.name === ch));
      sections.push(`Chips Used: ${used.length > 0 ? used.join(", ") : "None"}\nChips Available: ${remaining.length > 0 ? remaining.join(", ") : "All used"}`);

      return sections.join("\n\n") || "Could not fetch team data.";
    }

    case "get_mini_league": {
      const teamId = input.team_id;
      if (!teamId) return "No team ID provided.";

      const entryRes = await fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/`).catch(() => null);
      if (!entryRes?.ok) return "Could not fetch team data.";
      const entryData = await entryRes.json();

      const classicLeagues = (entryData?.leagues?.classic || []).filter((l: any) => l.id > 300);
      if (classicLeagues.length === 0) return "No private mini-leagues found.";

      const targetLeagues = input.league_name
        ? classicLeagues.filter((l: any) => l.name.toLowerCase().includes(input.league_name.toLowerCase()))
        : classicLeagues;

      if (targetLeagues.length === 0) return `No league found matching "${input.league_name}". Available: ${classicLeagues.map((l: any) => l.name).join(", ")}`;

      const sections: string[] = [];
      for (const league of targetLeagues.slice(0, 3)) {
        const standingsRes = await fetchWithTimeout(`${FPL_BASE}/leagues-classic/${league.id}/standings/`).catch(() => null);
        if (!standingsRes?.ok) continue;
        const standingsData = await standingsRes.json();
        const results = standingsData.standings?.results || [];
        const userEntry = results.find((r: any) => r.entry === teamId);

        const lines = results.slice(0, 20).map((r: any) => {
          const isUser = r.entry === teamId;
          return `${isUser ? ">>> " : ""}#${r.rank} ${r.player_name} (${r.entry_name}) — ${r.total}pts, GW: ${r.event_total}pts${isUser ? " <<< YOU" : ""}`;
        });

        sections.push(`"${league.name}" (Your rank: #${userEntry?.rank || league.entry_rank || "?"}, ${results.length} members)\n${lines.join("\n")}`);

        const rivals = results.filter((r: any) => r.entry !== teamId).slice(0, 10);
        const rivalLines: string[] = [];
        for (const rival of rivals) {
          try {
            const rRes = await fetchWithTimeout(`${FPL_BASE}/entry/${rival.entry}/event/${gwId}/picks/`);
            if (!rRes.ok) continue;
            const rPicks = await rRes.json();
            const xi = (rPicks.picks || []).filter((p: any) => p.position <= 11).map((p: any) => {
              const el = elementMap[p.element];
              const cap = p.is_captain ? "(C)" : "";
              return el ? `${el.web_name}${cap}` : "?";
            });
            const gap = rival.total - (userEntry?.total || 0);
            const gapStr = gap > 0 ? `+${gap}pts ahead` : gap < 0 ? `${Math.abs(gap)}pts behind` : "tied";
            rivalLines.push(`#${rival.rank} ${rival.player_name} (${gapStr}): ${xi.join(", ")}`);
          } catch (e) { console.error("[scout-tools] Tool error:", (e as Error).message); }
        }
        if (rivalLines.length > 0) {
          sections.push(`Rival Squads:\n${rivalLines.join("\n")}`);
        }
      }
      return sections.join("\n\n");
    }

    case "get_injury_news": {
      const flagged = bootstrap.elements
        .filter((p: any) => p.status !== "a" && p.minutes > 0)
        .sort((a: any, b: any) => b.total_points - a.total_points);

      const filtered = input.team_filter
        ? flagged.filter((p: any) => teamMap[p.team]?.toLowerCase() === input.team_filter.toLowerCase())
        : flagged;

      return filtered.slice(0, 40).map((p: any) =>
        `${p.web_name} (${teamMap[p.team]}, ${posMap[p.element_type]}) — Status: ${p.status}, ${p.news || "No details"}${p.chance_of_playing_next_round !== null ? `, ${p.chance_of_playing_next_round}% next GW` : ""}`
      ).join("\n") || "No flagged players found.";
    }

    case "get_ownership_eo": {
      if (input.player_names && input.player_names.length > 0) {
        const players = findPlayers(bootstrap, input.player_names);
        return players.map(p =>
          `${p.name} (${p.club}) — Own: ${p.ownership}, Transfers: +${p.transfers_in}/-${p.transfers_out}, Form: ${p.form}`
        ).join("\n") || "No players found.";
      }
      const topN = input.top_n || 20;
      const sorted = [...bootstrap.elements]
        .sort((a: any, b: any) => parseFloat(b.selected_by_percent) - parseFloat(a.selected_by_percent))
        .slice(0, topN);
      return sorted.map((p: any) =>
        `${p.web_name} (${teamMap[p.team]}, ${posMap[p.element_type]}) — Own: ${p.selected_by_percent}%, +${p.transfers_in_event}/-${p.transfers_out_event}, Pts: ${p.total_points}`
      ).join("\n");
    }

    case "compare_players": {
      const players = findPlayers(bootstrap, input.player_names || []);
      if (players.length < 2) return `Need at least 2 players to compare. Found: ${players.map((p: any) => p.name).join(", ")}`;

      const fixturesRes = await fetchWithTimeout(`${FPL_BASE}/fixtures/`).catch(() => null);
      let fdrData: Record<number, string[]> = {};
      if (fixturesRes?.ok) {
        const allFix = await fixturesRes.json();
        const upcoming = allFix.filter((f: any) => !f.finished).sort((a: any, b: any) => a.event - b.event);
        for (const p of players) {
          const tid = bootstrap.elements.find((el: any) => el.web_name === p.name)?.team;
          if (tid) {
            fdrData[tid] = upcoming.filter((f: any) => f.team_h === tid || f.team_a === tid).slice(0, 5).map((f: any) => {
              const isHome = f.team_h === tid;
              return `${isHome ? teamMap[f.team_a] : teamMap[f.team_h]}(${isHome ? "H" : "A"})`;
            });
          }
        }
      }

      const header = `COMPARISON: ${players.map(p => p.name).join(" vs ")}`;
      const rows = [
        ["Metric", ...players.map(p => p.name)],
        ["Club", ...players.map(p => p.club)],
        ["Position", ...players.map(p => p.position)],
        ["Price", ...players.map(p => `£${p.price}m`)],
        ["Form", ...players.map(p => p.form)],
        ["PPG", ...players.map(p => p.ppg)],
        ["Total Pts", ...players.map(p => String(p.total_points))],
        ["xGI", ...players.map(p => p.xGI)],
        ["xG", ...players.map(p => p.xG)],
        ["xA", ...players.map(p => p.xA)],
        ["Goals", ...players.map(p => String(p.goals))],
        ["Assists", ...players.map(p => String(p.assists))],
        ["Ownership", ...players.map(p => p.ownership)],
        ["ICT", ...players.map(p => p.ict)],
        ["Bonus", ...players.map(p => String(p.bonus))],
        ["Minutes", ...players.map(p => String(p.minutes))],
        ["Fixtures", ...players.map(p => {
          const tid = bootstrap.elements.find((el: any) => el.web_name === p.name)?.team;
          return tid && fdrData[tid] ? fdrData[tid].join(", ") : "N/A";
        })],
      ];

      return `${header}\n\n${rows.map(r => r.join(" | ")).join("\n")}`;
    }

    case "get_standings_results": {
      const fixturesRes = await fetchWithTimeout(`${FPL_BASE}/fixtures/`);
      if (!fixturesRes.ok) return "Could not fetch fixtures.";
      const allFixtures = await fixturesRes.json();
      const finished = allFixtures.filter((f: any) => f.finished && f.team_h_score !== null);

      const table: Record<number, { played: number; won: number; drawn: number; lost: number; gf: number; ga: number; pts: number }> = {};
      for (const t of bootstrap.teams) table[t.id] = { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, pts: 0 };

      for (const f of finished) {
        const h = f.team_h, a = f.team_a, hg = f.team_h_score, ag = f.team_a_score;
        if (!table[h] || !table[a]) continue;
        table[h].played++; table[a].played++;
        table[h].gf += hg; table[h].ga += ag; table[a].gf += ag; table[a].ga += hg;
        if (hg > ag) { table[h].won++; table[h].pts += 3; table[a].lost++; }
        else if (hg < ag) { table[a].won++; table[a].pts += 3; table[h].lost++; }
        else { table[h].drawn++; table[a].drawn++; table[h].pts++; table[a].pts++; }
      }

      const standings = Object.entries(table)
        .map(([id, s]) => ({ name: teamFullMap[Number(id)] || "?", short: teamMap[Number(id)] || "?", ...s, gd: s.gf - s.ga }))
        .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf);

      const recent = finished.sort((a: any, b: any) => b.event - a.event).slice(0, 10)
        .map((f: any) => `GW${f.event}: ${teamMap[f.team_h]} ${f.team_h_score}-${f.team_a_score} ${teamMap[f.team_a]}`);

      return `PL Standings (GW${gwId}):\n${standings.map((t, i) => `${i + 1}. ${t.name} — P:${t.played} W:${t.won} D:${t.drawn} L:${t.lost} GF:${t.gf} GA:${t.ga} GD:${t.gd > 0 ? "+" : ""}${t.gd} Pts:${t.pts}`).join("\n")}\n\nRecent Results:\n${recent.join("\n")}`;
    }

    case "get_gw_projections": {
      try {
        const sims = await fetchSimulations();
        const topN = input.top_n || 30;
        const projs = sims.player_projections.slice(0, topN);
        return `GW${sims.gameweek} Projections (Top ${topN}):\n${projs.map((p: any) =>
          `${p.name} (${p.team_short}, ${p.position}) — GW: ${p.projected_pts}pts, 3GW: ${p.projected_3gw}pts, Fix: ${p.fixtures_3gw.join(", ")}`
        ).join("\n")}`;
      } catch {
        return "Projections unavailable.";
      }
    }

    case "get_prediction_markets": {
      try {
        const markets = await fetchPolymarketSports();
        const filtered = input.search
          ? markets.filter((m: any) => {
              const s = input.search.toLowerCase();
              return (m.name || "").toLowerCase().includes(s) || (m.event_title || "").toLowerCase().includes(s);
            })
          : markets;

        const relevant = filtered.filter((m: any) => m.yes_price > 0.5).sort((a: any, b: any) => b.volume - a.volume).slice(0, 30);
        return relevant.map((m: any) => {
          const chg = m.change_pct ? (parseFloat(String(m.change_pct)) > 0 ? `+${m.change_pct}` : `${m.change_pct}`) : "0%";
          return `[ID:${m.id}] ${m.name} — YES: ${Number(m.yes_price).toFixed(1)}%, NO: ${Number(m.no_price).toFixed(1)}%, Vol: $${(m.volume || 0).toLocaleString()}, Chg: ${chg}`;
        }).join("\n") || "No markets found.";
      } catch {
        return "Markets unavailable.";
      }
    }

    case "get_transfer_suggestions": {
      const posId: Record<string, number> = { GKP: 1, DEF: 2, MID: 3, FWD: 4 };
      const pid = posId[input.position] || 0;
      const maxPrice = input.max_price || 99;
      const excludeTeams = (input.exclude_teams || []).map((t: string) => t.toLowerCase());

      const candidates = bootstrap.elements
        .filter((p: any) => {
          if (pid && p.element_type !== pid) return false;
          if (p.status !== "a") return false;
          if ((p.now_cost / 10) > maxPrice) return false;
          if (excludeTeams.includes(teamMap[p.team]?.toLowerCase())) return false;
          return p.minutes > 0;
        })
        .sort((a: any, b: any) => parseFloat(b.form) - parseFloat(a.form))
        .slice(0, 20);

      return candidates.map((p: any) =>
        `${p.web_name} (${teamMap[p.team]}, ${posMap[p.element_type]}) — £${(p.now_cost / 10).toFixed(1)}m, Form: ${p.form}, PPG: ${p.points_per_game}, Own: ${p.selected_by_percent}%, Pts: ${p.total_points}, xGI: ${p.expected_goal_involvements}`
      ).join("\n") || "No candidates found.";
    }

    case "get_dgw_bgw_intel": {
      const fixturesRes = await fetchWithTimeout(`${FPL_BASE}/fixtures/`);
      if (!fixturesRes.ok) return "Could not fetch fixtures.";
      const allFix = await fixturesRes.json();

      const upcomingGWs = bootstrap.events.filter((e: any) => !e.finished).sort((a: any, b: any) => a.id - b.id).slice(0, 6);
      const sections: string[] = [];

      for (const gw of upcomingGWs) {
        const gwFix = allFix.filter((f: any) => f.event === gw.id);
        const teamFixCount: Record<number, { count: number; opponents: string[] }> = {};
        for (const t of bootstrap.teams) teamFixCount[t.id] = { count: 0, opponents: [] };

        for (const f of gwFix) {
          teamFixCount[f.team_h].count++;
          teamFixCount[f.team_h].opponents.push(`${teamMap[f.team_a]} (H)`);
          teamFixCount[f.team_a].count++;
          teamFixCount[f.team_a].opponents.push(`${teamMap[f.team_h]} (A)`);
        }

        const dgwTeams = Object.entries(teamFixCount).filter(([, v]) => v.count >= 2).map(([id, v]) => `${teamFullMap[Number(id)]} — ${v.count} fixtures: ${v.opponents.join(", ")}`);
        const bgwTeams = Object.entries(teamFixCount).filter(([, v]) => v.count === 0).map(([id]) => teamFullMap[Number(id)]);

        const allTeamsHaveZero = Object.values(teamFixCount).every(v => v.count === 0);
        const fixturesNotAnnounced = gwFix.length === 0;

        let gwType = "SGW";
        if (fixturesNotAnnounced || allTeamsHaveZero) gwType = "FIXTURES NOT YET ANNOUNCED";
        else if (dgwTeams.length > 0 && bgwTeams.length > 0) gwType = "MIXED (DGW+BGW)";
        else if (dgwTeams.length > 0) gwType = "DGW";
        else if (bgwTeams.length > 0) gwType = "BGW";

        const deadline = new Date(gw.deadline_time).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
        let section = `GW${gw.id} ${gw.is_current ? "(CURRENT)" : gw.is_next ? "(NEXT)" : ""} — ${gwType} | Deadline: ${deadline} | ${gwFix.length} fixtures`;
        if (fixturesNotAnnounced) {
          section += `\n⚠ NO FIXTURES LISTED — this means fixtures have NOT been announced yet, NOT that it is a confirmed blank gameweek. Do NOT treat this as a BGW.`;
        } else {
          if (dgwTeams.length > 0) section += `\nDGW Teams: ${dgwTeams.join("; ")}`;
          if (bgwTeams.length > 0) section += `\nBGW Teams (confirmed): ${bgwTeams.join(", ")}`;
        }
        sections.push(section);
      }
      return sections.join("\n\n");
    }

    case "predict_rival_transfers": {
      const teamId = input.team_id;
      if (!teamId) return "No team ID provided.";

      const entryRes = await fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/`).catch(() => null);
      if (!entryRes?.ok) return "Could not fetch team data.";
      const entryData = await entryRes.json();
      const classicLeagues = (entryData?.leagues?.classic || []).filter((l: any) => l.id > 300);

      const targetLeagues = input.league_name
        ? classicLeagues.filter((l: any) => l.name.toLowerCase().includes(input.league_name.toLowerCase()))
        : classicLeagues.slice(0, 2);

      const results: string[] = [];
      for (const league of targetLeagues) {
        const standingsRes = await fetchWithTimeout(`${FPL_BASE}/leagues-classic/${league.id}/standings/`).catch(() => null);
        if (!standingsRes?.ok) continue;
        const data = await standingsRes.json();
        const rivals = (data.standings?.results || []).filter((r: any) => r.entry !== teamId).slice(0, 5);

        for (const rival of rivals) {
          try {
            const [picksRes, histRes] = await Promise.all([
              fetchWithTimeout(`${FPL_BASE}/entry/${rival.entry}/event/${gwId}/picks/`),
              fetchWithTimeout(`${FPL_BASE}/entry/${rival.entry}/history/`),
            ]);
            if (!picksRes.ok) continue;
            const picks = await picksRes.json();
            const squad = (picks.picks || []).map((p: any) => elementMap[p.element]).filter(Boolean);

            const injured = squad.filter((p: any) => p.status !== "a");
            const lowForm = squad.filter((p: any) => parseFloat(p.form) < 3.0 && p.minutes > 200).sort((a: any, b: any) => parseFloat(a.form) - parseFloat(b.form));

            let transferBudget = "Unknown";
            if (histRes.ok) {
              const hist = await histRes.json();
              const totalHits = (hist.current || []).reduce((s: number, e: any) => s + (e.event_transfers_cost || 0), 0);
              transferBudget = `${totalHits} pts in hits this season`;
            }

            const predictions: string[] = [];
            if (injured.length > 0) {
              predictions.push(`Likely OUT: ${injured.map((p: any) => `${p.web_name} (${p.status}, ${p.news || "flagged"})`).join(", ")}`);
            }
            if (lowForm.length > 0) {
              predictions.push(`Vulnerable (low form): ${lowForm.slice(0, 3).map((p: any) => `${p.web_name} (form: ${p.form})`).join(", ")}`);
            }

            results.push(`#${rival.rank} ${rival.player_name} (${rival.total}pts, Hit profile: ${transferBudget}):\n  ${predictions.join("\n  ") || "No obvious transfer signals"}`);
          } catch (e) { console.error("[scout-tools] Tool error:", (e as Error).message); }
        }
      }
      return results.length > 0 ? `Rival Transfer Predictions:\n\n${results.join("\n\n")}` : "Could not analyze rival transfers.";
    }

    case "get_chip_tracker": {
      const teamId = input.team_id;
      if (!teamId) return "No team ID provided.";

      const entryRes = await fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/`).catch(() => null);
      if (!entryRes?.ok) return "Could not fetch team data.";
      const entryData = await entryRes.json();
      const classicLeagues = (entryData?.leagues?.classic || []).filter((l: any) => l.id > 300);

      const results: string[] = [];
      for (const league of classicLeagues.slice(0, 2)) {
        const standingsRes = await fetchWithTimeout(`${FPL_BASE}/leagues-classic/${league.id}/standings/`).catch(() => null);
        if (!standingsRes?.ok) continue;
        const data = await standingsRes.json();
        const members = (data.standings?.results || []).slice(0, 15);

        const chipLines: string[] = [];
        for (const member of members) {
          try {
            const histRes = await fetchWithTimeout(`${FPL_BASE}/entry/${member.entry}/history/`);
            if (!histRes.ok) continue;
            const hist = await histRes.json();
            const chips = hist.chips || [];
            const allChips = ["wildcard", "freehit", "bboost", "3xc"];
            const used = chips.map((c: any) => `${c.name}(GW${c.event})`);
            const remaining = allChips.filter(ch => !chips.some((c: any) => c.name === ch));
            const isUser = member.entry === teamId;
            chipLines.push(`${isUser ? ">>> " : ""}#${member.rank} ${member.player_name} — Used: ${used.length > 0 ? used.join(", ") : "none"} | Available: ${remaining.join(", ")}${isUser ? " <<< YOU" : ""}`);
          } catch (e) { console.error("[scout-tools] Tool error:", (e as Error).message); }
        }

        results.push(`"${league.name}" Chip Tracker:\n${chipLines.join("\n")}`);
      }
      return results.join("\n\n") || "Could not fetch chip data.";
    }

    case "get_effective_ownership": {
      const teamId = input.team_id;
      if (!teamId) return "No team ID provided.";

      const entryRes = await fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/`).catch(() => null);
      if (!entryRes?.ok) return "Could not fetch team data.";
      const entryData = await entryRes.json();
      const classicLeagues = (entryData?.leagues?.classic || []).filter((l: any) => l.id > 300);

      const targetLeagues = input.league_name
        ? classicLeagues.filter((l: any) => l.name.toLowerCase().includes(input.league_name.toLowerCase()))
        : classicLeagues.slice(0, 2);

      const results: string[] = [];
      for (const league of targetLeagues) {
        const standingsRes = await fetchWithTimeout(`${FPL_BASE}/leagues-classic/${league.id}/standings/`).catch(() => null);
        if (!standingsRes?.ok) continue;
        const data = await standingsRes.json();
        const members = (data.standings?.results || []).slice(0, 20);

        const playerOwnership: Record<number, { count: number; captained: number; name: string; club: string; pos: string }> = {};
        const totalManagers = members.length;

        for (const member of members) {
          try {
            const picksRes = await fetchWithTimeout(`${FPL_BASE}/entry/${member.entry}/event/${gwId}/picks/`);
            if (!picksRes.ok) continue;
            const picks = await picksRes.json();
            for (const pick of (picks.picks || []).filter((p: any) => p.position <= 11)) {
              const el = elementMap[pick.element];
              if (!el) continue;
              if (!playerOwnership[pick.element]) {
                playerOwnership[pick.element] = { count: 0, captained: 0, name: el.web_name, club: teamMap[el.team], pos: posMap[el.element_type] };
              }
              playerOwnership[pick.element].count++;
              if (pick.is_captain) playerOwnership[pick.element].captained++;
            }
          } catch (e) { console.error("[scout-tools] Tool error:", (e as Error).message); }
        }

        const sorted = Object.values(playerOwnership)
          .sort((a, b) => b.count - a.count)
          .slice(0, 20);

        const lines = sorted.map(p => {
          const eo = ((p.count / totalManagers) * 100 + (p.captained / totalManagers) * 100).toFixed(1);
          return `${p.name} (${p.club}, ${p.pos}) — EO: ${eo}%, Owned: ${p.count}/${totalManagers} (${((p.count / totalManagers) * 100).toFixed(0)}%), Cap: ${p.captained}`;
        });

        results.push(`"${league.name}" Effective Ownership (${totalManagers} managers):\n${lines.join("\n")}`);
      }
      return results.join("\n\n") || "Could not calculate EO.";
    }

    case "compute_expected_value": {
      const { market_name, implied_probability, true_probability, stake, confidence = 0.7, side } = input;
      const isBuyYes = side === "YES";
      const p = true_probability;
      const marketP = isBuyYes ? implied_probability : 1 - implied_probability;
      const payout = stake / marketP;
      const profit = payout - stake;
      const ev = p * profit - (1 - p) * stake;
      const roi = (ev / stake) * 100;
      const edge = p - marketP;
      const confAdjP = 0.5 + (p - 0.5) * confidence;
      const confAdjEv = confAdjP * profit - (1 - confAdjP) * stake;
      const variance = p * (profit ** 2) + (1 - p) * (stake ** 2) - ev ** 2;
      const stdDev = Math.sqrt(Math.max(variance, 0));
      const sharpe = stdDev > 0 ? ev / stdDev : 0;
      const breakeven = marketP;

      const sections: string[] = [];
      sections.push(`=== EXPECTED VALUE ANALYSIS: ${market_name || "Market"} ===`);
      sections.push(`Side: ${side} | Market Price: ${(marketP * 100).toFixed(1)}c | True Prob: ${(p * 100).toFixed(1)}%`);
      sections.push(`\n— EDGE —`);
      sections.push(`Raw Edge: ${(edge * 100).toFixed(2)}pp (${edge > 0 ? "POSITIVE" : "NEGATIVE"})`);
      sections.push(`Break-even Probability: ${(breakeven * 100).toFixed(1)}%`);
      sections.push(`\n— EXPECTED VALUE —`);
      sections.push(`EV per $${stake} stake: $${ev.toFixed(2)} (${ev > 0 ? "+" : ""}${roi.toFixed(1)}% ROI)`);
      sections.push(`Potential Profit: $${profit.toFixed(2)} | Potential Loss: $${stake.toFixed(2)}`);
      sections.push(`Payout if win: $${payout.toFixed(2)} (${(1 / marketP).toFixed(2)}x)`);
      sections.push(`\n— CONFIDENCE-ADJUSTED —`);
      sections.push(`Confidence: ${(confidence * 100).toFixed(0)}%`);
      sections.push(`Adjusted True Prob: ${(confAdjP * 100).toFixed(1)}%`);
      sections.push(`Adjusted EV: $${confAdjEv.toFixed(2)} (${confAdjEv > 0 ? "+" : ""}${((confAdjEv / stake) * 100).toFixed(1)}% ROI)`);
      sections.push(`\n— RISK METRICS —`);
      sections.push(`Standard Deviation: $${stdDev.toFixed(2)}`);
      sections.push(`Sharpe-like Ratio: ${sharpe.toFixed(3)}`);
      sections.push(`\n— VERDICT —`);
      if (confAdjEv > 0 && edge > 0.03) sections.push(`POSITIVE EV — Edge is statistically meaningful (${(edge * 100).toFixed(1)}pp). Proceed with Kelly sizing.`);
      else if (confAdjEv > 0) sections.push(`MARGINAL EV — Small positive edge (${(edge * 100).toFixed(1)}pp). Consider if transaction costs and slippage erode the edge.`);
      else sections.push(`NEGATIVE EV — Do not take this position. Edge is insufficient after confidence adjustment.`);

      return sections.join("\n");
    }

    case "kelly_criterion": {
      const { true_probability, market_price, bankroll, side, existing_exposure = 0 } = input;
      const isBuyYes = side === "YES";
      const p = true_probability;
      const q = 1 - p;
      const impliedP = isBuyYes ? market_price : 1 - market_price;
      const b = (1 / impliedP) - 1;
      const fullKelly = (b * p - q) / b;
      const halfKelly = fullKelly / 2;
      const quarterKelly = fullKelly / 4;
      const adjustedBankroll = Math.max(bankroll - existing_exposure, 0);
      const fullKellyStake = Math.max(fullKelly * adjustedBankroll, 0);
      const halfKellyStake = Math.max(halfKelly * adjustedBankroll, 0);
      const quarterKellyStake = Math.max(quarterKelly * adjustedBankroll, 0);
      const edge = p - impliedP;
      const riskOfRuin5 = Math.pow(q / p, 5);
      const maxDrawdown = fullKelly > 0 ? -Math.log(0.5) / Math.log(1 / (1 - fullKelly)) : Infinity;

      const sections: string[] = [];
      sections.push(`=== KELLY CRITERION ANALYSIS ===`);
      sections.push(`Side: ${side} | True P: ${(p * 100).toFixed(1)}% | Market P: ${(impliedP * 100).toFixed(1)}% | Edge: ${(edge * 100).toFixed(2)}pp`);
      sections.push(`Bankroll: $${bankroll.toFixed(2)} | Existing Exposure: $${existing_exposure.toFixed(2)} | Available: $${adjustedBankroll.toFixed(2)}`);
      sections.push(`Decimal Odds: ${(b + 1).toFixed(3)}`);
      sections.push(`\n— KELLY FRACTIONS —`);
      if (fullKelly <= 0) {
        sections.push(`Full Kelly: ${(fullKelly * 100).toFixed(2)}% — NEGATIVE (no edge, do not bet)`);
        sections.push(`RECOMMENDATION: Do not take this position. Kelly says the edge does not justify any allocation.`);
      } else {
        sections.push(`Full Kelly: ${(fullKelly * 100).toFixed(2)}% = $${fullKellyStake.toFixed(2)}`);
        sections.push(`Half Kelly (recommended): ${(halfKelly * 100).toFixed(2)}% = $${halfKellyStake.toFixed(2)}`);
        sections.push(`Quarter Kelly (conservative): ${(quarterKelly * 100).toFixed(2)}% = $${quarterKellyStake.toFixed(2)}`);
        sections.push(`\n— RISK ANALYSIS —`);
        sections.push(`Risk of 5 consecutive losses: ${(riskOfRuin5 * 100).toFixed(2)}%`);
        sections.push(`Bets to 50% drawdown (full Kelly): ${maxDrawdown < 1000 ? maxDrawdown.toFixed(0) : "very high"}`);
        sections.push(`\n— RECOMMENDATION —`);
        const recStake = halfKellyStake;
        const recPct = halfKelly * 100;
        if (recPct > 15) sections.push(`AGGRESSIVE EDGE: Kelly suggests ${recPct.toFixed(1)}% allocation ($${recStake.toFixed(2)}). This is unusually large — verify your probability estimate. Consider quarter Kelly ($${quarterKellyStake.toFixed(2)}) for safety.`);
        else if (recPct > 5) sections.push(`SOLID EDGE: Allocate ${recPct.toFixed(1)}% ($${recStake.toFixed(2)}) via half Kelly. Edge is material and justifies meaningful position.`);
        else if (recPct > 1) sections.push(`SMALL EDGE: Allocate ${recPct.toFixed(1)}% ($${recStake.toFixed(2)}) via half Kelly. Edge exists but is modest.`);
        else sections.push(`MICRO EDGE: Kelly suggests only ${recPct.toFixed(2)}% ($${recStake.toFixed(2)}). Edge is thin — may not survive transaction costs.`);
        if (existing_exposure > 0) sections.push(`NOTE: Existing correlated exposure of $${existing_exposure.toFixed(2)} factored into available bankroll.`);
      }
      return sections.join("\n");
    }

    case "scan_pl_correlations": {
      try {
        const markets = await fetchPolymarketSports();
        const eplMarkets = markets.filter((m: any) => {
          const sub = (m.subcategory || "").toLowerCase();
          const title = (m.event_title || "").toLowerCase();
          return (sub.includes("epl") || sub.includes("premier league") || title.includes("premier league")) && m.yes_price > 1;
        });

        const PL_NAMES = ["Arsenal", "Man City", "Liverpool", "Chelsea", "Aston Villa", "Man United",
          "Tottenham", "Newcastle", "Brighton", "Bournemouth", "Fulham", "Crystal Palace",
          "Brentford", "West Ham", "Wolves", "Nottm Forest", "Everton", "Leicester", "Ipswich", "Southampton"];

        const teamMarketCandidates: Record<string, Array<{ market: any; team: string }>> = {};
        for (const market of eplMarkets) {
          const name = market.name || "";
          const matchedTeam = PL_NAMES.find(t => name.toLowerCase().includes(t.toLowerCase()));
          if (!matchedTeam) continue;
          if (!teamMarketCandidates[matchedTeam]) teamMarketCandidates[matchedTeam] = [];
          teamMarketCandidates[matchedTeam].push({ market, team: matchedTeam });
        }

        const bestMarkets: Array<{ market: any; team: string }> = [];
        for (const [team, candidates] of Object.entries(teamMarketCandidates)) {
          candidates.sort((a, b) => (b.market.volume || 0) - (a.market.volume || 0));
          bestMarkets.push(candidates[0]);
        }

        const MIN_VOLUME = 500;

        const results: Array<{ team: string; marketName: string; marketType: string; price: number; cumPts: number; corr: number; recentCorr: number; divergence: number; formTrend: string; marketId: string; volume: number; inverted: boolean }> = [];

        for (const { market, team: matchedTeam } of bestMarkets) {
          if ((market.volume || 0) < MIN_VOLUME) continue;

          try {
            const [seasonPts, priceHist] = await Promise.all([
              fetchTeamSeasonPoints(matchedTeam),
              fetchPriceHistory(String(market.id), "ALL"),
            ]);

            if (seasonPts.length < 5 || priceHist.length < 5) continue;

            const marketName = market.name || "";
            const marketNameLower = marketName.toLowerCase();
            const isInverted = marketNameLower.includes("relegat") || marketNameLower.includes("bottom");
            const marketType = marketNameLower.includes("win") && (marketNameLower.includes("league") || marketNameLower.includes("title") || marketNameLower.includes("premier"))
              ? "TITLE" : marketNameLower.includes("top 4") || marketNameLower.includes("top four")
              ? "TOP4" : isInverted
              ? "RELEGATION" : marketNameLower.includes("top 6") || marketNameLower.includes("top six")
              ? "TOP6" : "OTHER";

            const gwSnaps: Array<{ price: number; cumPts: number; pts: number }> = [];
            for (const sp of seasonPts) {
              const kickoffTs = new Date(sp.matchday).getTime() / 1000;
              let closest: { t: number; p: number } | null = null;
              let minD = Infinity;
              for (const ph of priceHist) {
                const d = Math.abs(ph.t - kickoffTs);
                if (d < minD) { minD = d; closest = ph; }
              }
              if (closest) gwSnaps.push({ price: Math.round(closest.p * 1000) / 10, cumPts: sp.cumulativePoints, pts: sp.points });
            }

            if (gwSnaps.length < 5) continue;

            const prices = gwSnaps.map(s => s.price);
            const cPts = gwSnaps.map(s => s.cumPts);
            const corr = pearsonCorr(prices, cPts);

            const recentPrices = prices.slice(-5);
            const recentPts = cPts.slice(-5);
            const recentCorr = pearsonCorr(recentPrices, recentPts);

            const priceMean = prices.reduce((a, b) => a + b, 0) / prices.length;
            const priceStd = Math.sqrt(prices.reduce((a, b) => a + (b - priceMean) ** 2, 0) / prices.length);
            const ptsMean = cPts.reduce((a, b) => a + b, 0) / cPts.length;
            const ptsStd = Math.sqrt(cPts.reduce((a, b) => a + (b - ptsMean) ** 2, 0) / cPts.length);
            const lastPriceZ = priceStd > 0 ? (prices[prices.length - 1] - priceMean) / priceStd : 0;
            const lastPtsZ = ptsStd > 0 ? (cPts[cPts.length - 1] - ptsMean) / ptsStd : 0;
            const rawDivergence = lastPriceZ - lastPtsZ;
            const divergence = isInverted ? -rawDivergence : rawDivergence;

            const last5Pts = gwSnaps.slice(-5).map(s => s.pts);
            const recent5Avg = last5Pts.reduce((a, b) => a + b, 0) / last5Pts.length;
            const formTrend = recent5Avg >= 2.2 ? "HOT" : recent5Avg >= 1.4 ? "WARM" : recent5Avg >= 0.8 ? "COOL" : "COLD";

            results.push({
              team: matchedTeam,
              marketName,
              marketType,
              price: prices[prices.length - 1],
              cumPts: cPts[cPts.length - 1],
              corr,
              recentCorr,
              divergence,
              formTrend,
              marketId: String(market.id),
              volume: market.volume || 0,
              inverted: isInverted,
            });
          } catch { continue; }
        }

        results.sort((a, b) => Math.abs(b.divergence) - Math.abs(a.divergence));

        const sections: string[] = [];
        sections.push(`=== PL MARKET CORRELATION SCAN ===`);
        sections.push(`Teams scanned: ${results.length} | Ranked by price-form divergence`);
        sections.push(`NOTE: Each team matched to its HIGHEST VOLUME EPL market. Markets <$500 vol excluded.\n`);
        sections.push(`Team           | Market Type | Price  | Pts | Corr(r) | Recent(r) | Diverge | Form  | Volume      | Signal`);
        sections.push(`${"—".repeat(120)}`);

        for (const r of results) {
          const signal = r.divergence > 1.0 ? "OVERPRICED" : r.divergence < -1.0 ? "UNDERPRICED" : r.divergence > 0.5 ? "RICH" : r.divergence < -0.5 ? "CHEAP" : "FAIR";
          const teamPad = r.team.padEnd(14);
          const typePad = r.marketType.padEnd(11);
          const volStr = `$${r.volume >= 1000000 ? (r.volume / 1000000).toFixed(1) + "M" : r.volume >= 1000 ? (r.volume / 1000).toFixed(0) + "K" : r.volume.toFixed(0)}`;
          const invertedNote = r.inverted ? " (inv)" : "";
          sections.push(`${teamPad} | ${typePad} | ${r.price.toFixed(1).padStart(5)}% | ${String(r.cumPts).padStart(3)} | ${r.corr.toFixed(3).padStart(7)} | ${r.recentCorr.toFixed(3).padStart(9)} | ${(r.divergence >= 0 ? "+" : "") + r.divergence.toFixed(2).padStart(6)}${invertedNote} | ${r.formTrend.padEnd(5)} | ${volStr.padEnd(11)} | ${signal}`);
        }

        sections.push(`\nMarket names for reference:`);
        for (const r of results) {
          sections.push(`  ${r.team}: "${r.marketName}" [ID:${r.marketId}] Vol:$${r.volume.toLocaleString()}`);
        }

        const actionableResults = results.filter(r => r.volume >= 5000);
        const overpriced = actionableResults.filter(r => r.divergence > 0.8);
        const underpriced = actionableResults.filter(r => r.divergence < -0.8);
        const topOpportunities = [...underpriced, ...overpriced].slice(0, 5);

        let orderbookSummaries: string[] = [];
        if (topOpportunities.length > 0) {
          const bookFetches = await Promise.allSettled(
            topOpportunities.map(r => fetchOrderbook(r.marketId))
          );

          for (let i = 0; i < topOpportunities.length; i++) {
            const r = topOpportunities[i];
            const bookResult = bookFetches[i];
            const book = bookResult.status === "fulfilled" ? bookResult.value : null;
            const direction = r.divergence < 0 ? "BUY" : "SELL/FADE";
            const side = r.inverted ? (r.divergence < 0 ? "YES (relegation underpriced)" : "NO (relegation overpriced)") : (r.divergence < 0 ? "YES" : "NO");
            let line = `${direction} SIGNAL: ${r.team} ${r.marketType} "${r.marketName}" [ID:${r.marketId}] — Side: ${side} — price ${Math.abs(r.divergence).toFixed(2)}σ ${r.divergence < 0 ? "below" : "above"} form. Form: ${r.formTrend}. Current YES: ${r.price.toFixed(1)}%. Vol: $${r.volume.toLocaleString()}`;
            if (book) {
              const impactStr = formatCompactImpact(book);
              line += ` | ${impactStr}`;
            }
            orderbookSummaries.push(line);
          }
        }

        if (orderbookSummaries.length > 0) {
          sections.push(`\n— ACTIONABLE OPPORTUNITIES (vol >$5K, with orderbook depth) —`);
          sections.push(...orderbookSummaries);
        } else if (overpriced.length > 0 || underpriced.length > 0) {
          sections.push(`\n— ACTIONABLE OPPORTUNITIES (vol >$5K) —`);
          for (const r of underpriced) sections.push(`BUY SIGNAL: ${r.team} ${r.marketType} [ID:${r.marketId}] — price ${Math.abs(r.divergence).toFixed(2)}σ below form. Form: ${r.formTrend}. Current: ${r.price.toFixed(1)}%. Vol: $${r.volume.toLocaleString()}`);
          for (const r of overpriced) sections.push(`SELL/FADE SIGNAL: ${r.team} ${r.marketType} [ID:${r.marketId}] — price ${Math.abs(r.divergence).toFixed(2)}σ above form. Form: ${r.formTrend}. Current: ${r.price.toFixed(1)}%. Vol: $${r.volume.toLocaleString()}`);
        }

        const thinMarkets = results.filter(r => r.volume < 5000);
        if (thinMarkets.length > 0) {
          sections.push(`\n— LOW VOLUME / EXCLUDED FROM RECOMMENDATIONS —`);
          sections.push(`${thinMarkets.length} market(s) with <$5K total volume: ${thinMarkets.map(r => `${r.team} ($${r.volume.toLocaleString()})`).join(", ")}`);
          sections.push(`These markets are too thin for reliable signals. Do NOT recommend trades on these.`);
        }

        return sections.join("\n") || "No PL markets found for correlation scan.";
      } catch (e: any) {
        return `Correlation scan failed: ${e.message}`;
      }
    }

    case "get_orderbook_depth": {
      try {
        const marketId = input.market_id;
        if (!marketId) return "market_id is required.";

        const [book, market] = await Promise.all([
          fetchOrderbook(marketId),
          (async () => {
            const markets = await fetchPolymarketSports();
            return markets.find((m: any) => String(m.id) === String(marketId));
          })(),
        ]);

        if (!book) return `No orderbook data available for market ${marketId}. The market may not have a CLOB token ID.`;

        const sections: string[] = [];
        sections.push(`=== ORDERBOOK: ${market?.name || marketId} ===`);
        if (market) {
          sections.push(`Total volume: $${(market.volume || 0).toLocaleString()}`);
        }

        sections.push(`\n— BEST PRICES —`);
        sections.push(`Best Bid: ${(book.topBid * 100).toFixed(1)}¢ | Best Ask: ${(book.topAsk * 100).toFixed(1)}¢`);
        sections.push(`Spread: ${(book.spread * 100).toFixed(2)}¢ (${((book.spread / Math.max(book.midpoint, 0.01)) * 100).toFixed(1)}% of mid)`);
        sections.push(`Midpoint: ${(book.midpoint * 100).toFixed(1)}¢`);

        const sizes = [500, 1000, 2000];

        sections.push(`\n— MARKET BUY IMPACT (buying YES) —`);
        const buyImpacts = sizes.map(s => computeMarketBuyImpact(book.asks, s));
        for (const impact of buyImpacts) {
          sections.push(formatImpactLine(impact, book.topAsk));
        }

        sections.push(`\n— MARKET SELL IMPACT (selling YES / buying NO) —`);
        const sellImpacts = sizes.map(s => computeMarketSellImpact(book.bids, s));
        for (const impact of sellImpacts) {
          sections.push(formatImpactLine(impact, book.topBid));
        }

        const topBids = book.bids.slice(0, 5);
        const topAsks = book.asks.slice(0, 5);
        sections.push(`\n— TOP OF BOOK (5 levels) —`);
        sections.push(`BIDS:                    ASKS:`);
        for (let i = 0; i < 5; i++) {
          const bid = topBids[i];
          const ask = topAsks[i];
          const bidStr = bid ? `${(bid.price * 100).toFixed(1)}¢ × ${bid.size.toFixed(0)} ($${(bid.price * bid.size).toFixed(0)})` : "—";
          const askStr = ask ? `${(ask.price * 100).toFixed(1)}¢ × ${ask.size.toFixed(0)} ($${(ask.price * ask.size).toFixed(0)})` : "—";
          sections.push(`${bidStr.padEnd(24)} ${askStr}`);
        }

        const buy1k = buyImpacts[1];
        const sell1k = sellImpacts[1];
        sections.push(`\n— EXECUTABILITY VERDICT —`);
        if (buy1k.fillPct < 50 || sell1k.fillPct < 50) {
          sections.push(`⚠ PHANTOM MARKET — book cannot support $1K orders. Quoted prices are NOT executable. Limit orders only.`);
        } else if (buy1k.priceImpact > 10 || sell1k.priceImpact > 10) {
          sections.push(`⚠ SEVERE SLIPPAGE — $1K market order moves price >10%. Use limit orders, scale in small.`);
        } else if (buy1k.priceImpact > 3 || sell1k.priceImpact > 3) {
          sections.push(`CAUTION — $1K order has ${Math.max(buy1k.priceImpact, sell1k.priceImpact).toFixed(1)}% impact. Consider splitting or limit orders.`);
        } else {
          sections.push(`EXECUTABLE — $1K orders fill with <3% impact. Sufficient liquidity for normal sizing.`);
        }

        return sections.join("\n");
      } catch (e: any) {
        return `Orderbook fetch failed: ${e.message}`;
      }
    }

    case "project_league_table": {
      try {
        const bootstrap = await getBootstrapData();
        if (!bootstrap) return "FPL API unavailable for league projection.";

        const numSims = Math.min(Math.max(input.simulations || 1000, 100), 5000);
        const focusTeams: string[] = input.focus_teams || [];

        const fixturesRes = await fetchWithTimeout(`${FPL_BASE}/fixtures/`);
        if (!fixturesRes.ok) return "Could not fetch fixtures for projection.";
        const allFixtures = await fixturesRes.json();

        const teams: Record<number, { name: string; short: string; pts: number; gd: number; gf: number; ga: number; played: number; form: number[] }> = {};
        for (const t of bootstrap.teams) {
          teams[t.id] = {
            name: t.name,
            short: t.short_name,
            pts: 0,
            gd: 0,
            gf: 0,
            ga: 0,
            played: 0,
            form: [],
          };
        }

        const finishedFixtures = allFixtures.filter((f: any) => f.finished && f.team_h_score !== null);
        for (const f of finishedFixtures) {
          const hGoals = f.team_h_score;
          const aGoals = f.team_a_score;
          if (teams[f.team_h]) {
            const pts = hGoals > aGoals ? 3 : hGoals === aGoals ? 1 : 0;
            teams[f.team_h].pts += pts;
            teams[f.team_h].gf += hGoals;
            teams[f.team_h].ga += aGoals;
            teams[f.team_h].gd += hGoals - aGoals;
            teams[f.team_h].played++;
            teams[f.team_h].form.push(pts);
          }
          if (teams[f.team_a]) {
            const pts = aGoals > hGoals ? 3 : aGoals === hGoals ? 1 : 0;
            teams[f.team_a].pts += pts;
            teams[f.team_a].gf += aGoals;
            teams[f.team_a].ga += hGoals;
            teams[f.team_a].gd += aGoals - hGoals;
            teams[f.team_a].played++;
            teams[f.team_a].form.push(pts);
          }
        }

        const remainingFixtures = allFixtures.filter((f: any) => !f.finished && f.event);

        const teamStrength: Record<number, { attack: number; defense: number }> = {};
        for (const [id, t] of Object.entries(teams)) {
          const recentForm = t.form.slice(-10);
          const avgPts = recentForm.length > 0 ? recentForm.reduce((a, b) => a + b, 0) / recentForm.length : 1.0;
          const strength = avgPts / 3.0;
          const gamesPlayed = t.played || 1;
          teamStrength[Number(id)] = {
            attack: (t.gf / gamesPlayed) * (0.5 + 0.5 * strength),
            defense: (t.ga / gamesPlayed) * (1.5 - 0.5 * strength),
          };
        }

        const poissonRandom = (lambda: number): number => {
          let L = Math.exp(-lambda);
          let k = 0;
          let p = 1;
          do { k++; p *= Math.random(); } while (p > L);
          return k - 1;
        };

        const titleCount: Record<number, number> = {};
        const top4Count: Record<number, number> = {};
        const relegationCount: Record<number, number> = {};
        const pointsSum: Record<number, number> = {};
        const pointsSqSum: Record<number, number> = {};

        for (const id of Object.keys(teams)) {
          const nid = Number(id);
          titleCount[nid] = 0;
          top4Count[nid] = 0;
          relegationCount[nid] = 0;
          pointsSum[nid] = 0;
          pointsSqSum[nid] = 0;
        }

        for (let sim = 0; sim < numSims; sim++) {
          const simPts: Record<number, number> = {};
          const simGD: Record<number, number> = {};
          for (const [id, t] of Object.entries(teams)) {
            simPts[Number(id)] = t.pts;
            simGD[Number(id)] = t.gd;
          }

          for (const f of remainingFixtures) {
            const homeStr = teamStrength[f.team_h];
            const awayStr = teamStrength[f.team_a];
            if (!homeStr || !awayStr) continue;

            const homeGoalRate = homeStr.attack * (awayStr.defense / 1.3) * 1.25;
            const awayGoalRate = awayStr.attack * (homeStr.defense / 1.3) * 0.95;

            const hGoals = poissonRandom(Math.max(homeGoalRate, 0.3));
            const aGoals = poissonRandom(Math.max(awayGoalRate, 0.3));

            if (hGoals > aGoals) { simPts[f.team_h] += 3; }
            else if (hGoals === aGoals) { simPts[f.team_h] += 1; simPts[f.team_a] += 1; }
            else { simPts[f.team_a] += 3; }

            simGD[f.team_h] += hGoals - aGoals;
            simGD[f.team_a] += aGoals - hGoals;
          }

          const sorted = Object.entries(simPts)
            .map(([id, pts]) => ({ id: Number(id), pts, gd: simGD[Number(id)] || 0 }))
            .sort((a, b) => b.pts - a.pts || b.gd - a.gd);

          if (sorted.length > 0) titleCount[sorted[0].id]++;
          for (let i = 0; i < Math.min(4, sorted.length); i++) top4Count[sorted[i].id]++;
          for (let i = Math.max(0, sorted.length - 3); i < sorted.length; i++) relegationCount[sorted[i].id]++;

          for (const s of sorted) {
            pointsSum[s.id] += s.pts;
            pointsSqSum[s.id] += s.pts * s.pts;
          }
        }

        const projections = Object.entries(teams).map(([id, t]) => {
          const nid = Number(id);
          const avgPts = pointsSum[nid] / numSims;
          const variance = (pointsSqSum[nid] / numSims) - avgPts * avgPts;
          const stdDev = Math.sqrt(Math.max(variance, 0));
          return {
            team: t.short,
            fullName: t.name,
            currentPts: t.pts,
            projectedPts: avgPts,
            stdDev,
            low95: avgPts - 1.96 * stdDev,
            high95: avgPts + 1.96 * stdDev,
            titleProb: titleCount[nid] / numSims,
            top4Prob: top4Count[nid] / numSims,
            relegationProb: relegationCount[nid] / numSims,
          };
        }).sort((a, b) => b.projectedPts - a.projectedPts);

        const maxPlayed = Math.max(...Object.values(teams).map(t => t.played));
        const sections: string[] = [];
        sections.push(`=== MONTE CARLO LEAGUE PROJECTION (${numSims.toLocaleString()} simulations) ===`);
        sections.push(`Season progress: ~${maxPlayed} matchdays played | ${remainingFixtures.length} fixtures remaining\n`);
        sections.push(`Pos | Team | Current | Projected | 95% CI        | Title  | Top 4  | Relegation`);
        sections.push(`${"—".repeat(90)}`);

        for (let i = 0; i < projections.length; i++) {
          const p = projections[i];
          const teamStr = p.team.padEnd(4);
          sections.push(`${String(i + 1).padStart(3)} | ${teamStr} | ${String(p.currentPts).padStart(7)} | ${p.projectedPts.toFixed(1).padStart(9)} | ${p.low95.toFixed(0).padStart(4)}—${p.high95.toFixed(0).padEnd(4)} pts | ${(p.titleProb * 100).toFixed(1).padStart(5)}% | ${(p.top4Prob * 100).toFixed(1).padStart(5)}% | ${(p.relegationProb * 100).toFixed(1).padStart(5)}%`);
        }

        if (focusTeams.length > 0) {
          sections.push(`\n— FOCUS TEAMS —`);
          for (const ft of focusTeams) {
            const proj = projections.find(p => p.fullName.toLowerCase().includes(ft.toLowerCase()) || p.team.toLowerCase() === ft.toLowerCase());
            if (proj) {
              sections.push(`\n${proj.fullName}:`);
              sections.push(`  Current: ${proj.currentPts}pts | Projected: ${proj.projectedPts.toFixed(1)}pts (±${proj.stdDev.toFixed(1)})`);
              sections.push(`  95% CI: ${proj.low95.toFixed(0)}—${proj.high95.toFixed(0)} pts`);
              sections.push(`  Title: ${(proj.titleProb * 100).toFixed(2)}% | Top 4: ${(proj.top4Prob * 100).toFixed(1)}% | Relegation: ${(proj.relegationProb * 100).toFixed(2)}%`);
              sections.push(`  Market pricing comparison: if market implies X%, compare to simulation's ${(proj.titleProb * 100).toFixed(2)}% for edge detection`);
            }
          }
        }

        return sections.join("\n");
      } catch (e: any) {
        return `League projection failed: ${e.message}`;
      }
    }

    case "get_fpl_crowd_signals": {
      try {
        const bootstrap = await getBootstrapData();
        if (!bootstrap) return "FPL API unavailable for crowd signal computation.";

        const focusTeams: string[] = input.focus_teams || [];
        const lookbackGws = Math.min(Math.max(input.lookback_gws || 8, 3), 15);

        const currentGw = bootstrap.events.find((e: any) => e.is_current)?.id || 1;
        const startGw = Math.max(1, currentGw - lookbackGws + 1);

        const teamMap: Record<number, string> = {};
        for (const t of bootstrap.teams) {
          teamMap[t.id] = t.name;
        }

        const teamData: Record<string, {
          gwOwnership: Array<{ gw: number; totalSelected: number; netTransfers: number; avgValue: number; topPlayerPct: number; totalPts: number }>;
        }> = {};

        for (const teamName of Object.values(teamMap)) {
          teamData[teamName] = { gwOwnership: [] };
        }

        const playerIds = bootstrap.elements
          .filter((p: any) => p.minutes > 0 || p.total_points > 0)
          .map((p: any) => ({ id: p.id, team: p.team, selected: parseFloat(p.selected_by_percent) || 0 }));

        const topPlayersByTeam: Record<number, number[]> = {};
        for (const p of playerIds) {
          if (!topPlayersByTeam[p.team]) topPlayersByTeam[p.team] = [];
          topPlayersByTeam[p.team].push(p.id);
        }
        for (const teamId of Object.keys(topPlayersByTeam)) {
          const sorted = topPlayersByTeam[Number(teamId)]
            .map(id => bootstrap.elements.find((e: any) => e.id === id))
            .filter(Boolean)
            .sort((a: any, b: any) => parseFloat(b.selected_by_percent) - parseFloat(a.selected_by_percent));
          topPlayersByTeam[Number(teamId)] = sorted.slice(0, 8).map((p: any) => p.id);
        }

        const samplePlayerIds: number[] = [];
        for (const ids of Object.values(topPlayersByTeam)) {
          samplePlayerIds.push(...ids);
        }

        const batchSize = 10;
        const playerHistories: Record<number, any[]> = {};
        for (let i = 0; i < samplePlayerIds.length; i += batchSize) {
          const batch = samplePlayerIds.slice(i, i + batchSize);
          const results = await Promise.all(
            batch.map(async (pid) => {
              try {
                const res = await fetchWithTimeout(`${FPL_BASE}/element-summary/${pid}/`, 5000);
                if (!res.ok) return { pid, history: [] };
                const data = await res.json();
                return { pid, history: data.history || [] };
              } catch { return { pid, history: [] }; }
            })
          );
          for (const r of results) {
            playerHistories[r.pid] = r.history;
          }
        }

        for (const [teamIdStr, pids] of Object.entries(topPlayersByTeam)) {
          const teamId = Number(teamIdStr);
          const teamName = teamMap[teamId];
          if (!teamName) continue;

          for (let gw = startGw; gw <= currentGw; gw++) {
            let totalSelected = 0;
            let netTransfers = 0;
            let totalValue = 0;
            let totalPts = 0;
            let maxSelected = 0;
            let playerCount = 0;

            for (const pid of pids) {
              const hist = playerHistories[pid];
              if (!hist) continue;
              const gwData = hist.find((h: any) => h.round === gw);
              if (!gwData) continue;
              totalSelected += gwData.selected || 0;
              netTransfers += (gwData.transfers_in || 0) - (gwData.transfers_out || 0);
              totalValue += gwData.value || 0;
              totalPts += gwData.total_points || 0;
              maxSelected = Math.max(maxSelected, gwData.selected || 0);
              playerCount++;
            }

            if (playerCount > 0) {
              teamData[teamName].gwOwnership.push({
                gw,
                totalSelected,
                netTransfers,
                avgValue: totalValue / playerCount,
                topPlayerPct: totalSelected > 0 ? maxSelected / totalSelected : 0,
                totalPts,
              });
            }
          }
        }

        const linearSlope = (vals: number[]): number => {
          const n = vals.length;
          if (n < 2) return 0;
          const xs = vals.map((_, i) => i);
          const xMean = xs.reduce((a, b) => a + b, 0) / n;
          const yMean = vals.reduce((a, b) => a + b, 0) / n;
          let num = 0, den = 0;
          for (let i = 0; i < n; i++) {
            num += (xs[i] - xMean) * (vals[i] - yMean);
            den += (xs[i] - xMean) ** 2;
          }
          return den > 0 ? num / den : 0;
        };

        const teamSignals: Array<{
          team: string;
          ownershipSlope: number;
          ownershipSlopeLabel: string;
          transferMomentum: number;
          transferMomentumLabel: string;
          transferAcceleration: number;
          squadValueTrend: number;
          crowdConviction: number;
          recentPointsPerGw: number;
          gwRange: string;
          signal: string;
        }> = [];

        for (const [teamName, data] of Object.entries(teamData)) {
          const gws = data.gwOwnership.sort((a, b) => a.gw - b.gw);
          if (gws.length < 3) continue;

          if (focusTeams.length > 0 && !focusTeams.some(ft => teamName.toLowerCase().includes(ft.toLowerCase()))) continue;

          const ownershipVals = gws.map(g => g.totalSelected);
          const ownershipSlope = linearSlope(ownershipVals);
          const ownershipNorm = ownershipVals[0] > 0 ? ownershipSlope / ownershipVals[0] * 100 : 0;

          const transferVals = gws.map(g => g.netTransfers);
          const totalNetTransfers = transferVals.reduce((a, b) => a + b, 0);
          const avgNetTransfers = totalNetTransfers / transferVals.length;

          const halfLen = Math.floor(transferVals.length / 2);
          const firstHalfAvg = transferVals.slice(0, halfLen).reduce((a, b) => a + b, 0) / halfLen;
          const secondHalfAvg = transferVals.slice(halfLen).reduce((a, b) => a + b, 0) / (transferVals.length - halfLen);
          const transferAccel = secondHalfAvg - firstHalfAvg;

          const valueSlope = linearSlope(gws.map(g => g.avgValue));

          const avgConviction = gws.reduce((a, g) => a + g.topPlayerPct, 0) / gws.length;

          const recentPts = gws.slice(-5).map(g => g.totalPts);
          const avgRecentPts = recentPts.length > 0 ? recentPts.reduce((a, b) => a + b, 0) / recentPts.length : 0;

          let signal = "NEUTRAL";
          if (ownershipNorm > 1.0 && avgNetTransfers > 0) signal = "STRONG ACCUMULATION";
          else if (ownershipNorm > 0.5 && avgNetTransfers > 0) signal = "ACCUMULATING";
          else if (ownershipNorm > 1.0) signal = "STRONG ACCUMULATION";
          else if (ownershipNorm < -1.0 && avgNetTransfers < 0) signal = "HEAVY DISTRIBUTION";
          else if (ownershipNorm < -0.5 && avgNetTransfers < 0) signal = "DISTRIBUTING";
          else if (ownershipNorm < -1.0) signal = "HEAVY DISTRIBUTION";

          teamSignals.push({
            team: teamName,
            ownershipSlope: Math.round(ownershipNorm * 1000) / 1000,
            ownershipSlopeLabel: ownershipNorm > 1.0 ? "STRONG UP" : ownershipNorm > 0.3 ? "UP" : ownershipNorm < -1.0 ? "STRONG DOWN" : ownershipNorm < -0.3 ? "DOWN" : "FLAT",
            transferMomentum: Math.round(avgNetTransfers),
            transferMomentumLabel: avgNetTransfers > 50000 ? "STRONG INFLOW" : avgNetTransfers > 10000 ? "INFLOW" : avgNetTransfers < -50000 ? "STRONG OUTFLOW" : avgNetTransfers < -10000 ? "OUTFLOW" : "BALANCED",
            transferAcceleration: Math.round(transferAccel),
            squadValueTrend: Math.round(valueSlope * 10) / 10,
            crowdConviction: Math.round(avgConviction * 1000) / 10,
            recentPointsPerGw: Math.round(avgRecentPts * 10) / 10,
            gwRange: `GW${gws[0].gw}-GW${gws[gws.length - 1].gw}`,
            signal,
          });
        }

        teamSignals.sort((a, b) => b.ownershipSlope - a.ownershipSlope);

        const sections: string[] = [];
        sections.push(`=== FPL CROWD INTELLIGENCE SIGNALS ===`);
        sections.push(`Based on Bespoke Research methodology | ${lookbackGws}-GW lookback window`);
        sections.push(`Methodology: aggregated GW-level selected/transfers data for top-8 owned players per team (proxy for team-level ownership trajectory)`);
        sections.push(`Key finding: ownership_slope is the #1 predictive signal for season-long outcomes`);
        sections.push(`FPL crowd captures ~72% of bookmaker skill; trajectory signals add INDEPENDENT value for top-4/relegation\n`);

        sections.push(`Team             | Own.Slope | Label      | Transfer Mom.  | Transfer Accel | Value Trend | Signal`);
        sections.push(`${"—".repeat(100)}`);

        for (const ts of teamSignals) {
          const name = ts.team.padEnd(17).slice(0, 17);
          sections.push(
            `${name}| ${String(ts.ownershipSlope).padStart(9)} | ${ts.ownershipSlopeLabel.padEnd(10)} | ${String(ts.transferMomentum).padStart(14)} | ${String(ts.transferAcceleration).padStart(14)} | ${String(ts.squadValueTrend).padStart(11)} | ${ts.signal}`
          );
        }

        const accumulators = teamSignals.filter(t => t.signal.includes("ACCUMULATING"));
        const distributors = teamSignals.filter(t => t.signal.includes("DISTRIBUTING") || t.signal.includes("DISTRIBUTION"));

        if (accumulators.length > 0) {
          sections.push(`\n🔺 ACCUMULATION TARGETS (crowd buying into these teams):`);
          for (const t of accumulators) {
            sections.push(`  ${t.team}: slope=${t.ownershipSlope}%, momentum=${t.transferMomentumLabel}, accel=${t.transferAcceleration > 0 ? "accelerating" : "decelerating"}`);
          }
        }
        if (distributors.length > 0) {
          sections.push(`\n🔻 DISTRIBUTION TARGETS (crowd dumping these teams):`);
          for (const t of distributors) {
            sections.push(`  ${t.team}: slope=${t.ownershipSlope}%, momentum=${t.transferMomentumLabel}, accel=${t.transferAcceleration < 0 ? "accelerating sell-off" : "sell-off slowing"}`);
          }
        }

        sections.push(`\n--- INTERPRETATION GUIDE ---`);
        sections.push(`• ownership_slope > 0: 11M managers collectively accumulating this team's players → bullish team quality signal`);
        sections.push(`• ownership_slope < 0: crowd dumping → bearish signal for season outcome markets`);
        sections.push(`• transfer_acceleration > 0 with positive slope: buying is ACCELERATING → strongest bullish signal`);
        sections.push(`• High conviction (>25%): crowd concentrated in 1-2 star players → fragile to injury`);
        sections.push(`• Compare these signals to market prices: if crowd is heavily accumulating but market price hasn't moved, potential edge`);
        sections.push(`• CAUTION: For individual MATCH prediction, FPL signals do NOT beat bookmaker odds (BSS negative). Use for SEASON markets only.`);

        return sections.join("\n");
      } catch (e: any) {
        return `Crowd signal computation failed: ${e.message}`;
      }
    }

    case "analyze_price_form_correlation": {
      try {
        const teamName = input.team_name;
        const marketId = input.market_id;

        const [seasonPoints, priceHistory] = await Promise.all([
          fetchTeamSeasonPoints(teamName),
          fetchPriceHistory(marketId, "ALL"),
        ]);

        if (!seasonPoints.length) return `No season points data found for ${teamName}. This tool only works for Premier League teams.`;
        if (!priceHistory.length) return `No price history found for market ID ${marketId}.`;

        const gwSnapshots: Array<{ gw: number; points: number; cumPts: number; price: number; result: string; opponent: string }> = [];
        for (const sp of seasonPoints) {
          const kickoffTs = new Date(sp.matchday).getTime() / 1000;
          let closestPrice: { t: number; p: number } | null = null;
          let minDist = Infinity;
          for (const ph of priceHistory) {
            const dist = Math.abs(ph.t - kickoffTs);
            if (dist < minDist) { minDist = dist; closestPrice = ph; }
          }
          if (closestPrice) {
            gwSnapshots.push({
              gw: sp.gameweek,
              points: sp.points,
              cumPts: sp.cumulativePoints,
              price: Math.round(closestPrice.p * 1000) / 10,
              result: sp.result,
              opponent: sp.opponent,
            });
          }
        }

        if (gwSnapshots.length < 4) return `Insufficient overlapping data (${gwSnapshots.length} points). Need at least 4 gameweeks.`;

        const prices = gwSnapshots.map(s => s.price);
        const cumPts = gwSnapshots.map(s => s.cumPts);

        const overallCorr = pearsonCorr(prices, cumPts);

        const windowSize = 5;
        const rollingCorrs: Array<{ startGw: number; endGw: number; corr: number }> = [];
        for (let i = 0; i <= gwSnapshots.length - windowSize; i++) {
          const windowPrices = prices.slice(i, i + windowSize);
          const windowPts = cumPts.slice(i, i + windowSize);
          const r = pearsonCorr(windowPrices, windowPts);
          rollingCorrs.push({ startGw: gwSnapshots[i].gw, endGw: gwSnapshots[i + windowSize - 1].gw, corr: r });
        }

        const priceChanges = prices.slice(1).map((p, i) => p - prices[i]);
        const ptsChanges = cumPts.slice(1).map((p, i) => p - cumPts[i]);

        let formLeadsPrice = 0;
        let priceLeadsForm = 0;
        if (priceChanges.length >= 2) {
          const formLeadCorr = pearsonCorr(ptsChanges.slice(0, -1), priceChanges.slice(1));
          const priceLeadCorr = pearsonCorr(priceChanges.slice(0, -1), ptsChanges.slice(1));
          formLeadsPrice = formLeadCorr;
          priceLeadsForm = priceLeadCorr;
        }

        const divergences: string[] = [];
        const priceMean = prices.reduce((a, b) => a + b, 0) / prices.length;
        const priceStd = Math.sqrt(prices.reduce((a, b) => a + (b - priceMean) ** 2, 0) / prices.length);
        const ptsMean = cumPts.reduce((a, b) => a + b, 0) / cumPts.length;
        const ptsStd = Math.sqrt(cumPts.reduce((a, b) => a + (b - ptsMean) ** 2, 0) / cumPts.length);

        for (let i = 0; i < gwSnapshots.length; i++) {
          const priceZ = priceStd > 0 ? (prices[i] - priceMean) / priceStd : 0;
          const ptsZ = ptsStd > 0 ? (cumPts[i] - ptsMean) / ptsStd : 0;
          const gap = Math.abs(priceZ - ptsZ);
          if (gap > 1.2) {
            const direction = priceZ > ptsZ ? "price ABOVE form" : "price BELOW form";
            divergences.push(`GW${gwSnapshots[i].gw}: ${direction} (gap: ${gap.toFixed(2)}σ) — ${gwSnapshots[i].result} vs ${gwSnapshots[i].opponent}`);
          }
        }

        const streaks: string[] = [];
        let currentStreak = { type: "", start: 0, count: 0 };
        for (const s of gwSnapshots) {
          const r = s.result.charAt(0);
          if (r === currentStreak.type) {
            currentStreak.count++;
          } else {
            if (currentStreak.count >= 3) {
              const startIdx = gwSnapshots.findIndex(g => g.gw === currentStreak.start);
              const endIdx = startIdx + currentStreak.count - 1;
              const priceMove = endIdx < prices.length ? (prices[endIdx] - prices[startIdx]).toFixed(1) : "?";
              streaks.push(`${currentStreak.count}-match ${currentStreak.type === "W" ? "WIN" : currentStreak.type === "L" ? "LOSS" : "DRAW"} streak GW${currentStreak.start}—GW${gwSnapshots[startIdx + currentStreak.count - 1]?.gw || "?"}: price moved ${priceMove}%`);
            }
            currentStreak = { type: r, start: s.gw, count: 1 };
          }
        }
        if (currentStreak.count >= 3) {
          const startIdx = gwSnapshots.findIndex(g => g.gw === currentStreak.start);
          const endIdx = startIdx + currentStreak.count - 1;
          const priceMove = endIdx < prices.length ? (prices[endIdx] - prices[startIdx]).toFixed(1) : "?";
          streaks.push(`${currentStreak.count}-match ${currentStreak.type === "W" ? "WIN" : currentStreak.type === "L" ? "LOSS" : "DRAW"} streak GW${currentStreak.start}—GW${gwSnapshots[endIdx]?.gw || "?"}: price moved ${priceMove}%`);
        }

        let winPriceAvg = 0, winCount = 0, lossPriceAvg = 0, lossCount = 0, drawPriceAvg = 0, drawCount = 0;
        for (let i = 1; i < gwSnapshots.length; i++) {
          const pChange = prices[i] - prices[i - 1];
          const r = gwSnapshots[i].result.charAt(0);
          if (r === "W") { winPriceAvg += pChange; winCount++; }
          else if (r === "L") { lossPriceAvg += pChange; lossCount++; }
          else { drawPriceAvg += pChange; drawCount++; }
        }

        const sections: string[] = [];
        sections.push(`=== CORRELATION ANALYSIS: ${teamName.toUpperCase()} ===`);
        sections.push(`Data: ${gwSnapshots.length} gameweeks (GW${gwSnapshots[0].gw}—GW${gwSnapshots[gwSnapshots.length - 1].gw})`);
        sections.push(`Current: ${prices[prices.length - 1]}% price, ${cumPts[cumPts.length - 1]} pts`);

        sections.push(`\n— OVERALL CORRELATION —`);
        const corrStrength = Math.abs(overallCorr) > 0.7 ? "STRONG" : Math.abs(overallCorr) > 0.4 ? "MODERATE" : "WEAK";
        const corrDir = overallCorr > 0 ? "POSITIVE" : "NEGATIVE";
        sections.push(`Pearson r = ${overallCorr.toFixed(3)} (${corrStrength} ${corrDir})`);
        sections.push(`Interpretation: ${overallCorr > 0.7 ? "Market price closely tracks on-pitch form" : overallCorr > 0.4 ? "Price partially reflects form, other factors at play" : overallCorr > 0 ? "Weak link — market driven more by external factors than results" : "Inverse relationship — price moves opposite to form"}`);

        sections.push(`\n— LEAD/LAG ANALYSIS —`);
        sections.push(`Form → Price (1-GW lag): r = ${formLeadsPrice.toFixed(3)}`);
        sections.push(`Price → Form (1-GW lag): r = ${priceLeadsForm.toFixed(3)}`);
        if (Math.abs(formLeadsPrice) > Math.abs(priceLeadsForm) + 0.1) {
          sections.push(`VERDICT: Form LEADS price — results drive subsequent price movement. Edge: buy after wins before price catches up.`);
        } else if (Math.abs(priceLeadsForm) > Math.abs(formLeadsPrice) + 0.1) {
          sections.push(`VERDICT: Price LEADS form — market anticipates results. Smart money or fixture-based pricing.`);
        } else {
          sections.push(`VERDICT: No clear lead/lag — price and form move roughly in sync.`);
        }

        if (rollingCorrs.length > 0) {
          sections.push(`\n— ROLLING CORRELATION (${windowSize}-GW windows) —`);
          const maxCorr = rollingCorrs.reduce((a, b) => a.corr > b.corr ? a : b);
          const minCorr = rollingCorrs.reduce((a, b) => a.corr < b.corr ? a : b);
          sections.push(`Strongest: r = ${maxCorr.corr.toFixed(3)} (GW${maxCorr.startGw}—${maxCorr.endGw})`);
          sections.push(`Weakest: r = ${minCorr.corr.toFixed(3)} (GW${minCorr.startGw}—${minCorr.endGw})`);
          const recent = rollingCorrs[rollingCorrs.length - 1];
          sections.push(`Current regime: r = ${recent.corr.toFixed(3)} (GW${recent.startGw}—${recent.endGw}) — ${Math.abs(recent.corr) > 0.6 ? "form-driven" : "external factors dominating"}`);
        }

        sections.push(`\n— RESULT IMPACT ON PRICE —`);
        if (winCount > 0) sections.push(`After WIN: avg price change ${(winPriceAvg / winCount).toFixed(2)}% (${winCount} matches)`);
        if (lossCount > 0) sections.push(`After LOSS: avg price change ${(lossPriceAvg / lossCount).toFixed(2)}% (${lossCount} matches)`);
        if (drawCount > 0) sections.push(`After DRAW: avg price change ${(drawPriceAvg / drawCount).toFixed(2)}% (${drawCount} matches)`);

        if (streaks.length > 0) {
          sections.push(`\n— STREAK ANALYSIS —`);
          sections.push(streaks.join("\n"));
        }

        if (divergences.length > 0) {
          sections.push(`\n— KEY DIVERGENCES (|z-gap| > 1.2σ) —`);
          sections.push(divergences.slice(0, 8).join("\n"));
        }

        try {
          const [book, mktData] = await Promise.all([
            fetchOrderbook(marketId),
            (async () => {
              const mkts = await fetchPolymarketSports();
              return mkts.find((m: any) => String(m.id) === String(marketId));
            })(),
          ]);

          sections.push(`\n— VOLUME & LIQUIDITY —`);
          if (mktData) {
            sections.push(`Total market volume: $${(mktData.volume || 0).toLocaleString()}`);
          }
          if (book) {
            sections.push(`Spread: ${(book.spread * 100).toFixed(2)}¢ (${((book.spread / Math.max(book.midpoint, 0.01)) * 100).toFixed(1)}% of mid)`);

            const sizes = [500, 1000, 2000];
            sections.push(`\nMarket Buy Impact (buying YES):`);
            const buyImpacts = sizes.map(s => computeMarketBuyImpact(book.asks, s));
            for (const impact of buyImpacts) {
              sections.push(`  ${formatImpactLine(impact, book.topAsk)}`);
            }

            sections.push(`Market Sell Impact (selling YES / buying NO):`);
            const sellImpacts = sizes.map(s => computeMarketSellImpact(book.bids, s));
            for (const impact of sellImpacts) {
              sections.push(`  ${formatImpactLine(impact, book.topBid)}`);
            }

            const buy1k = buyImpacts[1];
            const sell1k = sellImpacts[1];
            if (buy1k.fillPct < 50 || sell1k.fillPct < 50) {
              sections.push(`⚠ PHANTOM MARKET — $1K orders cannot fill. Quoted prices are NOT executable.`);
            } else if (buy1k.priceImpact > 10 || sell1k.priceImpact > 10) {
              sections.push(`⚠ SEVERE SLIPPAGE — $1K market order moves price >10%. Limit orders only.`);
            }
          } else {
            sections.push(`Orderbook data unavailable for this market.`);
          }
        } catch {
          sections.push(`\n— VOLUME & LIQUIDITY —`);
          sections.push(`Could not fetch orderbook data.`);
        }

        sections.push(`\n— GW-BY-GW DATA —`);
        for (const s of gwSnapshots) {
          sections.push(`GW${s.gw}: ${s.price}% | ${s.cumPts}pts | ${s.result} vs ${s.opponent}`);
        }

        return sections.join("\n");
      } catch (e: any) {
        return `Correlation analysis failed: ${e.message}`;
      }
    }

    default:
      return `Unknown tool: ${toolName}`;
  }
}

export type IntentClassification = "simple_lookup" | "comparative_analysis" | "complex_strategy";

export function classifyIntent(message: string, hasTeamId: boolean): IntentClassification {
  const lower = message.toLowerCase();

  const complexPatterns = [
    /\b(strategy|plan|wildcard|free\s*hit|bench\s*boost|triple\s*cap|chip|season|long[\s-]?term)\b/,
    /\b(rank|climb|catch|gap|mini[\s-]?league|rival|opponent|differential|template)\b/,
    /\b(dgw|bgw|double|blank|gameweek\s*plan|schedule|rotation)\b/,
    /\b(captain|captaincy)\b.*\b(strategy|analysis|options)\b/,
    /\b(best|optimal|ideal)\b.*\b(squad|team|lineup|formation)\b/,
    /\b(multiple|several|which)\b.*\b(transfer|move|change)\b/,
  ];

  const comparativePatterns = [
    /\bvs\b|\bversus\b|\bcompare\b|\bcomparison\b/,
    /\b(or|better|worse|prefer|replace|swap|instead|alternative)\b/,
    /\bshould\s+i\s+(get|buy|sell|keep|transfer|pick|start|bench|captain)\b/,
    /\b(transfer|sell|drop|remove)\b.*\b(for|with|to|replace)\b/,
    /\bwho\b.*\b(better|best|pick|start|captain)\b/,
  ];

  for (const p of complexPatterns) {
    if (p.test(lower)) return "complex_strategy";
  }

  if (hasTeamId && /\b(my\s+team|my\s+squad|advice|suggest|recommend|what\s+should)\b/.test(lower)) {
    return "complex_strategy";
  }

  for (const p of comparativePatterns) {
    if (p.test(lower)) return "comparative_analysis";
  }

  return "simple_lookup";
}

// Returns the model to use for a given intent. Currently all intents use the same model;
// extend this if intent-specific model routing is needed in the future.
export function getModelForIntent(_intent: IntentClassification): string {
  return "claude-opus-4-6";
}

export interface FirewallResult {
  passed: boolean;
  flags: string[];
  cleanedResponse: string;
}

export function runHallucinationFirewall(response: string, toolResults: string[]): FirewallResult {
  const flags: string[] = [];
  let cleaned = response;
  const allToolData = toolResults.join("\n").toLowerCase();

  const pricePattern = /£(\d+\.\d)m/g;
  let match;
  while ((match = pricePattern.exec(response)) !== null) {
    const price = match[1];
    if (!allToolData.includes(`£${price}m`) && !allToolData.includes(`${price}m`)) {
      flags.push(`Unverified price: £${price}m`);
    }
  }

  const goalPattern = /(\d+)\s*goals?\b/gi;
  while ((match = goalPattern.exec(response)) !== null) {
    const count = match[1];
    if (parseInt(count) > 0 && !allToolData.includes(`g: ${count}`) && !allToolData.includes(`${count}g`) && !allToolData.includes(`goals: ${count}`)) {
      flags.push(`Unverified goal count: ${count}`);
    }
  }

  const assistPattern = /(\d+)\s*assists?\b/gi;
  while ((match = assistPattern.exec(response)) !== null) {
    const count = match[1];
    if (parseInt(count) > 0 && !allToolData.includes(`a: ${count}`) && !allToolData.includes(`${count}a`) && !allToolData.includes(`assists: ${count}`)) {
      flags.push(`Unverified assist count: ${count}`);
    }
  }

  const pctPattern = /(\d+\.?\d*)%\s*(owned|ownership|selected)/gi;
  while ((match = pctPattern.exec(response)) !== null) {
    const pct = match[1];
    if (!allToolData.includes(`${pct}%`) && !allToolData.includes(`own: ${pct}`)) {
      flags.push(`Unverified ownership: ${pct}%`);
    }
  }

  const wrongPositionPattern = /WRONG POSITION|different position type|can't swap.*position|cannot swap.*position/gi;
  if (wrongPositionPattern.test(response)) {
    const positionNames = ["GKP", "DEF", "MID", "FWD"];
    const playersInResponse = response.match(/\b[A-Z][a-z]+(?:\s[A-Z][a-z]+)?\b/g) || [];
    flags.push(`Position mismatch claim detected — verify both players' positions from tool data before claiming incompatibility`);
  }

  const toolNumbers = new Set<string>();
  const numExtractor = /\d+\.\d{2,}/g;
  let numMatch;
  while ((numMatch = numExtractor.exec(allToolData)) !== null) {
    toolNumbers.add(numMatch[0]);
  }

  const correlationPattern = /r\s*[=≈]\s*-?(\d+\.\d{2,})/gi;
  while ((match = correlationPattern.exec(response)) !== null) {
    const numericVal = match[1];
    if (!toolNumbers.has(numericVal) && !allToolData.includes(numericVal)) {
      flags.push(`Unverified correlation coefficient: r=${numericVal}`);
    }
  }

  const sigmaPattern = /(\d+\.?\d*)\s*[-–—]?\s*sigma\b/gi;
  while ((match = sigmaPattern.exec(response)) !== null) {
    const val = match[1];
    if (!toolNumbers.has(val) && !allToolData.includes(val)) {
      flags.push(`Unverified sigma value: ${val}-sigma`);
    }
  }

  const sigmaSymPattern = /(\d+\.\d+)σ/g;
  while ((match = sigmaSymPattern.exec(response)) !== null) {
    const val = match[1];
    if (!toolNumbers.has(val) && !allToolData.includes(val)) {
      flags.push(`Unverified σ value: ${val}σ`);
    }
  }

  const gwStreakPattern = /GW\s*(\d+)\s*[-–—]\s*(\d+)\s+(draw|win|loss|losing|unbeaten)\s+streak/gi;
  while ((match = gwStreakPattern.exec(response)) !== null) {
    const streakType = match[3].toLowerCase();
    if (!allToolData.includes(`gw${match[1]}`) || !allToolData.includes(streakType)) {
      flags.push(`Unverified GW streak claim: ${match[0].trim()}`);
    }
  }

  const scorelinePattern = /\b([A-Z][a-z]{2,}(?:\s[A-Z][a-z]+)?)\s+(\d)\s*[-–—]\s*(\d)\b/g;
  while ((match = scorelinePattern.exec(response)) !== null) {
    const score = `${match[2]}-${match[3]}`;
    const team = match[1].toLowerCase();
    if (!allToolData.includes(team) || !allToolData.includes(score)) {
      flags.push(`Unverified match scoreline: ${match[0]}`);
    }
  }

  const formLeadsPattern = /form[-\s]leads[-\s]price/gi;
  if (formLeadsPattern.test(response) && !allToolData.includes("form lead") && !allToolData.includes("lead/lag") && !allToolData.includes("form-leads-price")) {
    flags.push(`Unverified form-leads-price claim without tool data`);
  }

  const narrativePatterns = [
    /historically\s+(tend|have|punch|grind|struggle)/gi,
    /compact\s+defensive\s+setup/gi,
    /traditionally\s+(strong|weak|poor)/gi,
    /known\s+for\s+(their|being)/gi,
  ];

  for (const pattern of narrativePatterns) {
    if (pattern.test(response)) {
      flags.push(`Narrative language detected: possible fabrication`);
    }
  }

  const pointsGapPattern = /(\d+)[-–—\s]point\s+(?:deficit|gap|lead|advantage|behind|ahead|clear)/gi;
  while ((match = pointsGapPattern.exec(response)) !== null) {
    const gap = match[1];
    if (!allToolData.includes(`pts:${gap}`) && !allToolData.includes(`pts: ${gap}`)) {
      const ptsValues = allToolData.match(/pts:\s*(\d+)/gi) || [];
      const ptsList = ptsValues.map((p: string) => parseInt(p.replace(/pts:\s*/i, "")));
      const validGaps = new Set<number>();
      for (let i = 0; i < ptsList.length; i++) {
        for (let j = i + 1; j < ptsList.length; j++) {
          validGaps.add(Math.abs(ptsList[i] - ptsList[j]));
        }
      }
      if (!validGaps.has(parseInt(gap))) {
        flags.push(`Unverified points gap: ${gap}-point claim doesn't match standings data`);
      }
    }
  }

  const gamesRemainingPattern = /(\d+)\s+(?:games?|matches?|fixtures?)\s+(?:to play|remaining|left)/gi;
  while ((match = gamesRemainingPattern.exec(response)) !== null) {
    const remaining = parseInt(match[1]);
    const playedValues = allToolData.match(/p:\s*(\d+)/gi) || [];
    const playedList = playedValues.map((p: string) => parseInt(p.replace(/p:\s*/i, "")));
    if (playedList.length > 0) {
      const validRemaining = new Set(playedList.map(p => 38 - p));
      if (!validRemaining.has(remaining)) {
        flags.push(`Unverified games remaining: ${remaining} doesn't match 38 minus played count`);
      }
    }
  }

  const gwFixturePattern = /GW\s*(\d+)[\s:]*(?:\([^)]*\)\s*)?([A-Z][a-z]+(?:\s[A-Z][a-z]+)*)\s*\(([HA])\)/gi;
  while ((match = gwFixturePattern.exec(response)) !== null) {
    const gwNum = match[1];
    const opponent = match[2].toLowerCase();
    const gwRef = `gw${gwNum}`;
    if (!allToolData.includes(gwRef)) {
      flags.push(`Unverified GW reference: GW${gwNum} not found in tool data`);
    }
  }

  const wonXofYPattern = /won\s+(\d+)\s+of\s+(?:their\s+)?(?:last\s+)?(\d+)/gi;
  while ((match = wonXofYPattern.exec(response)) !== null) {
    const wonCount = match[1];
    const total = match[2];
    if (!allToolData.includes(`w:${wonCount}`) && !allToolData.includes(`w: ${wonCount}`)) {
      flags.push(`Unverified win record: "won ${wonCount} of ${total}" not traceable to tool data`);
    }
  }

  const monteCarloPatterns = [
    /(\d+\.?\d*)\s*%?\s*(?:monte\s*carlo|model\s+probability|simulation|simulated)/gi,
    /(?:monte\s*carlo|model\s+probability|simulation)\s*(?:of\s+)?(\d+\.?\d*)\s*%/gi,
    /(\d+\.?\d*)\s*%\s+(?:model\s+)?(?:probability|chance|odds|likelihood)\s+(?:of|to|for)\s+(?:winning|title|relegation|top)/gi,
  ];
  const hasProjectionData = allToolData.includes("project_league_table") || allToolData.includes("monte carlo") || allToolData.includes("simulation") || allToolData.includes("projected probability");
  for (const pattern of monteCarloPatterns) {
    while ((match = pattern.exec(response)) !== null) {
      if (!hasProjectionData) {
        flags.push(`Fabricated model probability: ${match[1] || match[0]}% claimed without projection tool data`);
        break;
      }
    }
  }

  const crowdSignalPatterns = [
    /ownership[_\s]?slope\s*(?:of\s+)?[-+]?(\d+\.?\d*)\s*%/gi,
    /(?:crowd|fpl\s+managers?)\s+(?:are\s+)?(?:accumulating|distributing|dumping|buying\s+into)/gi,
    /transfer[_\s]?(?:momentum|acceleration)\s*(?:of\s+)?[-+]?(\d[\d,]*)/gi,
  ];
  const hasCrowdData = allToolData.includes("CROWD INTELLIGENCE") || allToolData.includes("ownership_slope") || allToolData.includes("get_fpl_crowd_signals");
  for (const pattern of crowdSignalPatterns) {
    if (pattern.test(response) && !hasCrowdData) {
      flags.push(`Fabricated crowd signal data: ownership/transfer trajectory claimed without calling get_fpl_crowd_signals`);
      break;
    }
  }

  const streakPattern = /(\d+)\s+(?:draws?|losses|wins?)\s*(?:\+|and|,)\s*(\d+)\s+(?:draws?|losses|wins?)\s+in\s+(?:a\s+)?(\d+)[-\s](?:match|game)/gi;
  while ((match = streakPattern.exec(response)) !== null) {
    flags.push(`Fabricated streak narrative: "${match[0]}" — only W/D/L totals are available from standings`);
  }

  const gameInHandPattern = /(?:game|match)\s+in\s+hand/gi;
  if (gameInHandPattern.test(response)) {
    const playedValues = allToolData.match(/p:\s*(\d+)/gi) || [];
    const playedList = playedValues.map((p: string) => parseInt(p.replace(/p:\s*/i, "")));
    const uniquePlayed = new Set(playedList);
    if (uniquePlayed.size <= 1) {
      flags.push(`Fabricated games-in-hand claim: all teams have same played count in standings`);
    }
  }

  const priceHistoryPattern = /(?:peaked?\s+(?:at|of)\s+\d+\.?\d*c?\s+in\s+GW|corrected\s+from\s+(?:the\s+)?GW\s*\d+|GW\s*\d+\s+peak\s+of\s+\d+|since\s+GW\s*\d+\s+(?:peak|high|low))/gi;
  if (priceHistoryPattern.test(response)) {
    flags.push(`Fabricated price history: no tool returns historical GW-indexed price data`);
  }

  const extendGapPattern = /(?:extend|widen|increase|grow)\s+(?:the\s+)?(?:effective\s+)?(?:gap|lead|advantage)\s+to\s+(\d+)\s*(?:pts?|points?)/gi;
  if (extendGapPattern.test(response)) {
    flags.push(`Fabricated projected gap: speculative future gap, not from tool data`);
  }

  const overPricedPattern = /(\d+\.?\d*)x\s+overpriced/gi;
  while ((match = overPricedPattern.exec(response)) !== null) {
    if (!allToolData.includes("overpriced") && !allToolData.includes(match[1])) {
      const hasEVData = allToolData.includes("expected value") || allToolData.includes("ev:") || allToolData.includes("model probability");
      if (!hasEVData) {
        flags.push(`Fabricated overpricing claim: ${match[1]}x without EV computation tool data`);
      }
    }
  }

  if (flags.length > 0) {
    console.log(`[firewall] ${flags.length} flags: ${flags.join("; ")}`);
  }

  return {
    passed: flags.length === 0,
    flags,
    cleanedResponse: cleaned,
  };
}
