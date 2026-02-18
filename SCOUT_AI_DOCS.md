# Scout AI — Full System Documentation

## Architecture Overview

Scout AI is Signal's conversational AI assistant built on Anthropic's Claude Opus 4.6. It uses a **unified tool-use architecture** where every data claim must originate from a live tool call — never from the model's training data. The system operates in two distinct modes: **Scout** (FPL advisor) and **Moneyball** (quantitative trading analyst).

### File Map

| File | Role |
|---|---|
| `server/scout.ts` | Entry point — system prompts, conversation management, streaming tool loop, hallucination firewall invocation |
| `server/scout-tools.ts` | All 19 tool definitions + `executeScoutTool` dispatcher + intent classifier + hallucination firewall |
| `server/polymarket.ts` | Polymarket Gamma API + CLOB API data layer — markets, price history, orderbook |
| `server/fpl.ts` | FPL API data layer — players, fixtures, leagues, intelligence feed, team season points |
| `server/fpl-cache.ts` | Bootstrap cache with 5-minute TTL and timeout handling |
| `client/src/pages/scout.tsx` | Frontend chat UI — dual mode toggle, message rendering, trade signal cards, image upload |

---

## Data Flow

```
User message
  ↓
streamScoutResponse() — server/scout.ts
  ↓
1. Build seed context (user's FPL team summary if team_id provided)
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

Before the conversation starts, `buildMinimalSeedContext()` fetches the user's FPL state:
- Current/next gameweek
- Team name, manager name, overall rank, bank balance
- Mini-league memberships and ranks
- Current GW starting XI with captain markers
- Active chip

This is injected as a fake user→assistant exchange so Claude has context without the user needing to provide it.

---

## Two Modes

### Scout Mode (default)
- **Persona**: "War room commander for FPL decisions"
- **Tone**: Bloomberg terminal — authoritative, measured, concise
- **Intent routing**: Uses `classifyIntent()` to determine complexity
  - `simple_lookup` → basic player/fixture queries
  - `comparative_analysis` → player comparisons, transfer decisions
  - `complex_strategy` → wildcard planning, chip strategy, mini-league tactics
- **Model**: Claude Opus 4.6 for all intents
- **Focus**: FPL squad management — transfers, captaincy, fixtures, mini-leagues

### Moneyball Mode
- **Persona**: "Quantitative sports trading analyst with a PhD in Applied Mathematics"
- **Tone**: Quant desk — precise, mathematical, zero narrative
- **Intent**: Always forced to `complex_strategy` (uses Opus 4.6)
- **Focus**: Prediction market trading — expected value, Kelly criterion, correlation analysis, market microstructure
- **Key difference**: Moneyball always gets the full quantitative toolkit and the mathematical framework system prompt

---

## System Prompts

### Common Elements (both modes)
- **ZERO FABRICATION TOLERANCE**: Every number must come from tool results
- **Anti-hallucination rules**: Explicit prohibitions against fabricating correlations, sigma values, match results, streaks
- **Tool-first workflow**: Read query → call tools → analyze results → respond
- **No emojis, no hype language, no "CRITICAL" or "URGENT"**

### Scout-Specific Prompt
- FPL constraint enforcement (max 3 per club, 2-5-5-3 squad structure)
- Budget rules (sell price = purchase price + 50% of rise, rounded down)
- Club identification rules (FPL screenshots show OPPONENTS not clubs)
- Player position verification from tool data
- Trading intent detection → switches to deep analysis mode
- Volume & orderbook depth rules for market analysis

### Moneyball-Specific Prompt
- Quantitative framework: probability estimation, EV calculation, Kelly criterion, correlation/regression, Monte Carlo reasoning
- Edge classification: STATISTICAL, STRUCTURAL, INFORMATIONAL, TEMPORAL
- Market microstructure & liquidity section
- Risk management rules (max 5% bankroll, stop-loss conditions, correlated positions)
- Output format: mathematical sections, tables, consistent number formatting

---

## Tools (19 total)

### FPL Data Tools

| Tool | Purpose | Key Data Returned |
|---|---|---|
| `get_player_stats` | Look up detailed stats for one or more players | Price, form, points, xG/xA/xGI, ownership, ICT, status, news, next 5 fixtures with FDR |
| `get_player_history` | GW-by-GW history for specific players | Points, minutes, goals, assists, CS, bonus per GW with opponent |
| `get_fixture_difficulty` | Upcoming FDR for specified teams | Fixtures with opponent, home/away, FDR (1-5), DGW/BGW detection |
| `get_user_team` | User's current FPL squad | Starting XI, bench, captain, bank, team value, chips available, recent transfers, club blacklist |
| `get_mini_league` | Mini-league standings and rival squads | Rankings, points, GW scores, squad compositions |
| `get_injury_news` | All flagged players | Status, news, chance of playing, ownership |
| `get_ownership_eo` | Ownership percentages and transfer activity | Global ownership, transfers in/out, effective ownership |
| `compare_players` | Side-by-side player comparison | All key metrics + upcoming fixtures for 2-5 players |
| `get_standings_results` | Current PL table and recent results | Full standings (pts, GD, form) + last 5 matchday results |
| `get_gw_projections` | Projected points for upcoming GW | Top projected players with 1GW and 3GW projections |
| `get_transfer_suggestions` | Transfer targets for a position/budget | Players filtered by position, price, sorted by form |
| `get_dgw_bgw_intel` | Double/Blank GW intelligence | Teams playing twice/blanking, fixture lists, deadlines |

### Opponent Modelling Tools

| Tool | Purpose | Key Data Returned |
|---|---|---|
| `predict_rival_transfers` | Predict rival managers' likely moves | Squad weaknesses, injured players, transfer patterns |
| `get_chip_tracker` | Track chip usage across mini-league | Used chips (with GW), remaining chips per rival |
| `get_effective_ownership` | Calculate EO within a mini-league | Per-player ownership count, captaincy rate, EO% |

### Quantitative Trading Tools

| Tool | Purpose | Key Data Returned |
|---|---|---|
| `get_prediction_markets` | Live Polymarket odds for football | Market names, YES/NO prices, volume, price changes |
| `trade_signal` | Structured trade recommendation | Type, market, prices, confidence, edge, mispricing verdict, entry/exit/stop, catalysts, reasoning |
| `analyze_price_form_correlation` | Statistical correlation: price vs form | Pearson r, rolling 5-GW windows, lead/lag analysis, divergences, streaks, result impact, volume + orderbook depth |
| `compute_expected_value` | EV calculation for a market position | EV per unit, ROI%, edge, confidence-adjusted EV, Sharpe ratio, risk assessment |
| `kelly_criterion` | Optimal position sizing | Full/half/quarter Kelly fractions, stakes, risk-of-ruin, max drawdown |
| `scan_pl_correlations` | Broad market scan across all PL teams | Per-team correlation, divergence score, form trend, volume, orderbook depth for top opportunities |
| `get_orderbook_depth` | Live orderbook for a specific market | Bid/ask spread, depth in USD, top 5 levels, depth within 5%, imbalance, liquidity grade |
| `project_league_table` | Monte Carlo season simulation | Title/top-4/relegation probabilities, projected points with 95% CI |

---

## Tool Execution Details

### `get_player_stats`
- Uses fuzzy name matching (`findPlayers`) with scoring: exact match (100), initial+surname (90/85), partial (50/40/30)
- Returns multiple matches when ambiguous (up to 5) with `_match_note`
- Fetches next 5 upcoming fixtures with FDR for each player's team

### `get_user_team`
- Handles Free Hit chip detection (uses previous GW picks if FH active)
- Computes sell prices per player (purchase price + 50% of price rise, rounded down)
- Identifies blocked clubs (already at 3/3 limit)
- Lists chips used (with GW) and chips remaining
- Shows recent transfer history from previous GW

### `get_fixture_difficulty`
- Resolves team names via fuzzy matching (short names or full names)
- `max_fixtures=0` returns ALL remaining fixtures through end of season
- Detects DGW (team plays 2+ times in a GW) and BGW (team not scheduled)

### `analyze_price_form_correlation`
**Data pipeline:**
1. `fetchTeamSeasonPoints(teamName)` → per-GW cumulative points, results, opponents
2. `fetchPriceHistory(marketId, "ALL")` → full price history from CLOB API
3. Align price to gameweek kickoff timestamps (nearest-point matching)
4. Compute: overall Pearson r, rolling 5-GW windows, lead/lag (form→price vs price→form), z-score divergences (|gap| > 1.2σ), streak analysis, result impact on price
5. Fetch orderbook depth and volume for liquidity context

### `scan_pl_correlations`
**Data pipeline:**
1. Fetch all active EPL-tagged Polymarket markets
2. For each team with a market: fetch season points + price history
3. Compute correlation, recent correlation (last 5 GW), divergence score (z-score gap)
4. Rank by absolute divergence
5. For top 5 opportunities: fetch live orderbook depth → add liquidity tags (HIGH-LIQ / MED-LIQ / LOW-LIQ / ILLIQUID)
6. Flag markets with < $10K volume

### `project_league_table` (Monte Carlo)
**Algorithm:**
1. Initialize all 20 teams at 0 points
2. Process finished fixtures → compute actual standings (pts, GF, GA, GD, played)
3. Compute per-team strength: attack = (GF/played) × (0.5 + 0.5×formStrength), defense = (GA/played) × (1.5 - 0.5×formStrength), where formStrength = last-10-match avg pts / 3
4. For each simulation (default 1000, max 5000):
   - For each remaining fixture: simulate goals via Poisson(λ) where λ_home = homeAttack × awayDefense/1.3 × 1.25 (home advantage), λ_away = awayAttack × homeDefense/1.3 × 0.95
   - Compute final standings
5. Aggregate: title %, top 4 %, relegation %, projected points (mean ± std), 95% CI

### `compute_expected_value`
- EV = P(win) × profit - P(lose) × stake
- Confidence-adjusted probability: P_adj = 0.5 + (P_true - 0.5) × confidence
- Risk metrics: standard deviation, Sharpe-like ratio
- Verdict: POSITIVE EV (edge > 3pp), MARGINAL EV, or NEGATIVE EV

### `kelly_criterion`
- Full Kelly: f* = (bp - q) / b where b = (1/impliedP) - 1
- Recommends half Kelly (standard) and quarter Kelly (conservative)
- Adjusts for existing correlated exposure
- Risk analysis: 5-consecutive-loss probability, bets to 50% drawdown

### `get_orderbook_depth`
**Data pipeline:**
1. Resolve market ID → CLOB token ID
2. Fetch `https://clob.polymarket.com/book?token_id={tokenId}` (30s cache)
3. Parse bids/asks → compute spread, midpoint, total depth, depth within 5% of best, imbalance
4. Grade liquidity: HIGH (>$5K depth, >20 levels, <2¢ spread), MODERATE (>$1K, >10 levels, <5¢), LOW (>$200, >4 levels), VERY LOW (else)
5. Warnings for wide spreads (>3¢) and thin books

### `trade_signal`
- Not executed server-side — the JSON payload is rendered as a structured card in the chat UI
- Required fields: type (BUY_YES/BUY_NO/SELL/HEDGE/COMPARE/AVOID), market, market_id, confidence, edge, mispricing_verdict, trade_type, entry_price, exit_targets, stop_loss, key_catalysts, reasoning

---

## Intent Classification

`classifyIntent(message, hasTeamId)` → `IntentClassification`

| Intent | Trigger Patterns | Model |
|---|---|---|
| `complex_strategy` | strategy, plan, wildcard, free hit, chip, captain strategy, mini-league, rival, dgw, bgw, optimal squad, multiple transfers | Claude Opus 4.6 |
| `comparative_analysis` | vs, compare, should I get/buy/sell, transfer X for Y, who is better | Claude Opus 4.6 |
| `simple_lookup` | Everything else | Claude Opus 4.6 |

**Special rule**: If `hasTeamId` is true and message matches "my team/squad/advice/suggest/recommend", it's upgraded to `complex_strategy`.

**Moneyball mode**: Always forces `complex_strategy` regardless of message content.

---

## Hallucination Firewall

`runHallucinationFirewall(response, toolResults)` — post-validation layer that runs after Claude's full response is generated.

### Checks Performed

| Check | Pattern | Action |
|---|---|---|
| **Price verification** | `£X.Xm` in response | Verify appears in tool data |
| **Goal count** | `N goals` | Verify in tool data |
| **Assist count** | `N assists` | Verify in tool data |
| **Ownership %** | `N% owned/ownership` | Verify in tool data |
| **Position mismatch** | "WRONG POSITION" / "can't swap position" | Flag for verification |
| **Correlation coefficients** | `r = X.XXX` | Verify the numeric value appears in tool data |
| **Sigma values** | `X.X-sigma` or `X.Xσ` | Verify in tool data |
| **GW streak claims** | `GWX-Y win/loss/draw streak` | Verify both GW numbers and streak type in tool data |
| **Match scorelines** | `Team X-Y` | Verify team and score in tool data |
| **Form-leads-price claims** | `form-leads-price` | Verify lead/lag data exists in tool results |
| **Narrative language** | "historically tend", "compact defensive setup", "traditionally strong", "known for being" | Flag as possible fabrication |

### Firewall Behavior
- If **0 flags**: response passes cleanly
- If **1 flag**: logged but no user-facing action
- If **2+ flags**: appends disclaimer: *"Warning: Some statistics in this response could not be verified against live data..."*

---

## External Data Sources

### FPL API (`fantasy.premierleague.com/api`)
- **Bootstrap** (`/bootstrap-static/`): All players, teams, events, element types — cached 5 minutes
- **Fixtures** (`/fixtures/`): All season fixtures with scores, difficulty ratings
- **Live** (`/event/{gw}/live/`): Live GW player stats
- **Entry** (`/entry/{id}/`): Manager profile, leagues
- **Picks** (`/entry/{id}/event/{gw}/picks/`): GW squad selection
- **History** (`/entry/{id}/history/`): Season GW-by-GW history, chip usage
- **League standings** (`/leagues-classic/{id}/standings/`): League rankings

### Polymarket Gamma API (`gamma-api.polymarket.com`)
- **Events** (`/events`): Paginated event listing — fetches up to 2000 events, filters for soccer
- **Cache**: 5-minute TTL on normalized markets

### Polymarket CLOB API (`clob.polymarket.com`)
- **Price history** (`/prices-history`): Historical price data with configurable interval and fidelity
- **Orderbook** (`/book`): Live bid/ask levels — 30-second cache
- **Cache**: Price history 2-minute TTL, orderbook 30-second TTL

---

## Caching Strategy

| Data | TTL | Storage |
|---|---|---|
| FPL Bootstrap | 5 minutes | In-memory singleton |
| FPL Players | 5 minutes | In-memory singleton |
| FPL League data | 5 minutes | Map (max 50 entries) |
| FPL Intel feed | 5 minutes | In-memory singleton |
| FPL Research feed | 5 minutes | In-memory singleton |
| Polymarket markets | 5 minutes | In-memory singleton |
| Price history | 2 minutes | Map (max 200 entries) |
| Orderbook | 30 seconds | Map (max 100 entries) |

---

## Streaming & Tool Loop

The core streaming loop in `streamScoutResponse()`:

1. **Max 15 tool loops** — each loop is one Claude API call that may produce text + tool_use blocks
2. **Streaming**: Text deltas are streamed to the client via SSE as they arrive
3. **Tool execution**: When Claude emits tool_use blocks:
   - `trade_signal`: Parsed and rendered inline as `---INTENT---` block (not executed server-side)
   - All others: `executeScoutTool()` is called, result returned as `tool_result`
4. **Loop termination**: Breaks when no tool_use blocks detected, or `stop_reason === "end_turn"`, or max loops reached
5. **Post-processing**: Hallucination firewall runs on the complete response
6. **Error handling**: Catches and reports errors via `onError` callback

### Message Format to Claude
- System prompt: mode-specific (Scout or Moneyball)
- Messages: seed context (if team_id) → conversation history → current user message
- Images: Supported via base64 encoding (for FPL screenshot analysis)
- Tools: All 19 tools provided to every request

---

## Frontend (scout.tsx)

### Key Features
- **Dual mode toggle**: Scout / Moneyball with visual indicator
- **Conversation management**: Create, list, delete, switch conversations (persisted in PostgreSQL)
- **Message rendering**: Markdown with trade signal card extraction
- **Trade signal cards**: Parsed from `---INTENT---` blocks, rendered as styled cards with type, market, confidence, edge, entry/exit, catalysts
- **Image upload**: Paste or upload FPL screenshots for analysis
- **Client-side history**: Full conversation history sent with each request for context
- **SSE streaming**: Real-time response streaming with typing indicator
- **Mobile responsive**: Full-width on small screens, sidebar on desktop

---

## Database Schema (conversations)

```sql
conversations: id (serial PK), title (text), createdAt (timestamp)
messages: id (serial PK), conversationId (FK), role (text), content (text), createdAt (timestamp)
```

Conversations and messages are stored in PostgreSQL via Drizzle ORM. The full conversation history is sent from the client to maintain context across the streaming SSE connection.

---

## Configuration

| Setting | Value | Location |
|---|---|---|
| Model | `claude-opus-4-6` | `getModelForIntent()` in scout-tools.ts |
| Max tool loops | 15 | `streamScoutResponse()` in scout.ts |
| Max tokens | 16,000 | `streamScoutResponse()` in scout.ts |
| FPL API timeout | 10 seconds | fpl-cache.ts |
| Bootstrap cache TTL | 5 minutes | fpl-cache.ts |
| Orderbook cache TTL | 30 seconds | polymarket.ts |
| Firewall threshold | 2+ flags → disclaimer | scout.ts |

---

## API Routes

| Route | Method | Purpose |
|---|---|---|
| `/api/scout/conversations` | GET | List all conversations |
| `/api/scout/conversations` | POST | Create new conversation |
| `/api/scout/conversations/:id` | DELETE | Delete conversation |
| `/api/scout/conversations/:id/messages` | GET | Get messages for conversation |
| `/api/scout/chat` | POST | Send message + stream response (SSE) |

### POST `/api/scout/chat` Body
```json
{
  "conversationId": 1,
  "message": "Should I captain Salah or Haaland?",
  "teamId": 12345,
  "images": [{ "data": "base64...", "mediaType": "image/png" }],
  "history": [{ "role": "user", "content": "..." }, { "role": "assistant", "content": "..." }],
  "mode": "scout"
}
```
