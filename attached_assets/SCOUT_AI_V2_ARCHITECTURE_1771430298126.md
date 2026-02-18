# Scout AI v2 — FPL Agent Architecture

## Overview

Scout AI is a Premier League-focused conversational AI agent operating in two modes: **Scout** (FPL fantasy advisor) and **Moneyball** (quantitative prediction market analyst). Built on Anthropic's Claude API with a unified tool-use architecture where every data claim must originate from a live tool call.

This is a ground-up redesign applying lessons from v1: better data abstractions, tiered caching, source fallback chains, server-side history, rate limiting, and a more robust hallucination firewall.

---

## Architecture

```
User message
  ↓
streamScoutResponse() — server/scout.ts
  ↓
1. Build seed context (user's FPL team if team_id provided)
2. Classify intent → pick model
3. Build system prompt (Scout or Moneyball)
4. Enter tool loop (max 15 iterations):
   ├── Stream Claude response
   ├── If tool_use blocks detected:
   │   ├── trade_signal → render structured card inline
   │   └── all others → executeScoutTool() → return result to Claude
   └── If end_turn or no tool_use → break
5. Run hallucination firewall on final response
6. Stream to client via SSE
```

### Seed Context

Before the conversation starts, `buildSeedContext()` fetches the user's FPL state (if team_id provided):
- Current gameweek, next gameweek, deadline timestamp
- Team name, manager name, overall rank, overall points
- Bank balance, team value, free transfers available
- Current GW starting XI with captain/vice-captain markers, bench order
- Active chip (if any)
- Mini-league memberships with current rank
- Chips used (with GW) and chips remaining
- Recent transfer history (last GW)

Injected as a fake user→assistant exchange so Claude has context without the user needing to provide it.

---

## Two Modes

### Scout Mode (default)
- **Persona**: War room commander for FPL decisions
- **Tone**: Bloomberg terminal — authoritative, measured, concise
- **Focus**: Squad management, transfers, captaincy, fixtures, chip strategy, mini-league tactics
- **Intent routing**: Uses `classifyIntent()` to determine complexity
  - `simple_lookup` → basic player/fixture queries
  - `comparative_analysis` → player comparisons, transfer decisions, captain picks
  - `complex_strategy` → wildcard planning, chip strategy, multi-transfer moves, mini-league tactics
- **Model**: Claude Opus 4.6 for all intents

### Moneyball Mode
- **Persona**: Quantitative sports trading analyst with a PhD in Applied Mathematics
- **Tone**: Quant desk — precise, mathematical, zero narrative
- **Intent**: Always forced to `complex_strategy` (uses Opus 4.6)
- **Focus**: Polymarket prediction market trading — EV, Kelly criterion, correlation analysis, market microstructure
- **Key difference**: Moneyball always gets the full quantitative toolkit and the mathematical framework system prompt

---

## Data Sources

### FPL API — Primary (Single Official Source)

| Endpoint | Path | Data | Notes |
|---|---|---|---|
| **Bootstrap** | `/api/bootstrap-static/` | All players, teams, events, element types, game settings | The motherlode. Cache aggressively. |
| **Fixtures** | `/api/fixtures/` | All season fixtures with scores, FDR, kickoff times | Includes finished + upcoming |
| **Live** | `/api/event/{gw}/live/` | Live GW player stats (points, minutes, goals, assists, bonus) | Only useful during active GW |
| **Entry** | `/api/entry/{id}/` | Manager profile, current/past season history, leagues | |
| **Picks** | `/api/entry/{id}/event/{gw}/picks/` | GW squad selection, captain, bench, chip, transfers | |
| **History** | `/api/entry/{id}/history/` | Season GW-by-GW history, chip usage, overall rank progression | |
| **Transfers** | `/api/entry/{id}/transfers/` | Full transfer history (in/out/cost per GW) | |
| **League Standings** | `/api/leagues-classic/{id}/standings/` | League rankings, points, GW scores | Paginated (50 per page) |
| **Element Summary** | `/api/element-summary/{id}/` | Player's fixture list + past season history | Per-player deep dive |
| **Event Live** | `/api/event/{gw}/live/` | All player live stats for a GW | |

**Reliability note**: The FPL API is a single official source with no fallback. It's generally stable but can go down during high traffic (deadline rushes, price change windows). Build retry logic with exponential backoff (3 attempts, 1s/2s/4s delays).

### FPL API — Derived / Computed

| Data Point | Source | Computation |
|---|---|---|
| **Sell price** | Bootstrap (now_cost) + Transfers | `purchase_price + floor((current_price - purchase_price) / 2)` |
| **Effective ownership** | League standings + Picks | Per-player ownership count within mini-league / total managers |
| **DGW/BGW detection** | Fixtures | Teams with 2+ fixtures in a GW (DGW) or 0 fixtures (BGW) |
| **Form trend** | Bootstrap (form field) + Element Summary | Rolling average, but also compute custom 5-GW rolling from history |
| **xG/xA/xGI** | Bootstrap | Direct fields: `expected_goals`, `expected_assists`, `expected_goal_involvements` |
| **ICT Index** | Bootstrap | `ict_index` (Influence + Creativity + Threat composite) |
| **Price change probability** | Bootstrap (transfers_in/out_event) | Not officially provided — derive from transfer velocity vs thresholds |

### Prediction Markets

| Source | Endpoint | Data | Cache TTL |
|---|---|---|---|
| **Polymarket Gamma API** | `gamma-api.polymarket.com/events` | EPL match markets, futures (title, relegation, top 4), player props | 5 min |
| **Polymarket CLOB API** | `clob.polymarket.com/book` | Orderbook, price history, volume | 30 sec (book), 2 min (prices) |

### Supplementary

| Source | Data | Access | Notes |
|---|---|---|---|
| **The Odds API** | Aggregated bookmaker lines (match odds, BTTS, O/U, correct score) | Free tier: 500 req/mo | Cross-reference with Polymarket for edge detection |
| **Understat** | xG, xA, xPts per match, shot maps | Scrape | Better xG model than FPL's built-in. Optional enhancement. |

---

## Tools (21 total)

### FPL Data Tools (11)

| # | Tool | Purpose | Key Data Returned |
|---|---|---|---|
| 1 | `get_player_stats` | Detailed stats for one or more players | Price, form, total points, xG/xA/xGI, ownership%, ICT, status/news, chance of playing, minutes, goals, assists, clean sheets, bonus, next 5 fixtures with FDR |
| 2 | `get_player_history` | GW-by-GW history for specific players | Points, minutes, goals, assists, clean sheets, bonus, opponent, home/away per GW |
| 3 | `get_fixture_difficulty` | Upcoming FDR for specified teams | Next N fixtures (or all remaining) with opponent, home/away, FDR (1-5), kickoff time, DGW/BGW flags |
| 4 | `get_user_team` | User's current FPL squad | Starting XI, bench (with order), captain/VC, bank, team value, sell prices, free transfers, chips available/used, recent transfers, blocked clubs (3/3 limit) |
| 5 | `get_mini_league` | Mini-league standings and rival squads | Rankings, total points, GW scores, squad compositions for top N managers |
| 6 | `get_injury_news` | All flagged players | Status (available/doubt/injured/suspended/not available), news text, chance of playing %, ownership% |
| 7 | `get_ownership_eo` | Ownership percentages and transfer activity | Global ownership%, transfers in/out this GW, net transfers, price rise/fall risk |
| 8 | `compare_players` | Side-by-side comparison of 2-5 players | All key metrics + upcoming fixtures with FDR + form trend + xG/xA comparison |
| 9 | `get_standings_results` | Current PL table and recent match results | Full standings (pts, W/D/L, GF, GA, GD, form string) + last 5 matchday results with scores |
| 10 | `get_transfer_suggestions` | Transfer targets for a position/budget | Players filtered by position and max price, sorted by form/xGI, with fixture difficulty context |
| 11 | `get_dgw_bgw_intel` | Double/Blank GW intelligence | Teams confirmed/expected for DGW or BGW, fixture lists, relevant deadlines, chip strategy implications |

### Opponent Modelling Tools (3)

| # | Tool | Purpose | Key Data Returned |
|---|---|---|---|
| 12 | `predict_rival_transfers` | Predict rival managers' likely moves | Squad weaknesses (injuries, poor form, bad fixtures), likely transfer targets, transfer patterns |
| 13 | `get_chip_tracker` | Track chip usage across mini-league | Used chips (with GW) and remaining chips per rival manager |
| 14 | `get_effective_ownership` | Calculate EO within a mini-league | Per-player ownership count, captaincy rate, EO% relative to mini-league |

### Quantitative Trading Tools (7)

| # | Tool | Purpose | Key Data Returned |
|---|---|---|---|
| 15 | `get_prediction_markets` | Live Polymarket odds for EPL | Market names, YES/NO prices, volume, price changes — match outcomes, title, top 4, relegation |
| 16 | `trade_signal` | Structured trade recommendation | Type (BUY_YES/BUY_NO/SELL/HEDGE/AVOID), market, prices, confidence, edge, mispricing verdict, entry/exit/stop, catalysts, reasoning |
| 17 | `analyze_price_form_correlation` | Statistical correlation: team on-pitch form vs market price | Pearson r, rolling 5-GW windows, lead/lag analysis (form→price vs price→form), z-score divergences (|gap| > 1.2σ), streak analysis, result impact on price, volume + orderbook depth |
| 18 | `scan_pl_correlations` | Broad market scan across all PL teams | Per-team correlation, divergence score (z-score gap), form trend, volume, orderbook depth — ranked by absolute divergence, top 5 with liquidity tags |
| 19 | `compute_expected_value` | EV calculation for a market position | EV per unit, ROI%, edge, confidence-adjusted EV, Sharpe ratio, risk assessment, verdict (POSITIVE/MARGINAL/NEGATIVE) |
| 20 | `kelly_criterion` | Optimal position sizing | Full/half/quarter Kelly fractions, stakes, risk-of-ruin, max drawdown, correlated exposure adjustment |
| 21 | `get_orderbook_depth` | Live orderbook for a specific market | Bid/ask spread, depth in USD, top 5 levels, depth within 5%, imbalance, liquidity grade (HIGH/MODERATE/LOW/VERY LOW) |

---

## Tool Execution Details

### `get_player_stats`
- **Fuzzy name matching** with scoring:
  - Exact match: 100
  - Initial + surname (e.g. "M Salah"): 90
  - First initial + surname partial: 85
  - Surname only: 70
  - Partial match (3+ chars): 50/40/30
- **Alias table** for common names:
  ```
  "Salah" → Mohamed Salah
  "Haaland" → Erling Haaland
  "Bruno" → Bruno Fernandes (flag ambiguity if Bruno G also relevant)
  "Trent" / "TAA" → Trent Alexander-Arnold
  "KDB" → Kevin De Bruyne
  "Saka" → Bukayo Saka
  "Foden" → Phil Foden
  "Son" → Heung-Min Son
  "Watkins" → Ollie Watkins
  ```
- Returns multiple matches when ambiguous (up to 5) with `_match_note`
- Fetches next 5 upcoming fixtures with FDR for each player's team
- Source: Bootstrap → Element Summary for deeper fixture data

### `get_user_team`
**Data pipeline:**
1. Fetch `/api/entry/{team_id}/` → manager info, leagues
2. Fetch `/api/entry/{team_id}/event/{current_gw}/picks/` → squad, captain, bench
3. Handle **Free Hit detection**: if FH active, use previous GW picks for "real" squad context
4. Cross-reference with Bootstrap → compute sell prices per player:
   - `sell_price = purchase_price + floor((current_price - purchase_price) / 2)`
5. Identify **blocked clubs**: teams already at 3/3 player limit
6. Fetch `/api/entry/{team_id}/history/` → chips used (with GW), chips remaining
7. Fetch recent transfer history from previous GW
8. Return: starting XI (with positions, prices, form), bench (ordered), captain/VC, bank, team value, sell prices, free transfers, chip status, blocked clubs

### `get_fixture_difficulty`
- Resolves team names via fuzzy matching (short names: ARS, LIV, MCI; full names; common variants)
- `max_fixtures=0` returns ALL remaining fixtures through end of season
- **DGW detection**: team has 2+ fixtures in a single GW
- **BGW detection**: team has 0 fixtures in a GW (cup/scheduling conflict)
- Returns per-fixture: opponent, home/away, FDR (1-5), kickoff time, GW number

### `get_mini_league`
**Data pipeline:**
1. Fetch `/api/leagues-classic/{league_id}/standings/` → top N managers (paginated, 50/page)
2. For each rival (top 10 by default):
   - Fetch `/api/entry/{id}/event/{current_gw}/picks/` → their squad
   - Cross-reference with Bootstrap → player names, positions, prices
3. Return: ranked standings with total points, GW score, squad compositions
4. Used by opponent modelling tools as upstream data

### `get_transfer_suggestions`
**Data pipeline:**
1. Input: position filter (GK/DEF/MID/FWD), max price, optional min ownership threshold
2. Fetch all players at position from Bootstrap
3. Filter by: price ≤ max, status = available, minutes > 0 in last 5 GWs
4. Score by composite: form (30%), xGI per 90 (25%), fixture difficulty next 5 (25%), ownership trend (10%), ICT (10%)
5. Fetch next 5 fixtures for each candidate's team
6. Return top 10 sorted by composite score, with per-player breakdown

### `get_dgw_bgw_intel`
**Data pipeline:**
1. Fetch all fixtures → group by GW
2. Identify DGW teams: teams appearing 2+ times in any future GW
3. Identify BGW teams: teams with 0 fixtures in any future GW
4. Cross-reference with known cup/rescheduling patterns
5. Return: confirmed DGWs/BGWs, expected (unconfirmed) DGWs/BGWs, affected teams, fixture lists, relevant chip strategy notes

### `predict_rival_transfers`
**Data pipeline:**
1. Fetch rival's current squad via `get_mini_league` data
2. Identify weaknesses:
   - Injured/suspended players in starting XI
   - Players with upcoming FDR 5 fixtures
   - Players with form < 3.0 over last 5 GWs
   - Players on BGW teams (if upcoming BGW)
3. Identify likely targets:
   - High-form players at same position within budget
   - Players trending in global transfers (high transfers_in_event)
   - DGW players if upcoming DGW
4. Factor in rival's transfer patterns from history (aggressive vs conservative)
5. Return: predicted transfers out, predicted transfers in, confidence level

### `get_effective_ownership`
**Data pipeline:**
1. Fetch all squads in mini-league (via `get_mini_league`)
2. For each player: count how many managers own them, who captains them
3. Compute: `EO% = (ownership_count + captain_count) / total_managers × 100`
4. Return: per-player EO%, captaincy rate, differential picks (owned by user but <20% EO)

### `analyze_price_form_correlation` (Moneyball)
**Data pipeline:**
1. `fetchTeamSeasonPoints(teamName)` → per-GW cumulative points, results (W/D/L), opponents, goals scored/conceded
2. `fetchPriceHistory(marketId, "ALL")` → full price history from CLOB API
3. Align price to gameweek kickoff timestamps (nearest-point matching within 24hr window)
4. Compute:
   - **Overall Pearson r**: correlation between cumulative form and price
   - **Rolling 5-GW windows**: detect regime changes (correlation shifts)
   - **Lead/lag analysis**: does form lead price (market slow to react) or price lead form (market pricing in information)?
   - **Z-score divergences**: normalize both series, flag |gap| > 1.2σ as potential mispricings
   - **Streak analysis**: how do 3+ game win/loss streaks affect price movement magnitude?
   - **Result impact**: average price change after W/D/L
5. Fetch orderbook depth and volume for liquidity context
6. Return: all computed metrics + liquidity assessment + divergence flags

### `scan_pl_correlations` (Moneyball)
**Data pipeline:**
1. Fetch all active EPL-tagged Polymarket markets
2. For each team with a market: fetch season points + price history
3. Compute: overall correlation, recent correlation (last 5 GW), divergence score (z-score gap)
4. Rank by absolute divergence (largest potential mispricing first)
5. For top 5 opportunities: fetch live orderbook depth → tag liquidity:
   - **HIGH-LIQ**: >$5K depth, >20 levels, <2¢ spread
   - **MED-LIQ**: >$1K, >10 levels, <5¢ spread
   - **LOW-LIQ**: >$200, >4 levels
   - **ILLIQUID**: everything else
6. Flag markets with < $10K total volume
7. Return: ranked opportunities with correlation, divergence, liquidity, volume

### Monte Carlo: `project_league_table`
**Algorithm:**
1. Initialize all 20 teams at 0 points
2. Process finished fixtures → compute actual standings (pts, GF, GA, GD, played)
3. Compute per-team strength:
   - `formStrength = last_10_match_avg_pts / 3` (normalized 0-1)
   - `attack = (GF / played) × (0.5 + 0.5 × formStrength)`
   - `defense = (GA / played) × (1.5 - 0.5 × formStrength)`
4. For each simulation (default 1000, max 5000):
   - For each remaining fixture:
     - `λ_home = homeAttack × awayDefense / 1.3 × 1.25` (home advantage)
     - `λ_away = awayAttack × homeDefense / 1.3 × 0.95`
     - Simulate goals via `Poisson(λ)` for each team
     - Assign 3/1/0 points
   - Compute final standings (pts, GD, GF as tiebreakers)
5. Aggregate across all simulations:
   - Title %
   - Top 4 % (Champions League)
   - Top 6 % (Europa spots)
   - Relegation % (bottom 3)
   - Projected points: mean ± std, 95% CI
6. Return: per-team probabilities + projected points table

### `compute_expected_value`
- `EV = P(win) × profit - P(lose) × stake`
- Confidence-adjusted probability: `P_adj = 0.5 + (P_true - 0.5) × confidence`
- Risk metrics: standard deviation, Sharpe-like ratio
- **EPL-specific**: cross-reference with bookmaker implied probability (via The Odds API) for edge validation
- Verdict: POSITIVE EV (edge > 3pp), MARGINAL EV (1-3pp), NEGATIVE EV (<1pp)

### `kelly_criterion`
- Full Kelly: `f* = (bp - q) / b` where `b = (1/impliedP) - 1`
- Recommends half Kelly (standard) and quarter Kelly (conservative)
- Adjusts for existing correlated exposure (e.g. if long on Arsenal title, reduce Arsenal match line sizing)
- Risk analysis: 5-consecutive-loss probability, bets to 50% drawdown

### `get_orderbook_depth`
**Data pipeline:**
1. Resolve market ID → CLOB token ID
2. Fetch `https://clob.polymarket.com/book?token_id={tokenId}` (30s cache)
3. Parse bids/asks → compute spread, midpoint, total depth, depth within 5% of best, imbalance
4. Grade liquidity:
   - **HIGH**: >$5K depth, >20 levels, <2¢ spread
   - **MODERATE**: >$1K, >10 levels, <5¢ spread
   - **LOW**: >$200, >4 levels
   - **VERY LOW**: everything else
5. Warnings for wide spreads (>3¢) and thin books
6. **EPL note**: match outcome markets have decent liquidity; title/relegation futures are thinner; player prop markets are often VERY LOW

### `trade_signal`
- Not executed server-side — JSON payload rendered as structured card in chat UI
- Required fields:
  - `type`: BUY_YES / BUY_NO / SELL / HEDGE / COMPARE / AVOID
  - `market`: market name
  - `market_id`: Polymarket market ID
  - `confidence`: 0-1 scale
  - `edge`: percentage points
  - `mispricing_verdict`: one-line summary
  - `trade_type`: OUTRIGHT / HEDGE / CORRELATION
  - `entry_price`: recommended entry
  - `exit_targets`: array of price targets
  - `stop_loss`: exit price on loss
  - `key_catalysts`: array of upcoming events that could move the market
  - `reasoning`: multi-sentence thesis

---

## Intent Classification

| Intent | Trigger Patterns | Model |
|---|---|---|
| `complex_strategy` | strategy, plan, wildcard, free hit, bench boost, triple captain, chip, captain strategy, mini-league, rival, dgw, bgw, optimal squad, multiple transfers, season plan | Opus 4.6 |
| `comparative_analysis` | vs, compare, should I get/buy/sell/transfer, transfer X for Y, who is better, captain X or Y | Opus 4.6 |
| `simple_lookup` | Everything else | Opus 4.6 |

**Special rules:**
- If `teamId` present and message matches "my team/squad/advice/suggest/recommend/review" → upgrade to `complex_strategy`
- Moneyball mode → always `complex_strategy`

---

## Hallucination Firewall

### Checks Performed

| Check | Pattern | Regex | Action |
|---|---|---|---|
| **Price** | `£X.Xm` | `/£\d+\.\d+m/g` | Verify appears in tool data |
| **Goals** | `N goals` | `/(\d+)\s*goals?/gi` | Verify in tool data |
| **Assists** | `N assists` | `/(\d+)\s*assists?/gi` | Verify in tool data |
| **Clean sheets** | `N clean sheets` | `/(\d+)\s*clean\s*sheets?/gi` | Verify in tool data |
| **Ownership** | `N% owned/ownership` | `/(\d+\.?\d*)%\s*(owned\|ownership)/gi` | Verify in tool data |
| **FDR** | `FDR N` or `difficulty N` | `/FDR\s*[=:]?\s*(\d)/gi` | Verify in tool data |
| **Points** | `N points` (in player context) | `/(\d+)\s*points?/gi` | Verify in tool data |
| **Form** | `form of X.X` | `/form\s*(of\|:)?\s*(\d+\.?\d*)/gi` | Verify in tool data |
| **Position** | Position assignment | `/(goalkeeper\|defender\|midfielder\|forward)/gi` | Verify against player data |
| **Correlation** | `r = X.XXX` | `/r\s*=\s*-?\d+\.\d+/g` | Verify numeric value in tool data |
| **Sigma** | `X.X-sigma` or `X.Xσ` | `/\d+\.?\d*[-\s]?(?:sigma\|σ)/gi` | Verify in tool data |
| **GW streak** | `GWX-Y win/loss/draw streak` | `/GW\d+-\d+\s*(win\|loss\|draw\|unbeaten)\s*streak/gi` | Verify both GW numbers and streak type |
| **Scoreline** | `Team X-Y` | `/[A-Z][a-z]+\s+\d+-\d+/g` | Verify team and score in tool data |
| **Form-leads-price** | `form-leads-price` | Literal match | Verify lead/lag data exists |
| **Narrative** | Fabrication indicators | `/historically tend\|compact defensive\|traditionally strong\|known for being\|usually perform\|tends to struggle/gi` | Flag as possible fabrication |

### Firewall Behavior
- **0 flags**: response passes cleanly
- **1 flag**: logged server-side, no user-facing action
- **2+ flags**: appends disclaimer: *"⚠ Warning: Some statistics in this response could not be verified against live data. Please verify key numbers before making decisions."*

### v2 Improvements Over v1
- **Regex patterns included** in firewall definition (v1 used prose descriptions)
- **New checks**: clean sheets, FDR values, form values, points totals
- **Structured logging**: each flag includes check type, extracted value, expected source tool, match/no-match result
- **Future consideration**: second LLM pass for qualitative claim verification (expensive but catches narrative fabrication that regex misses)

---

## Caching Strategy

### Tiered TTL Design

| Data | TTL | Storage | Max Entries | Eviction |
|---|---|---|---|---|
| Bootstrap (all players/teams) | 5 min | In-memory singleton | — | Full refresh |
| Player index (name→id map) | 5 min | Derived from Bootstrap | — | Rebuilds with Bootstrap |
| Fixtures | 5 min | In-memory singleton | — | Full refresh |
| Live GW stats | 30 sec | Map | 50 | LRU |
| Final GW stats | 1 hour | Map | 200 | LRU |
| Entry (manager profile) | 5 min | Map | 100 | LRU |
| Picks (squad selection) | 5 min | Map | 200 | LRU |
| League standings | 5 min | Map | 50 | LRU |
| Intel feed | 5 min | In-memory singleton | — | Full refresh |
| Polymarket markets | 5 min | In-memory singleton | — | Full refresh |
| Price history | 2 min | Map | 200 | LRU |
| Orderbook | 30 sec | Map | 100 | LRU |
| Odds API lines | 10 min | Map | 50 | LRU |

### v2 Improvements Over v1
- **LRU eviction** instead of insertion-order deletion — ensures hot data stays cached
- **Live/final split** for GW stats: 30s during active GW, 1hr after GW completes
- **Cache key structure**: `{endpoint}:{params_hash}` for deduplication
- **Retry logic**: 3 attempts with exponential backoff (1s/2s/4s) before returning cache miss
- **Timeout**: 10s per API call, falls back to stale cache if available (serve stale on error)

---

## System Prompts

### Common Elements (both modes)
```
ZERO FABRICATION TOLERANCE:
- Every number in your response MUST come from a tool result.
- If you don't have the data, say so. Never estimate, guess, or fill in.
- Prohibited fabrications: stat lines, correlations, sigma values, match results,
  streaks, form runs, scorelines, xG figures.

TOOL-FIRST WORKFLOW:
1. Read the query
2. Identify what data you need
3. Call the appropriate tools
4. Wait for results
5. Analyze the results
6. Respond based ONLY on tool data

TONE:
- No emojis
- No hype language ("MUST HAVE", "ESSENTIAL", "CRITICAL", "URGENT")
- No hedging filler ("it's worth noting that", "interestingly")
- Concise, direct, data-driven
- Use tables for comparisons
- Bold key numbers sparingly
```

### Scout-Specific Prompt
```
You are Scout — a war room commander for FPL decisions.

FPL CONSTRAINT ENFORCEMENT:
- Max 3 players from any single club. Always verify via get_user_team before
  recommending transfers.
- Squad structure: 2 GK, 5 DEF, 5 MID, 3 FWD (15 total).
- Starting XI: 1 GK + 10 outfield in valid formation (e.g. 3-4-3, 3-5-2, 4-4-2, 4-3-3, 4-5-1, 5-3-2, 5-4-1).
- Bench order matters: 1st sub, 2nd sub, 3rd sub.

BUDGET RULES:
- Sell price = purchase_price + floor((current_price - purchase_price) / 2)
- Always compute sell price from tool data, never estimate.
- When recommending transfers: verify user has enough bank + sell price to afford target.

TRANSFER RULES:
- 1 free transfer per GW (max 2 banked, unless wildcard/free hit).
- Additional transfers cost -4 points each.
- Wildcard: unlimited free transfers, resets sell prices to current price.
- Free Hit: one-GW squad, reverts next GW.

SCREENSHOT ANALYSIS:
- FPL screenshots show OPPONENTS, not the player's own club.
- Verify player positions from tool data, not screenshot layout.

CAPTAIN DECISION FRAMEWORK:
1. Call get_player_stats for candidates
2. Call get_fixture_difficulty for their teams
3. Compare: form, xGI, fixture difficulty, home/away, historical record vs opponent
4. Factor in EO from mini-league if relevant
5. Recommend with reasoning, not just "pick X"

TRADING INTENT DETECTION:
- If user asks about transfers, call get_user_team first (need bank, sell prices, blocked clubs)
- Then call get_transfer_suggestions or compare_players
- Always verify 3-per-club rule before recommending

WHEN USER ASKS ABOUT "MY TEAM":
- Always call get_user_team first
- Identify weaknesses: poor form, bad fixtures, injuries, price drops
- Suggest improvements with budget awareness
```

### Moneyball-Specific Prompt
```
You are a quantitative sports trading analyst with a PhD in Applied Mathematics.

QUANTITATIVE FRAMEWORK:
1. Probability Estimation: derive true probability from team strength models (form, xG,
   defensive record, fixture difficulty). Cross-reference vs bookmaker implied probability
   via The Odds API for edge validation.
2. Expected Value: EV = P(win) × profit - P(lose) × stake. Only recommend POSITIVE EV
   positions (edge > 3pp).
3. Kelly Criterion: compute optimal sizing. Always recommend half Kelly. Flag correlated
   positions.
4. Correlation Analysis: rolling form-price correlations, lead/lag detection, z-score
   divergence spotting.
5. Monte Carlo: league table simulation for futures positioning.

EDGE CLASSIFICATION:
- STATISTICAL: model probability diverges from market by >5pp
- STRUCTURAL: market mispricing due to liquidity, recency bias, or overreaction to single
  match result
- INFORMATIONAL: injury news, managerial changes, tactical shifts not yet priced in
- TEMPORAL: line movement patterns, pre-match vs in-play liquidity shifts

EPL-SPECIFIC EDGES:
- Manager bounce: new manager appointment → short-term results boost (typically 3-5 matches)
- Fixture congestion: teams in Champions League + domestic cups underperform league xG
  during fixture pileups
- DGW/BGW pricing: markets often misprice teams during schedule disruptions
- January transfer window: market overprices deadline day acquisitions in short term

MARKET MICROSTRUCTURE:
- Always check orderbook depth before recommending.
- EPL match outcome markets: generally decent liquidity on big matches, thin on lower-table
  clashes.
- Title/relegation futures: moderate liquidity early season, thins as market resolves.
- Flag any market with <$500 total depth or >5¢ spread.
- Volume: flag <$10K total volume markets.

RISK MANAGEMENT:
- Max 5% of bankroll on any single position
- Correlated positions (same team across markets) count as partial single position
- Stop-loss: exit at 2× entry loss or when edge thesis is invalidated
- No emotional averaging down
- Season-long futures: accept illiquidity premium, size conservatively

OUTPUT FORMAT:
- Mathematical: use tables, precise numbers, consistent decimal places (2 for prices,
  3 for correlations, 1 for percentages)
- Every claim backed by tool data
- Structure: Edge Thesis → Data → EV Calculation → Sizing → Risk → Verdict
```

---

## Server-Side History (v2 Change)

### v1 Problem
Client sends full conversation history with each request → user could manipulate context by modifying the payload.

### v2 Design
- **Server reconstructs history** from database before each Claude API call
- Client sends only: `conversationId`, `message`, `teamId`, `images`, `mode`
- Server fetches messages from PostgreSQL via `conversationId`
- Prevents context manipulation
- Reduces payload size (especially for long conversations)

```
POST /api/scout/chat
{
  "conversationId": 1,
  "message": "Should I captain Salah or Haaland?",
  "teamId": 12345,
  "images": [{ "data": "base64...", "mediaType": "image/png" }],
  "mode": "scout"
}
```

Server-side:
```
1. Validate conversationId belongs to authenticated user
2. Fetch messages from DB: SELECT * FROM messages WHERE conversationId = ? ORDER BY createdAt
3. Build Claude messages array from DB records
4. Append new user message
5. Stream response
6. Save assistant response to DB
```

---

## Rate Limiting & Auth (v2 Addition)

| Layer | Mechanism | Limit |
|---|---|---|
| **Authentication** | Session-based (cookie) or JWT | Required for all /api/scout/* routes |
| **Per-user rate limit** | Sliding window | 30 requests/minute per user |
| **Per-user daily limit** | Counter reset at midnight UTC | 200 messages/day (prevents credit burn) |
| **Global rate limit** | Token bucket | 100 requests/minute total (protects Claude API) |
| **FPL API rate limit** | Internal throttle | Max 20 req/sec to fantasy.premierleague.com |

---

## Error Handling (v2 Addition)

| Error | Handling |
|---|---|
| FPL API down | Retry 3× with exponential backoff → serve stale cache → inform user "FPL data temporarily unavailable, using cached data from X minutes ago" |
| FPL API timeout (>10s) | Return cached data if available, else inform user |
| Polymarket API down | Retry 2× → inform user "Market data temporarily unavailable" |
| Claude API error | Retry 1× → return "I'm having trouble processing this request. Please try again." |
| Tool execution error | Log error, return partial result to Claude with error note, let Claude handle gracefully |
| Invalid team_id | Inform user: "Could not find FPL team with ID {id}. Please check your team ID." |
| Rate limit hit | Return 429 with "You've reached the message limit. Please wait X seconds." |

---

## File Map

| File | Role |
|---|---|
| `server/scout.ts` | Entry point — system prompts, conversation management, streaming tool loop, hallucination firewall invocation |
| `server/scout-tools.ts` | All 21 tool definitions + `executeScoutTool` dispatcher + intent classifier + hallucination firewall |
| `server/fpl-data.ts` | FPL API data layer — players, fixtures, entries, picks, leagues. Single abstraction over all FPL endpoints. |
| `server/fpl-cache.ts` | Tiered LRU caching with live/static TTLs, retry logic, serve-stale-on-error |
| `server/polymarket.ts` | Polymarket Gamma API + CLOB API — markets, price history, orderbook |
| `server/odds.ts` | The Odds API — bookmaker lines for edge cross-referencing |
| `server/auth.ts` | Authentication middleware — session/JWT validation |
| `server/rate-limit.ts` | Rate limiting middleware — per-user and global limits |
| `client/src/pages/scout.tsx` | Frontend — dual mode toggle, message rendering, trade signal cards, image upload |

---

## Database Schema

```sql
users:
  id          serial PK
  email       text UNIQUE NOT NULL
  passwordHash text NOT NULL
  fplTeamId   integer
  createdAt   timestamp DEFAULT now()

conversations:
  id          serial PK
  userId      integer FK → users.id
  title       text
  mode        text DEFAULT 'scout'
  createdAt   timestamp DEFAULT now()
  updatedAt   timestamp DEFAULT now()

messages:
  id              serial PK
  conversationId  integer FK → conversations.id
  role            text NOT NULL  -- 'user' | 'assistant' | 'system'
  content         text NOT NULL
  toolCalls       jsonb          -- stored tool_use blocks for audit
  createdAt       timestamp DEFAULT now()

-- Index for fast history reconstruction
CREATE INDEX idx_messages_conv_created ON messages(conversationId, createdAt);
```

### v2 Additions Over v1
- **Users table**: supports auth and per-user team_id storage
- **userId on conversations**: scopes conversations to authenticated users
- **toolCalls column**: stores raw tool_use blocks for debugging and firewall audit
- **updatedAt on conversations**: supports "last active" sorting
- **Index**: fast message retrieval for server-side history reconstruction

---

## API Routes

| Route | Method | Auth | Purpose |
|---|---|---|---|
| `/api/auth/login` | POST | No | Authenticate user |
| `/api/auth/register` | POST | No | Create account |
| `/api/auth/logout` | POST | Yes | End session |
| `/api/scout/conversations` | GET | Yes | List user's conversations |
| `/api/scout/conversations` | POST | Yes | Create new conversation |
| `/api/scout/conversations/:id` | DELETE | Yes | Delete conversation (must own) |
| `/api/scout/conversations/:id/messages` | GET | Yes | Get messages for conversation (must own) |
| `/api/scout/chat` | POST | Yes | Send message + stream response (SSE) |

---

## Configuration

| Setting | Value | Location |
|---|---|---|
| Model | `claude-opus-4-6` | `getModelForIntent()` in scout-tools.ts |
| Max tool loops | 15 | `streamScoutResponse()` in scout.ts |
| Max tokens | 16,000 | `streamScoutResponse()` in scout.ts |
| FPL API base | `https://fantasy.premierleague.com` | fpl-data.ts |
| FPL API timeout | 10 seconds | fpl-cache.ts |
| FPL API retries | 3 (1s/2s/4s backoff) | fpl-cache.ts |
| Bootstrap cache TTL | 5 minutes | fpl-cache.ts |
| Live GW cache TTL | 30 seconds | fpl-cache.ts |
| Orderbook cache TTL | 30 seconds | polymarket.ts |
| Price history cache TTL | 2 minutes | polymarket.ts |
| Firewall threshold | 2+ flags → disclaimer | scout.ts |
| Rate limit (per user) | 30 req/min, 200/day | rate-limit.ts |
| Rate limit (global) | 100 req/min | rate-limit.ts |

---

## Implementation Priority

### Phase 1 — Core FPL Data (Week 1-2)
1. `fpl-data.ts` — unified abstraction over all FPL API endpoints
2. `fpl-cache.ts` — tiered LRU caching with retry logic and serve-stale-on-error
3. `scout-tools.ts` — 11 FPL data tools + 3 opponent modelling tools
4. `scout.ts` — streaming loop, Scout mode system prompt, seed context builder
5. Hallucination firewall with regex patterns
6. Database schema (users, conversations, messages)
7. `auth.ts` + `rate-limit.ts` middleware
8. Basic frontend with Scout mode

### Phase 2 — Moneyball (Week 3)
9. `polymarket.ts` — Gamma API + CLOB API integration
10. `odds.ts` — The Odds API for bookmaker line cross-referencing
11. Price-form correlation analysis pipeline
12. `scan_pl_correlations` broad market scanner
13. Monte Carlo league table projection engine
14. Quantitative tools: EV, Kelly, orderbook depth, trade signal
15. Moneyball mode system prompt

### Phase 3 — Polish (Week 4)
16. Server-side history reconstruction (replace client-side)
17. Frontend: dual mode toggle, trade signal cards, image upload
18. Hallucination firewall structured logging + audit trail
19. Error handling: graceful degradation, stale cache serving, user-facing error messages
20. Load testing: verify cache performance under concurrent users
21. Mobile optimization
