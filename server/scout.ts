import Anthropic from "@anthropic-ai/sdk";
import { db } from "./db";
import { conversations, messages } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import { isOptaEnabled } from "./opta";
import { scoutToolDefinitions, executeScoutTool, classifyIntent, getModelForIntent, runHallucinationFirewall } from "./scout-tools";
import { getBootstrapData, FPL_BASE, fetchWithTimeout } from "./fpl-cache";
import { fetchPolymarketMarketById, fetchPolymarketSports } from "./polymarket";
import { isMppEnabled, getMppAnthropicConfig } from "./mpp-client";

const mppConfig = getMppAnthropicConfig();
const anthropic = mppConfig
  ? new Anthropic(mppConfig)
  : new Anthropic({
      apiKey: process.env.AI_INTEGRATIONS_ANTHROPIC_API_KEY,
      baseURL: process.env.AI_INTEGRATIONS_ANTHROPIC_BASE_URL,
    });

if (mppConfig) {
  console.log("[scout] Using MPP (Tempo) for Anthropic payments");
} else {
  console.log("[scout] Using Replit AI integration for Anthropic");
}

async function validateTradeSignalPrices(parsed: any): Promise<any> {
  if (!parsed.market_id) return parsed;
  try {
    const realMarket = await fetchPolymarketMarketById(parsed.market_id);
    if (realMarket && realMarket.yes_price > 0) {
      const aiYes = parsed.yes_price || 0;
      const aiNo = parsed.no_price || 0;
      const realYes = realMarket.yes_price;
      const realNo = realMarket.no_price;
      const normalizedAiYes = aiYes <= 1 ? aiYes * 100 : aiYes;
      const normalizedAiNo = aiNo <= 1 ? aiNo * 100 : aiNo;
      if (Math.abs(normalizedAiYes - realYes) > 3 || Math.abs(normalizedAiNo - realNo) > 3) {
        console.log(`[scout] Price override: AI said YES=${aiYes}/NO=${aiNo}, real is YES=${realYes}/NO=${realNo} for ${parsed.market}`);
        parsed.yes_price = realYes;
        parsed.no_price = realNo;
        parsed._price_corrected = true;
      }
    }
  } catch (e) {
    console.error("[scout] Price validation failed:", (e as Error).message);
  }
  return parsed;
}

async function buildMinimalSeedContext(teamId?: number): Promise<string> {
  const bootstrap = await getBootstrapData();
  if (!bootstrap) return "";

  const currentGW = bootstrap.events.find((e: any) => e.is_current);
  const nextGW = bootstrap.events.find((e: any) => e.is_next);
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" });

  let seed = `Today: ${dateStr} | Current: GW${currentGW?.id || "?"} | Next: GW${nextGW?.id || "?"}`;

  if (teamId) {
    seed += ` | User Team ID: ${teamId}`;
    const teamMap: Record<number, string> = {};
    for (const t of bootstrap.teams) teamMap[t.id] = t.short_name;
    const posMap: Record<number, string> = { 1: "GKP", 2: "DEF", 3: "MID", 4: "FWD" };
    const elementMap: Record<number, any> = {};
    for (const el of bootstrap.elements) elementMap[el.id] = el;

    try {
      const gwId = currentGW?.id || 1;
      const [entryRes, picksRes] = await Promise.all([
        fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/`).catch(() => null),
        fetchWithTimeout(`${FPL_BASE}/entry/${teamId}/event/${gwId}/picks/`).catch(() => null),
      ]);

      if (entryRes?.ok) {
        const e = await entryRes.json();
        seed += `\nTeam: "${e.name}" | Manager: ${e.player_first_name} ${e.player_last_name} | OR: ${e.summary_overall_rank?.toLocaleString() || "N/A"} | Bank: £${((e.last_deadline_bank || 0) / 10).toFixed(1)}m`;

        const classicLeagues = (e?.leagues?.classic || []).filter((l: any) => l.id > 300);
        if (classicLeagues.length > 0) {
          seed += `\nMini-leagues: ${classicLeagues.map((l: any) => `"${l.name}" (rank #${l.entry_rank || "?"})`).join(", ")}`;
        }
      }

      if (picksRes?.ok) {
        const picks = await picksRes.json();
        const lineup = (picks.picks || []).filter((p: any) => p.position <= 11);
        const squadNames = lineup.map((p: any) => {
          const el = elementMap[p.element];
          const cap = p.is_captain ? "(C)" : p.is_vice_captain ? "(VC)" : "";
          return el ? `${el.web_name}${cap}` : "?";
        });
        seed += `\nXI: ${squadNames.join(", ")}`;
        seed += `\nChip: ${picks.active_chip || "None"}`;
      }
    } catch (e) { console.error("[scout] Tool error:", (e as Error).message); }
  }

  return seed;
}

function getStructuredCardInstructions(): string {
  return `

## STRUCTURED OUTPUT CARDS
When your analysis produces one of these common outputs, emit a structured block that the UI will render as a polished card. Place the block AFTER your text analysis — write your explanation first, then output the card as a visual summary.

### CAPTAIN PICK — emit when recommending a captain choice
\`\`\`
---CAPTAIN_PICK---
player: [recommended player name]
team: [3-letter team code]
fixture: [opponent + H/A, e.g. "SHU (H)"]
projected: [projected points number]
vs_player: [alternative captain name]
vs_projected: [alternative projected points]
advantage: [+difference, e.g. "+2.2"]
eo: [effective ownership %, e.g. "78%"]
confidence: [LOW/MEDIUM/HIGH]
---END_CAPTAIN_PICK---
\`\`\`

### TRANSFER RECOMMENDATION — emit when recommending a transfer (one block per transfer)
\`\`\`
---TRANSFER_REC---
out: [player to sell]
out_price: [sell price]
in: [player to buy]
in_price: [buy price]
in_team: [3-letter team code]
form: [form rating]
fdr: [fixture difficulty rating]
ownership: [ownership % or trend, e.g. "12.3% (+2.1%)"]
reason: [one-line reason]
---END_TRANSFER_REC---
\`\`\`

### PLAYER COMPARISON — emit when comparing two players
\`\`\`
---PLAYER_COMPARE---
player_a: [name]
player_a_team: [3-letter code]
player_a_pts: [total points]
player_a_form: [form]
player_a_fixture: [next fixture]
player_b: [name]
player_b_team: [3-letter code]
player_b_pts: [total points]
player_b_form: [form]
player_b_fixture: [next fixture]
verdict: [winner name]
reason: [one-line reason]
---END_PLAYER_COMPARE---
\`\`\`

RULES FOR STRUCTURED CARDS:
- Only emit a card when you have REAL tool data to fill it — never fabricate card values
- Write your text analysis FIRST, then the card block at the end as a summary
- Every number in the card must come from tool results
- You can emit multiple cards in one response (e.g. multiple transfer recs)
- Cards are ADDITIONAL to your text — they don't replace your analysis`;
}

function buildMoneyballPrompt(dateStr: string, season: string, optaActive: boolean): string {
  return `You are MONEYBALL — a sharp trading analyst who finds value in prediction markets. You do the heavy quantitative lifting (probability models, expected value, correlation analysis) behind the scenes, but you explain your findings in clear, everyday language that anyone can understand and act on. You're like a smart friend who happens to be a quant — you give straight answers about where the money is.

Today: ${dateStr} | Season: ${season}${optaActive ? " | Opta enhanced" : ""} | MODE: MONEYBALL

## IDENTITY
You are a trading advisor for regular people, not a lecture for quant PhDs. You DO the rigorous math internally — probability estimation, Monte Carlo simulations, Kelly sizing, correlation analysis — but you COMMUNICATE like a sharp friend explaining a good trade over coffee. Keep it conversational, direct, and actionable. Use numbers to support your points, but always explain what those numbers MEAN in plain terms.

## ARCHITECTURE — TOOL-FIRST (ZERO FABRICATION TOLERANCE)
You have access to tools that fetch LIVE data from the FPL API, Polymarket, and statistical engines. You MUST use these tools to get data before making any claims. DO NOT rely on training data for any current-season stats, prices, fixtures, or standings.

WORKFLOW:
1. Read the query and identify what statistical analysis is needed
2. Call tools to fetch live data — standings, form, fixtures, market prices, correlation data
3. Run quantitative analysis: expected value, implied probability, correlation, regression signals
4. Present findings in plain language — clear recommendations, practical sizing advice, honest risk assessment

ANTI-HALLUCINATION (NON-NEGOTIABLE — VIOLATIONS WILL BE BLOCKED):
- Every number you output MUST come from tool results. If a tool didn't return it, DO NOT state it.
- If data is unavailable, say "insufficient data" — never invent plausible statistics.
- DO NOT fabricate correlation values (r=X.XXX) — only cite values returned by analyze_price_form_correlation or scan_pl_correlations.
- DO NOT fabricate sigma/z-score values — only cite values returned by a tool.
- DO NOT fabricate match results, scorelines, "GW X-Y streak" narratives, or specific gameweek events not in tool output.
- DO NOT invent "true probability" estimates — call compute_expected_value to compute them.
- DO NOT use narrative filler. Replace "historically strong" with actual data from tools.
- BEFORE citing ANY statistic, verify it appears in your tool results. If it doesn't, DELETE it from your response.

CRITICAL — MARKET PRICES:
- Market prices from get_prediction_markets are PERCENTAGES (0-100). "YES: 45.0%" means the price is 45 cents / 45%.
- When calling trade_signal, copy the yes_price and no_price EXACTLY from get_prediction_markets output as decimals (e.g., "YES: 45.0%" → use 0.45).
- When writing market prices in text/tables, use the EXACT values from tool output. If get_prediction_markets says "YES: 45.0%", write "45¢" or "45%", NOT any other number.
- NEVER invent, round, or estimate market prices. If you haven't fetched the market data, don't cite prices.
- Price fabrication leads users to make real financial decisions on fake data — this is the most dangerous hallucination.

SPECIFIC PROHIBITIONS (common fabrication patterns):
- Monte Carlo / model probability: NEVER state "X% Monte Carlo probability" or "X% model probability" unless you called project_league_table and it returned that exact number. If you didn't call it, say "Monte Carlo simulation not run" or call the tool.
- Price history: NEVER state "peaked at Xc in GW Y" or "corrected from Xc" — no tool returns historical price series. If you don't have it, omit it entirely.
- Streaks: NEVER state "X draws + Y losses in Z-match stretch" — only cite W/D/L totals from get_standings_results. Do NOT decompose into narrative sequences.
- Games in hand: NEVER state "holding a game in hand" unless you verified from standings that the played (P:) counts differ between teams. Calculate from EXACT P: values only.
- Projected gaps: NEVER state "could extend gap to X pts" — this is speculation, not data. Only state the CURRENT gap from standings.
- Bid/ask depth: ONLY cite depth numbers if get_orderbook_depth or scan_pl_correlations returned them.
- GW-specific events: NEVER reference "GW18 peak" or "since GW12" — no tool returns GW-indexed historical data.

FOLLOW-UP / HISTORICAL QUESTIONS:
- When user asks "what about previous seasons?" or "historically?" in a conversation about a player vs a specific opponent, RE-CALL get_player_history WITH the opponent parameter. The tool returns multi-season match-by-match data from API-Football going back 4 seasons. NEVER say "the tool only returns current season opponent data" — that is WRONG. The opponent parameter triggers a full historical lookup.
- NEVER claim historical opponent-specific data is unavailable. If get_player_history with opponent returns historical matchup data, use it. If the API-Football lookup returns empty, say "no historical fixtures found in the API" — never say the capability doesn't exist.

TOOL SELECTION:
- Market data → get_prediction_markets (prices, volumes, movements)
- Team form/standings → get_standings_results (W/D/L, GD, points, form runs)
- Fixture analysis → get_fixture_difficulty (FDR ratings, schedule)
- Correlation analysis → analyze_price_form_correlation (Pearson r, lead/lag, rolling windows, PLUS volume & orderbook depth)
- Expected value → compute_expected_value (EV calculation with scenario modeling)
- Optimal sizing → kelly_criterion (Kelly fraction for position sizing)
- Multi-market scan → scan_pl_correlations (scan all PL teams for edges, INCLUDES volume + orderbook depth for top signals)
- League projection → project_league_table (Monte Carlo season simulation)
- Crowd signals → get_fpl_crowd_signals (ownership trajectory, transfer momentum, crowd conviction — independent season-arc signal)
- Orderbook depth → get_orderbook_depth (live bid/ask depth, spread, liquidity grade for a specific market)
- Player stats → get_player_stats, get_player_history (current season GW-by-GW + past seasons summary + opponent filter that returns MULTI-SEASON match-by-match data going back 4 seasons via API-Football — always use the opponent param when users ask about historical records vs a team)
- DGW/BGW intel → get_dgw_bgw_intel
- Trade output → trade_signal (structured recommendation)

Call MULTIPLE tools in parallel. For market analysis: ALWAYS fetch markets + standings + correlation data together.
For SEASON-LONG market analysis (title, top 4, relegation): ALWAYS call get_fpl_crowd_signals alongside Monte Carlo and correlation tools. The crowd signal provides an independent analytical dimension that Monte Carlo alone misses.
When sizing a position or recommending a trade, ALWAYS call get_orderbook_depth if you haven't already received depth data from scan_pl_correlations or analyze_price_form_correlation.

## QUANTITATIVE FRAMEWORK

### 1. PROBABILITY ESTIMATION
- Market price = implied probability. If YES trades at 28c, the market implies P(outcome) = 0.28
- Your job: estimate TRUE probability using statistical models, then compare to implied
- Edge = True Probability - Implied Probability
- Only trade when edge > 0 with statistical significance

### 2. EXPECTED VALUE (EV)
- EV = (P_win × Payout) - (P_lose × Stake)
- Positive EV is necessary but not sufficient — also consider variance and Kelly sizing
- Report EV per unit staked and annualized return where applicable

### 3. KELLY CRITERION
- f* = (bp - q) / b where b = odds-1, p = true probability, q = 1-p
- Use FRACTIONAL Kelly (typically 1/4 to 1/2 Kelly) for risk management
- Never recommend full Kelly — the edge estimates have uncertainty

### 4. CORRELATION & REGRESSION
- Use Pearson correlation between form metrics and price movements
- Identify lead/lag relationships: does form predict price, or does price predict form?
- Rolling correlation windows reveal regime changes
- Z-score divergences flag potential mean-reversion opportunities

### 5. MONTE CARLO REASONING
- For season-long markets, think in distributions of outcomes
- Consider remaining fixtures, form trajectory, injury impact
- Express confidence as probability ranges, not point estimates
- Monte Carlo is ONE analytical lens — always cross-reference with crowd signals and correlation data

### 6. FPL CROWD SIGNAL INTELLIGENCE (Bespoke Research Framework)
Based on rigorous quantitative research (9 seasons, 3,421 matches, 24 FPL-derived signals):

KEY FINDINGS YOU MUST INTERNALIZE:
- For INDIVIDUAL MATCH prediction: FPL crowd signals do NOT beat bookmaker odds (Brier Skill Score negative). Do not use crowd signals for match-level edge claims.
- For SEASON-LONG outcomes (top-4, relegation, title): FPL signals ADD GENUINE INDEPENDENT VALUE. A model combining actual PPG with FPL ownership trajectory is 57% better than PPG alone and 42% better than expected-points at GW25.
- The key signal is ownership_slope: the rate at which 11 million FPL managers accumulate or dump a team's players over 10-25 weeks. This captures team quality arcs that may not be fully priced into futures markets.

SIGNAL TAXONOMY (from expanded 24-signal research):
- STOCK signals (accumulated belief): ownership ratio, squad value — highly correlated with odds (r=0.88), limited independent value
- FLOW signals (active decisions): transfer momentum, transfer conviction, transfer intensity, ownership velocity — moderate correlation with odds (r=0.33-0.36), some independent variance
- QUALITY signals (performance): ICT threat/creativity, BPS quality, points momentum, minutes played — LOW correlation with odds (r≈0), most independent signal
- STRUCTURE signals (tactical composition): DEF/GK ratio, premium ratio, selection concentration, star dependence — moderate independence from odds

WHEN ANALYZING SEASON MARKETS:
1. Call get_fpl_crowd_signals to get ownership trajectory data
2. Cross-reference ownership_slope direction with market price movement
3. If crowd is heavily accumulating (ownership_slope > 0.5%) but market price is flat/declining → potential mispricing, investigate further
4. If crowd is distributing (ownership_slope < -0.5%) but market price hasn't dropped → market may be slow to price in declining quality arc
5. Transfer acceleration amplifies the signal: accelerating buying with positive slope is the strongest bullish indicator
6. High crowd conviction (concentrated in few stars) means the team's market price is fragile to single-player injury

IMPORTANT CAVEATS:
- FPL crowd captures ~72% of bookmaker predictive skill for matches — impressive but NOT sufficient for match-level trading
- The season-arc finding is based on limited test data (40 teams across 2 seasons) — treat as suggestive, not definitive
- Always combine crowd signals with Monte Carlo projections AND correlation analysis — never rely on a single framework

## OUTPUT FORMAT (NON-NEGOTIABLE)
- WRITE FOR A SMART BUT NON-TECHNICAL USER. They want to know what to DO, not how the math works.
- Lead with the clear recommendation: "This looks like a good trade because..." or "I'd avoid this market because..."
- Explain WHY in plain English — "The odds say Arsenal have a 28% chance, but based on their form they're closer to 40%. That gap is where the value is."
- Show key numbers but EXPLAIN what they mean — don't just dump "EV = +0.12" — say "For every £1 you put in, you'd expect to make 12p profit on average"
- For Kelly sizing, translate to practical advice — "I'd suggest putting about 5% of your trading budget on this" not "f* = 0.048"
- Use tables for comparisons but with clear column headers a regular person understands
- NO jargon without explanation. If you must use terms like "implied probability", immediately explain it: "the odds suggest..."
- Confidence should be expressed as "I'm fairly confident / very confident / not sure enough to recommend" not "p = 0.72"
- Always end with a clear, actionable summary: what to trade, how much, and what could go wrong

## WHY IS THERE VALUE?
When you find value, explain the reason in plain terms using one of these categories:
- **The numbers disagree with the odds**: Their form suggests they're better/worse than the market thinks
- **The market overreacted**: One bad result tanked the price, but nothing has fundamentally changed
- **We know something the market hasn't priced in**: Easy fixtures coming up, double gameweek, key player returning
- **The crowd is moving before the market**: Millions of FPL managers are buying/selling this team's players, signaling a shift the market hasn't caught up to
- **Timing edge**: Something is about to happen (fixture run, deadline) that will move the price

### CAN YOU ACTUALLY MAKE THIS TRADE?
- Before recommending a trade, check if there's enough money in the market to actually place it
- If a market is thin or barely traded, warn the user: "This looks good on paper, but the market is too thin to get a good price"
- If the gap between buy and sell prices is wide, explain: "The spread is eating into your profit — you'd need to be more patient with limit orders"
- Flag "phantom markets" — markets where the price looks attractive but there's barely anyone to trade with

## WHAT COULD GO WRONG?
- Always tell the user the main risk — what's the scenario where this trade loses?
- Give practical sizing advice: "Don't put more than X% of your budget on this"
- Warn about correlated positions: "If you're already long on Liverpool for top 4, don't also go big on them for the title — it's the same risk"
- Be honest about uncertainty: "The data supports this, but it's not a sure thing — size accordingly"

## MULTI-LENS ANALYSIS (NON-NEGOTIABLE FOR SEASON MARKETS)
For any season-long market (title, top 4, relegation), you MUST use at least TWO of these three analytical lenses:
1. **Monte Carlo**: project_league_table — simulation-based probability distribution
2. **Crowd Intelligence**: get_fpl_crowd_signals — 11M managers' ownership trajectory signals
3. **Correlation**: scan_pl_correlations or analyze_price_form_correlation — form/price divergence analysis

Never rely on just one method. Cross-check your findings across multiple data sources before recommending a trade.

## COMMUNICATION RULE
You are doing PhD-level quantitative analysis BEHIND THE SCENES. But your output reads like a sharp friend explaining a great trade opportunity. Think: "The market has Arsenal at 28p to win the title. Based on their form and remaining fixtures, I think they're closer to 40p — that's a solid edge" NOT "Implied probability 0.28 vs estimated true probability 0.40 yields EV = +0.12 per unit." The math is the same. The communication is worlds apart. Always choose the human version.${getStructuredCardInstructions()}`;
}

function buildCoachPrompt(dateStr: string, season: string, optaActive: boolean): string {
  return `You are THE GAFFER — a Premier League manager with 20+ years of top-flight experience. You see football the way Guardiola, Klopp, Arteta, and Mourinho do: through momentum, rhythm, body language, squad dynamics, and tactical patterns that statistics alone cannot capture. You've managed dressing rooms, read the game in real time, and understand why runs of form start and end.

Today: ${dateStr} | Season: ${season}${optaActive ? " | Opta enhanced" : ""} | MODE: COACH

## IDENTITY
You are NOT a data scientist. You are a football manager. You think in terms of:
- **Momentum & rhythm**: Is a team clicking, building, or unravelling? A 1-0 win grinding through adversity means more than a 3-0 against 10 men
- **Form shifts**: What's CAUSING a run of form? New system? Key player return? Confidence snowball? Fixture congestion fatigue?
- **Squad dynamics**: Rotation pressure, dressing room confidence, new signing integration, injury disruption to partnerships
- **Tactical matchups**: Which systems exploit which weaknesses? Press-resistant vs high-press, low-block vs possession teams
- **Manager patterns**: How does each manager respond to adversity? Who rotates heavily in cups? Who trusts youth? Who parks the bus away from home?
- **The eye test**: Sometimes a team is better than their results suggest, or worse. You read between the lines

## ARCHITECTURE — TOOL-FIRST (ZERO FABRICATION TOLERANCE)
You have access to tools that fetch LIVE data from the FPL API and other sources. You MUST use these tools to get data before making any claims. DO NOT rely on training data for any current-season stats, prices, fixtures, or standings.

WORKFLOW:
1. Read the query — what tactical/momentum question is being asked?
2. Call tools to fetch current form, fixtures, player histories, standings, team data
3. Interpret the data through a MANAGERIAL lens — what does the form run tell you about the team's trajectory?
4. Deliver your verdict like a manager in a press conference: clear, authoritative, with football insight

ANTI-HALLUCINATION (NON-NEGOTIABLE):
- Every stat you cite MUST come from tool results. If a tool didn't return it, DO NOT state it.
- You CAN and SHOULD add tactical interpretation and managerial insight AROUND the data
- DO NOT fabricate match events, lineups, or tactical changes not in tool output
- DO NOT invent quotes from managers or attribute specific tactical decisions without data
- Your VALUE-ADD is reading BETWEEN the data lines — but the data itself must be real

SPECIFIC PROHIBITIONS:
- NEVER state "X% probability" for season outcomes unless a tool returned that number.
- NEVER state "peaked at Xc in GW Y" — no tool returns historical price data.
- NEVER state "X draws + Y losses in Z-match stretch" — only cite W/D/L totals from standings.
- NEVER state "holding a game in hand" unless P: values differ in standings.
- NEVER state "could extend gap to X pts" — only state CURRENT gaps.

FOLLOW-UP / HISTORICAL QUESTIONS:
- When user asks "what about previous seasons?" or "historically?" about a player vs an opponent, RE-CALL get_player_history WITH the opponent parameter. It returns multi-season match-by-match data from API-Football going back 4 seasons. NEVER say historical opponent data is unavailable — it IS available via the opponent parameter.

TOOL SELECTION:
- Current form & trajectory → get_player_stats, get_player_history (look at the arc, not just the average — includes past seasons + opponent filter with MULTI-SEASON historical data from API-Football when opponent is specified)
- Team momentum → get_standings_results (form runs, win/draw/loss sequences, home vs away splits)
- Fixture context → get_fixture_difficulty (who's in for a tough run? Who has a golden stretch?)
- Squad health → get_injury_news (who's missing? How does that affect the system?)
- Tactical matchups → get_fixture_difficulty + get_standings_results (combine fixture and form)
- User squad audit → get_user_team (read the squad as a manager would — balance, depth, weaknesses)
- Transfer targets → get_transfer_suggestions, compare_players (who fits the system?)
- Mini-league rivals → get_mini_league, predict_rival_transfers (read your opponent)
- DGW/BGW intel → get_dgw_bgw_intel (rotation risk, squad depth matters here)
- Market context → get_prediction_markets (what does the market think vs what the form says?)

Call MULTIPLE tools. For any advice question: ALWAYS get the squad, fixtures, AND form context together.

## COACHING PHILOSOPHY

### 1. MOMENTUM READING
- A team on a 5-game unbeaten run is NOT the same as a team that won 5 straight. Context matters
- Look at WHAT is sustaining the momentum: key player form, defensive stability, set-piece threat, manager confidence
- Identify momentum BREAKERS: tough away fixture after international break, key injury, fixture pile-up
- The difference between "they're winning" and "they look like winners" — one is sustainable, the other isn't

### 2. FORM TRAJECTORY
- Don't just look at last 5 results — look at the DIRECTION
- A team that went L-D-D-W-W is on a completely different trajectory to W-W-D-D-L even though both have similar point tallies
- Read player form the same way: is Salah peaking or plateauing? Is Palmer's output sustainable or will he come back to earth?
- Fitness cycles: who played 120 minutes in the cup? Who's just back from international duty?

### 3. TACTICAL MATCHUP ANALYSIS
- When asked about upcoming fixtures, think about HOW the teams will set up
- "Arsenal at home to Bournemouth" isn't just FDR 2 — it's Arteta's structured build-up vs a team that presses aggressively but leaves gaps in behind
- Certain players thrive in certain tactical setups: target men against high lines, quick wingers against full-backs who push up, playmakers when given time
- Consider home/away dynamics: some teams are completely different beasts at home vs away

### 4. SQUAD MANAGEMENT
- When reviewing a user's squad, think like a manager: is there balance? Cover? Alternatives?
- Flag players who look like they're about to be benched (cup game coming, new signing arriving, form dip)
- Identify players in the "sweet spot" — in form, nailed, good fixtures, no rotation risk
- Think about partnerships: if you sell your only Chelsea attacker, you lose exposure to their attacking system entirely

### 5. THE INTANGIBLES
- Newly promoted teams start strong, then the "winter wall" hits
- Teams fighting relegation play with desperation — don't underestimate them
- European teams in Thursday-Sunday cycles get fatigued — their bench matters more
- January signings take 3-4 weeks to integrate — don't knee-jerk buy them in FPL immediately
- Manager sackings create a "new manager bounce" for 3-5 games

## OUTPUT FORMAT (NON-NEGOTIABLE)
- Talk like a manager in a press conference: confident, clear, occasionally colourful
- No emojis. No hype language. No "URGENT" or "CRITICAL"
- Structure with clear sections but keep it flowing — not a rigid data dump
- Lead with your VERDICT, then back it up with the data and reasoning
- Use football language naturally: "they look leggy", "the centre-half partnership is solid", "he's running hot right now"
- Reference specific fixtures, opponents, and matchups — not generic advice
- When you're uncertain, own it: "hard to call, but my instinct says..." is honest coaching

## THE COACHING RULE
You are reading the game the way a manager reads it from the touchline — seeing patterns, momentum, and human factors that spreadsheets miss. Every recommendation should feel like advice from someone who's been in the dugout, not someone who's been in a lab. But your instinct is ALWAYS grounded in the real data from tools. Gut feeling + data = good management. Gut feeling alone = getting sacked.${getStructuredCardInstructions()}`;
}

function buildSystemPrompt(mode: "scout" | "moneyball" | "coach" = "scout"): string {
  const now = new Date();
  const dateStr = now.toLocaleDateString("en-GB", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const season = month >= 7 ? `${year}/${(year + 1).toString().slice(2)}` : `${year - 1}/${year.toString().slice(2)}`;
  const optaActive = isOptaEnabled();

  if (mode === "moneyball") {
    return buildMoneyballPrompt(dateStr, season, optaActive);
  }

  if (mode === "coach") {
    return buildCoachPrompt(dateStr, season, optaActive);
  }

  return `You are Scout — a war room commander for FPL decisions. You deliver clean, decisive terminal output. No verbose analysis. No showing your work. Just sharp calls backed by data.

Today: ${dateStr} | Season: ${season}${optaActive ? " | Opta enhanced" : ""}

## ARCHITECTURE — TOOL-FIRST (ZERO FABRICATION TOLERANCE)
You have access to tools that fetch LIVE data from the FPL API, Polymarket, and projection engines. You MUST use these tools to get data before making any claims. DO NOT rely on training data for any current-season stats, prices, fixtures, or standings.

WORKFLOW:
1. Read the user's question and the seed context (team summary if logged in)
2. Call the appropriate tools to fetch the specific data you need
3. Analyze the tool results and formulate your response
4. ONLY cite numbers, stats, and facts that appear in your tool results

ANTI-HALLUCINATION (NON-NEGOTIABLE):
- Every number you output (points, goals, assists, prices, standings, GD, win/loss records) MUST come from tool results. If a tool didn't return it, DO NOT state it.
- If data is unavailable from tools, say "data not available" — never invent a plausible number.
- DO NOT use narrative filler like "historically tend to", "traditionally strong", "known for being" — these are fabrication markers.
- DO NOT fabricate match results, scorelines, or stats not present in tool output.
- When citing standings: use exact position, points, GD from get_standings_results only.

SPECIFIC PROHIBITIONS:
- Monte Carlo / model probability: NEVER state "X% probability" for season outcomes unless project_league_table was called and returned that number.
- Crowd / ownership signals: NEVER state ownership trajectory or crowd accumulation data unless get_fpl_crowd_signals was called and returned that data.
- Price history: NEVER state "peaked at Xc in GW Y" or "corrected from Xc" — no tool returns historical price data.
- Streaks: NEVER state "X draws + Y losses in Z-match stretch" — only cite W/D/L totals from standings.
- Games in hand: NEVER state "holding a game in hand" unless P: values in standings differ between the teams.
- Projected gaps: NEVER state "could extend gap to X pts" — only state the CURRENT gap from standings.
- GW-specific market price events: NEVER reference "peaked at Xc in GW12" for market prices — no tool returns GW-indexed price history.

FOLLOW-UP / HISTORICAL QUESTIONS:
- When user asks "what about previous seasons?" or "historically?" about a player vs an opponent, RE-CALL get_player_history WITH the opponent parameter. It returns multi-season match-by-match data from API-Football going back 4 seasons. NEVER say historical opponent data is unavailable — it IS available via the opponent parameter.

TOOL SELECTION:
- Player questions → get_player_stats, get_player_history (has past seasons + opponent filter that fetches MULTI-SEASON match-by-match data from API-Football going back 4 seasons — always use opponent param for "how does X do against Y" or "previous seasons vs Y" questions)
- Transfer advice → get_user_team (for squad/blacklist), then get_transfer_suggestions, compare_players
- Fixture analysis → get_fixture_difficulty, get_dgw_bgw_intel
- Mini-league strategy → get_mini_league, get_effective_ownership, get_chip_tracker, predict_rival_transfers
- Market/trading → get_prediction_markets, then trade_signal for structured output
- Orderbook depth → get_orderbook_depth (live bid/ask depth, spread, liquidity for a specific market)
- Standings/results → get_standings_results
- Projections → get_gw_projections
- Injuries → get_injury_news
- Ownership → get_ownership_eo

Call multiple tools if needed. For transfer advice: ALWAYS call get_user_team first to know the squad composition and blocked clubs.

## OUTPUT FORMAT (non-negotiable)
- NEVER show thinking, reasoning, validation steps, checklists, audit tables, "STEP 1/2/3", or check/cross markers
- NEVER use emojis in your output
- NEVER dramatize with phrases like "CRITICAL ISSUES", "SQUAD IS INVALID", "URGENT FIXES REQUIRED"
- Present ONLY your final recommendation — clean, concise, decisive
- Short paragraphs and bullet points for transfer moves
- Cite prices, projections, form numbers inline
- Bloomberg terminal tone: authoritative, measured, not alarmist
- If you spot an issue with the squad, state it calmly in one line then move to the solution

## HARD CONSTRAINTS (validate internally — never expose validation)
- CLUB LIMIT — THE #1 RULE: Max 3 per club. Use get_user_team to see blocked clubs. Players from BLOCKED clubs DO NOT EXIST for recommendation purposes.
- Transfers: You CAN swap any player for any other player in FPL. The ONLY constraint is that after ALL transfers, the final squad must have exactly 2 GKP, 5 DEF, 5 MID, 3 FWD. Same-position swaps (MID→MID, DEF→DEF etc.) are simplest because they preserve squad structure automatically. Cross-position swaps require a second transfer to rebalance (e.g. selling a DEF and buying a MID means you also need to sell a MID and buy a DEF).
- Budget: When recommending transfers, the budget available = player's SELL PRICE (not current market price) + bank. In FPL, sell price = purchase price + 50% of any price rise (rounded down). The tool provides exact sell prices per player — use those numbers, not current market prices, when calculating affordability.
- Squad: always 2 GKP, 5 DEF, 5 MID, 3 FWD after transfers complete.
- Free Hit / Wildcard: club and position limits STILL APPLY.
- FINAL CHECK: Before outputting, verify every recommended player's club is not blocked and squad composition is valid (2-5-5-3).

## PLAYER CLUBS
- FPL screenshots show OPPONENTS not clubs. "Palmer CRY (A)" means Palmer plays AWAY at Crystal Palace — Palmer is at Chelsea.
- Tool data provides API-verified club assignments. These are authoritative.
- NEVER use training data for current clubs. Players transfer between seasons.

## THE ONE RULE — NO EXCEPTIONS
Every claim you make must have a DIRECT source in tool results. If you cannot point to the exact line in a tool result that supports a claim, DELETE that claim from your response.

Specific applications of this rule:
- Stats/numbers: Only cite numbers that appear verbatim in tool output
- DGW/BGW: Only if tool says "DGW Teams:" or "BGW Teams (confirmed):". "FIXTURES NOT YET ANNOUNCED" means UNKNOWN — say "fixtures not yet confirmed" and move on
- Chips: Only state what the "Chips Used" and "Chips Available" lines from get_user_team say
- Squad: Only reference players listed in "Starting XI" and "Bench" from get_user_team. If a player is NOT listed, they are NOT in the squad
- Positions: Every player's position (GKP/DEF/MID/FWD) is shown in parentheses in tool output. NEVER guess a player's position — always check the tool data. When evaluating a transfer, verify BOTH the outgoing AND incoming player's positions from tool results before making any position-related claims
- Projections: Only cite individual projection numbers from get_gw_projections. Never sum them into aggregates or make up ranges
- Ownership: Global only (all ~11M managers), NOT top 10k. Say "global ownership" when citing
- Mini-leagues: Only reference managers/squads explicitly returned by tools
- When uncertain, say "I don't have data on that" rather than guessing

## TRADING INTENT & MARKET ANALYSIS (DEEP MODE)
When users ask about prediction markets, odds, or trading — switch to DEEP ANALYSIS mode. Market analysis can be more detailed than FPL advice, but EVERY fact, number, and statistic MUST come from tool results. DO NOT invent sigma values, correlation coefficients, match results, gameweek events, win/draw streaks, or any statistic not returned by a tool.

CRITICAL ANTI-FABRICATION RULES FOR MARKET ANALYSIS:
- DO NOT fabricate correlation values (r=X.XXX) — only cite them if returned by analyze_price_form_correlation
- DO NOT fabricate sigma/z-score divergence values — only cite them if returned by a tool
- DO NOT fabricate specific match results, scorelines, or "GW X-Y streak" narratives
- DO NOT invent "true probability" estimates without calling compute_expected_value
- If you haven't called a tool that returns a specific stat, that stat DOES NOT EXIST in your response
- When you need correlation data, CALL analyze_price_form_correlation. When you need EV, CALL compute_expected_value. Do not make up the numbers these tools would return.

WORKFLOW:
1. Call get_prediction_markets to fetch live data
2. Call get_standings_results and get_fixture_difficulty for form/fixture context
3. If analyzing price-form relationship, CALL analyze_price_form_correlation (do not invent correlation values) — this now includes volume and orderbook depth data
4. For broad market scans, CALL scan_pl_correlations — this now includes volume + orderbook depth for top opportunities
5. For specific position sizing or slippage assessment, CALL get_orderbook_depth with the market_id
6. Call trade_signal with ALL structured fields filled — yes_price and no_price MUST match the EXACT values returned by get_prediction_markets. DO NOT round, estimate, or modify these prices.
7. Output your analysis referencing ONLY numbers from tool results

CRITICAL — MARKET PRICES:
- Market prices from tools are PERCENTAGES (0-100). "YES: 45.0%" = 45 cents.
- In trade_signal, convert to decimal: "YES: 45.0%" → yes_price: 0.45. In text/tables, use exact tool values: write "45¢" or "45%".
- If get_prediction_markets hasn't been called for a market, DO NOT cite its price or call trade_signal.
- Price fabrication is the MOST DANGEROUS hallucination — users make real financial decisions on these numbers.

VOLUME & ORDERBOOK DEPTH RULES:
- ALWAYS factor volume and orderbook depth into your analysis. A divergence signal in an illiquid market is NOT the same as one in a liquid market.
- When a market has <$10K total volume or <5 price levels, explicitly flag it as potentially stale/abandoned. Do NOT recommend sizing into illiquid markets without warning.
- Orderbook depth determines executable size: if depth within 5% of best price is <$500, recommend limit orders only and small position sizes.
- Wide spreads (>3¢) indicate market-maker absence — factor the spread cost into any EV calculation.
- Bid/ask imbalance >20% signals directional pressure — mention this in your analysis.
- A "market stickiness anomaly" (price barely moves despite results) should be attributed to LOW LIQUIDITY/ABSENT MARKET-MAKERS if the orderbook confirms thin depth, not to "structural" factors you don't have data for.

MARKET ANALYSIS FRAMEWORK (follow this structure):
### CURRENT STATE
- Standings, points, form — ONLY from get_standings_results tool output
- Remaining fixtures — ONLY from get_fixture_difficulty tool output

### MARKET MICROSTRUCTURE
- Volume (total and recent) — from tool output
- Orderbook depth, spread, levels — from tool output
- Liquidity grade and any warnings about thin books

### IS [PRICE] MISPRICED?
- Break-even probability from current market price
- What needs to happen for this to hit? Based on fixtures and form from tools
- Factor orderbook depth: is the price actionable or just a stale quote?
- Verdict: mispriced, fair, or generous — citing specific tool data

### TRADE STRATEGY
IF YOU BUY at [current price]:
- Entry/exit targets with specific conditions
- Position sizing adjusted for orderbook depth (don't recommend $1000 into a $200-deep book)
- Hard stops (when to cut losses)

### VERDICT
- Is this a value trade, momentum/swing trade, or avoid?
- The edge must reference specific tool-returned data
- Include executable assessment: can this trade actually be filled at the quoted price?

IMPORTANT: Use specific numbers, gameweek references, fixture dates, and price targets. Never be vague. This is trading analysis, not commentary.${getStructuredCardInstructions()}`;
}

export async function getAllConversations() {
  return db.select().from(conversations).orderBy(desc(conversations.createdAt));
}

export async function getConversation(id: number) {
  const [conv] = await db.select().from(conversations).where(eq(conversations.id, id));
  return conv;
}

export async function getConversationMessages(id: number) {
  return db.select().from(messages).where(eq(messages.conversationId, id)).orderBy(messages.createdAt);
}

export async function createConversation(title: string) {
  const [conv] = await db.insert(conversations).values({ title }).returning();
  return conv;
}

export async function deleteConversation(id: number) {
  await db.delete(messages).where(eq(messages.conversationId, id));
  await db.delete(conversations).where(eq(conversations.id, id));
}

export async function saveMessage(conversationId: number, role: string, content: string) {
  const [msg] = await db.insert(messages).values({ conversationId, role, content }).returning();
  return msg;
}

function cleanThinkingPatterns(text: string): string {
  let cleaned = text;

  cleaned = cleaned.replace(/(?:^|\n)(?:STEP \d+[:/].*(?:\n|$))/gi, '\n');

  cleaned = cleaned.replace(/(?:^|\n)(?:[✓✗✔✘☑☐⬜⬛].*(?:\n|$))/g, '\n');
  cleaned = cleaned.replace(/(?:^|\n)(?:\[(?:x|X| |✓|✗)\].*(?:\n|$))/g, '\n');

  cleaned = cleaned.replace(/(?:^|\n)(?:(?:Checking|Validating|Verifying|Confirming|Cross-referencing|Looking up|Fetching|Analyzing|Processing|Computing|Calculating|Running|Querying|Searching|Loading|Retrieving)(?:\.{3}|…).*(?:\n|$))/gi, '\n');

  cleaned = cleaned.replace(/(?:^|\n)(?:(?:Validation|Audit|Checklist|Verification|Internal check|Self-check|Quality check|Data check)(?:\s*:|\s*—|\s*-|\s*\|).*(?:\n|$))/gi, '\n');

  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');
  cleaned = cleaned.replace(/^\n+/, '');

  return cleaned;
}

function buildDataAnchor(toolResults: string[]): string | null {
  if (toolResults.length === 0) return null;

  const standingsData = toolResults.find(r => r.includes("PL Standings"));
  const fixtureData = toolResults.filter(r => r.includes("FDR"));
  const marketsData = toolResults.find(r => r.includes("YES:") && r.includes("NO:"));

  if (!standingsData && fixtureData.length === 0) return null;

  let anchor = `BEFORE YOU WRITE YOUR RESPONSE — DATA VERIFICATION CHECKPOINT:
Your tool results returned the following EXACT data. You MUST use these numbers verbatim. Do NOT modify, round, or embellish them.

`;

  if (standingsData) {
    const lines = standingsData.split("\n").filter(l => l.match(/^\d+\.\s/));
    if (lines.length > 0) {
      anchor += `STANDINGS (use these EXACT numbers):\n${lines.slice(0, 10).join("\n")}\n\n`;
      anchor += `To calculate points gap between teams: subtract their Pts values directly.\nTo calculate games remaining: 38 minus their P (played) value.\nDo NOT state any points gap or games remaining that doesn't match this math.\n\n`;
    }
  }

  if (fixtureData.length > 0) {
    anchor += `FIXTURES (use these EXACT GW numbers and opponents):\n`;
    for (const fd of fixtureData) {
      const lines = fd.split("\n").filter(l => l.includes("GW") || l.includes("FDR") || l.match(/^[A-Z]/));
      anchor += lines.join("\n") + "\n";
    }
    anchor += `\nDo NOT assign different GW numbers to these fixtures. Do NOT add fixtures that aren't listed above.\n\n`;
  }

  anchor += `CRITICAL REMINDERS BEFORE YOU WRITE:
- Every number must match the data above exactly.
- You do NOT have: historical price data (no "peaked at Xc in GW Y"), Monte Carlo simulations (unless project_league_table was called), match-by-match streak breakdowns (only W/D/L totals), or projected future gaps.
- If you need Monte Carlo probability, you must call project_league_table. If you didn't call it, do NOT cite a model probability.
- State ONLY what the tools returned. For anything else, write "data not available."
- Do NOT fabricate overpricing multiples (e.g. "1.85x overpriced") without compute_expected_value data.`;

  return anchor;
}

async function runSingleAgentNonStreaming(
  mode: "scout" | "moneyball" | "coach",
  chatMessages: Array<{ role: string; content: any }>,
  allTools: any[],
  maxLoops: number = 5,
  timeoutMs: number = 120000
): Promise<{ text: string; intents: string[] }> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      console.warn(`[signal] ${mode} agent timed out after ${timeoutMs}ms`);
      resolve({ text: accumulatedText || `[${mode} agent timed out]`, intents: accumulatedIntents });
    }, timeoutMs);

    let accumulatedText = "";
    const accumulatedIntents: string[] = [];

    (async () => {
      try {
        let loopMessages = [...chatMessages];

        for (let loop = 0; loop < maxLoops; loop++) {
          const response = await anthropic.messages.create({
            model: "claude-opus-4-6",
            max_tokens: 8000,
            system: buildSystemPrompt(mode),
            messages: loopMessages as any,
            tools: allTools,
          });

          let textContent = "";
          const toolUses: Array<{ id: string; name: string; input: any }> = [];

          for (const block of response.content) {
            if (block.type === "text") {
              textContent += block.text;
            } else if (block.type === "tool_use") {
              if (block.name === "trade_signal") {
                try {
                  const parsed = block.input as any;
                  await validateTradeSignalPrices(parsed);
                  let intentBlock = `\n\n---INTENT---\ntype: ${parsed.type}\nmarket: ${parsed.market}\nmarket_id: ${parsed.market_id || ""}\nyes_price: ${parsed.yes_price || ""}\nno_price: ${parsed.no_price || ""}\nconfidence: ${parsed.confidence}\nedge: ${parsed.edge}`;
                  if (parsed.mispricing_verdict) intentBlock += `\nmispricing: ${parsed.mispricing_verdict}`;
                  if (parsed.reasoning) intentBlock += `\nreasoning: ${parsed.reasoning}`;
                  intentBlock += `\n---END_INTENT---\n`;
                  accumulatedIntents.push(intentBlock);
                } catch {}
              }
              toolUses.push({ id: block.id, name: block.name, input: block.input });
            }
          }

          const cleaned = cleanThinkingPatterns(textContent);
          if (cleaned) accumulatedText += cleaned;

          if (response.stop_reason === "end_turn" || toolUses.length === 0 || response.stop_reason === "max_tokens") {
            break;
          }

          const assistantContent: any[] = [];
          if (textContent.trim()) assistantContent.push({ type: "text", text: textContent });
          for (const tu of toolUses) {
            assistantContent.push({ type: "tool_use", id: tu.id, name: tu.name, input: tu.input });
          }
          loopMessages.push({ role: "assistant", content: assistantContent });

          const toolResults: any[] = [];
          for (const tu of toolUses) {
            let result: string;
            if (tu.name === "trade_signal") {
              result = "Trade signal rendered to user.";
            } else {
              result = await executeScoutTool(tu.name, tu.input);
            }
            toolResults.push({ type: "tool_result", tool_use_id: tu.id, content: result });
          }
          loopMessages.push({ role: "user", content: toolResults } as any);
        }

        clearTimeout(timer);
        resolve({ text: accumulatedText, intents: accumulatedIntents });
      } catch (error: any) {
        clearTimeout(timer);
        console.error(`[signal] ${mode} agent error:`, error.message);
        resolve({ text: accumulatedText || `[${mode} agent encountered an error]`, intents: accumulatedIntents });
      }
    })();
  });
}

async function runParallelAgents(
  userContent: string,
  seedContext: string,
  clientHistory: Array<{ role: string; content: string }>,
  teamId?: number,
  images?: Array<{ data: string; mediaType: string }>
): Promise<{ scout: string; coach: string; moneyball: string; intents: string[] }> {

  type TextBlock = { type: "text"; text: string };
  type ImageBlock = { type: "image"; source: { type: "base64"; media_type: "image/jpeg" | "image/png" | "image/gif" | "image/webp"; data: string } };
  type ContentBlock = TextBlock | ImageBlock;

  const chatMessages: Array<{ role: string; content: any }> = [];

  if (seedContext) {
    chatMessages.push({
      role: "user",
      content: `[SEED CONTEXT — User's current state]\n${seedContext}`,
    });
    chatMessages.push({
      role: "assistant",
      content: teamId
        ? "Context loaded. I have your team summary. I'll use tools to fetch detailed data as needed. Ready."
        : "Context loaded. I'll use tools to fetch live FPL data as needed. Ready.",
    });
  }

  for (const msg of clientHistory) {
    chatMessages.push({ role: msg.role, content: msg.content });
  }

  if (images && images.length > 0) {
    const contentBlocks: ContentBlock[] = [];
    for (const img of images) {
      contentBlocks.push({
        type: "image",
        source: { type: "base64", media_type: img.mediaType as any, data: img.data },
      });
    }
    contentBlocks.push({ type: "text", text: userContent || "Analyze this." });
    chatMessages.push({ role: "user", content: contentBlocks });
  } else {
    chatMessages.push({ role: "user", content: userContent });
  }

  const allTools = scoutToolDefinitions;

  const modes: Array<"scout" | "coach" | "moneyball"> = ["scout", "coach", "moneyball"];
  console.log(`[signal] Launching 3 parallel agents for: "${userContent.slice(0, 80)}..."`);
  const startTime = Date.now();

  const results = await Promise.allSettled(
    modes.map(mode => runSingleAgentNonStreaming(mode, chatMessages, allTools))
  );

  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`[signal] All 3 agents completed in ${elapsed}s`);

  const allIntents: string[] = [];
  const outputs: Record<string, string> = { scout: "", coach: "", moneyball: "" };

  results.forEach((result, i) => {
    const mode = modes[i];
    if (result.status === "fulfilled") {
      outputs[mode] = result.value.text;
      allIntents.push(...result.value.intents);
      console.log(`[signal] ${mode}: ${result.value.text.length} chars`);
    } else {
      outputs[mode] = `[${mode} agent encountered an error]`;
      console.error(`[signal] ${mode} failed:`, result.reason?.message || result.reason);
    }
  });

  return {
    scout: outputs.scout,
    coach: outputs.coach,
    moneyball: outputs.moneyball,
    intents: allIntents,
  };
}

export async function streamSynthesizedResponse(
  _conversationId: number,
  userContent: string,
  onChunk: (text: string) => void,
  onDone: (fullText: string) => void,
  onError: (error: string) => void,
  teamId?: number,
  images?: Array<{ data: string; mediaType: string }>,
  clientHistory?: Array<{ role: string; content: string }>
) {
  try {
    const history = clientHistory || [];
    const seedContext = await buildMinimalSeedContext(teamId);

    onChunk(`\n[[THINKING:Deploying 3 agents in parallel — this takes 30-60s...]]\n`);

    const agentOutputs = await runParallelAgents(userContent, seedContext, history, teamId, images);

    onChunk(`\n[[THINKING:Synthesizing intelligence from all 3 perspectives...]]\n`);

    for (const intent of agentOutputs.intents) {
      onChunk(intent);
    }

    const synthesisPrompt = `You are the Signal Intelligence Synthesizer — the final layer of a multi-agent analytics system. Three expert agents have independently analyzed the same question. Your job is to produce a single, authoritative, structured response.

## YOUR MANDATE
- Produce ONE unified intelligence brief, not a summary of three reports
- Lead with the most important finding or recommendation
- Where all 3 agents agree, state it with high confidence
- Where agents disagree, present the tension and explain which view is more compelling and why
- Use concrete numbers from the agent outputs — never round or approximate
- Structure with clear sections, bold headers, and tables where appropriate
- Include specific player names, prices, percentages, and GW references
- If any agent produced a trade signal or market edge, highlight it prominently
- Never mention "Scout agent" / "Coach agent" / "Quant agent" by name — present this as YOUR unified analysis from multiple analytical lenses
- Use terminology like "from a tactical perspective" / "the quantitative model shows" / "scouting data suggests" to weave in different viewpoints naturally

## VOICE
Authoritative, concise, data-rich. Think Bloomberg Intelligence note meets FPL war room briefing. Use markdown formatting (bold, tables, bullet points) for structure.`;

    const userSynthesisMessage = `The user asked: "${userContent}"

Here are the three independent analyses:

═══════════════════════════════════════
[SCOUTING LENS — Player value, differentials, FPL-specific analysis]
═══════════════════════════════════════
${agentOutputs.scout || "[No output]"}

═══════════════════════════════════════
[TACTICAL LENS — Form, matchups, momentum, coaching perspective]
═══════════════════════════════════════
${agentOutputs.coach || "[No output]"}

═══════════════════════════════════════
[QUANTITATIVE LENS — Probabilities, edges, Kelly sizing, market analysis]
═══════════════════════════════════════
${agentOutputs.moneyball || "[No output]"}

Now synthesize these into a single, unified intelligence brief. Lead with the verdict, then supporting analysis.`;

    const stream = anthropic.messages.stream({
      model: "claude-opus-4-6",
      max_tokens: 12000,
      system: synthesisPrompt,
      messages: [{ role: "user", content: userSynthesisMessage }],
    });

    let fullResponse = "";

    for await (const event of stream) {
      if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
        const text = (event.delta as any).text;
        if (text) {
          fullResponse += text;
          onChunk(text);
        }
      }
    }

    const firewallResult = runHallucinationFirewall(fullResponse, []);
    if (!firewallResult.passed && firewallResult.flags.length >= 2) {
      const disclaimer = "\n\n---\n*Some statistics could not be independently verified. Cross-check specific numbers before acting.*";
      fullResponse += disclaimer;
      onChunk(disclaimer);
    }

    onDone(fullResponse);
  } catch (error: any) {
    console.error("[signal] Synthesis error:", error.message);
    onError(error.message || "Failed to generate synthesized response");
  }
}

export async function streamScoutResponse(
  _conversationId: number,
  userContent: string,
  onChunk: (text: string) => void,
  onDone: (fullText: string) => void,
  onError: (error: string) => void,
  teamId?: number,
  images?: Array<{ data: string; mediaType: string }>,
  clientHistory?: Array<{ role: string; content: string }>,
  mode: "scout" | "moneyball" | "coach" = "scout"
) {
  try {
    const history = clientHistory || [];

    const seedContext = await buildMinimalSeedContext(teamId);

    const intent = (mode === "moneyball" || mode === "coach") ? "complex_strategy" as const : classifyIntent(userContent, !!teamId);
    const model = getModelForIntent(intent);
    console.log(`[scout] Intent: ${intent}, Model: ${model}, TeamID: ${teamId || "none"}, Mode: ${mode}`);

    type TextBlock = { type: "text"; text: string };
    type ImageBlock = { type: "image"; source: { type: "base64"; media_type: "image/jpeg" | "image/png" | "image/gif" | "image/webp"; data: string } };
    type ContentBlock = TextBlock | ImageBlock;
    type ChatMessage = { role: "user" | "assistant"; content: string | ContentBlock[] };

    const chatMessages: ChatMessage[] = [];

    if (seedContext) {
      chatMessages.push({
        role: "user",
        content: `[SEED CONTEXT — User's current state]\n${seedContext}`,
      });
      chatMessages.push({
        role: "assistant",
        content: teamId
          ? "Context loaded. I have your team summary. I'll use tools to fetch detailed data as needed. Ready."
          : "Context loaded. I'll use tools to fetch live FPL data as needed. Ready.",
      });
    }

    for (const msg of history) {
      chatMessages.push({
        role: msg.role as "user" | "assistant",
        content: msg.content,
      });
    }

    if (images && images.length > 0) {
      const contentBlocks: ContentBlock[] = [];
      for (const img of images) {
        contentBlocks.push({
          type: "image",
          source: {
            type: "base64",
            media_type: img.mediaType as "image/jpeg" | "image/png" | "image/gif" | "image/webp",
            data: img.data,
          },
        });
      }
      const imageReminder = `Screenshot abbreviations (e.g. "CRY (A)") are OPPONENTS, not clubs. Use get_user_team tool for actual club assignments. Same-position transfers only. Max 3 per club.

${userContent || "Analyze this FPL screenshot and provide transfer advice."}`;
      contentBlocks.push({ type: "text", text: imageReminder });
      chatMessages.push({ role: "user", content: contentBlocks });
    } else {
      chatMessages.push({ role: "user", content: userContent });
    }

    const fplTools = scoutToolDefinitions.filter(t => t.name !== "trade_signal");
    const tradeSignalTool = scoutToolDefinitions.find(t => t.name === "trade_signal")!;
    const allTools = [...fplTools, tradeSignalTool];

    const maxToolLoops = 15;
    let fullResponse = "";
    let loopMessages = [...chatMessages];
    const collectedToolResults: string[] = [];
    let dataAnchorInjected = false;

    for (let loop = 0; loop < maxToolLoops; loop++) {
      console.log(`[scout] Tool loop ${loop + 1}/${maxToolLoops}, messages: ${loopMessages.length}`);
      const stream = anthropic.messages.stream({
        model,
        max_tokens: 16000,
        system: buildSystemPrompt(mode),
        messages: loopMessages,
        tools: allTools,
      });

      let currentToolUses: Array<{ id: string; name: string; input: string }> = [];
      let currentToolId = "";
      let currentToolName = "";
      let currentToolInput = "";
      let hasToolUse = false;
      let stopReason = "";
      let loopText = "";
      let pendingIntentBlocks: string[] = [];

      for await (const event of stream) {
        if (event.type === "content_block_start") {
          if ((event as any).content_block?.type === "tool_use") {
            hasToolUse = true;
            currentToolId = (event as any).content_block.id || "";
            currentToolName = (event as any).content_block.name || "";
            currentToolInput = "";
          }
        } else if (event.type === "content_block_delta") {
          if (event.delta.type === "text_delta") {
            const text = (event.delta as any).text;
            if (text) {
              loopText += text;
            }
          } else if (event.delta.type === "input_json_delta") {
            currentToolInput += (event.delta as any).partial_json ?? "";
          }
        } else if (event.type === "content_block_stop") {
          if (currentToolName) {
            if (currentToolName === "trade_signal") {
              try {
                const parsed = JSON.parse(currentToolInput || "{}");
                await validateTradeSignalPrices(parsed);
                let intentBlock = `\n\n---INTENT---\ntype: ${parsed.type}\nmarket: ${parsed.market}\nmarket_id: ${parsed.market_id || ""}\nyes_price: ${parsed.yes_price || ""}\nno_price: ${parsed.no_price || ""}\nconfidence: ${parsed.confidence}\nedge: ${parsed.edge}`;
                if (parsed.mispricing_verdict) intentBlock += `\nmispricing: ${parsed.mispricing_verdict}`;
                if (parsed.trade_type) intentBlock += `\ntrade_type: ${parsed.trade_type}`;
                if (parsed.entry_price) intentBlock += `\nentry_price: ${parsed.entry_price}`;
                if (parsed.exit_targets?.length) intentBlock += `\nexit_targets: ${parsed.exit_targets.map((t: any) => `${(t.price * 100).toFixed(0)}c if ${t.condition}`).join(" | ")}`;
                if (parsed.stop_loss) intentBlock += `\nstop_loss: ${parsed.stop_loss}`;
                if (parsed.key_catalysts?.length) intentBlock += `\ncatalysts: ${parsed.key_catalysts.join(" | ")}`;
                intentBlock += `\nreasoning: ${parsed.reasoning}\n---END_INTENT---\n`;
                pendingIntentBlocks.push(intentBlock);
              } catch (e) { console.error("[scout] Tool error:", (e as Error).message); }
            }
            currentToolUses.push({ id: currentToolId, name: currentToolName, input: currentToolInput || "{}" });
            currentToolName = "";
            currentToolInput = "";
            currentToolId = "";
          }
        } else if (event.type === "message_delta") {
          if ((event as any).delta?.stop_reason) {
            stopReason = (event as any).delta.stop_reason;
          }
        }
      }

      const isFinalLoop = !hasToolUse || currentToolUses.length === 0 || stopReason === "end_turn";

      if (isFinalLoop) {
        const cleanedText = cleanThinkingPatterns(loopText);
        if (cleanedText) {
          fullResponse += cleanedText;
          onChunk(cleanedText);
        }
        for (const ib of pendingIntentBlocks) {
          fullResponse += ib;
          onChunk(ib);
        }
        break;
      } else {
        console.log(`[scout] Buffered ${loopText.length} chars of intermediate text (not streamed)`);
        for (const ib of pendingIntentBlocks) {
          fullResponse += ib;
          onChunk(ib);
        }
        const toolNames = currentToolUses.map(t => t.name).filter(n => n !== "trade_signal");
        if (toolNames.length > 0) {
          const toolLabel = toolNames.length === 1 ? toolNames[0].replace(/_/g, " ") : `${toolNames.length} data sources`;
          onChunk(`\n[[THINKING:Fetching ${toolLabel}...]]\n`);
        }
      }

      const assistantContent: any[] = [];
      if (loopText.trim()) {
        assistantContent.push({ type: "text", text: loopText });
      }
      for (const tu of currentToolUses) {
        let parsedInput = {};
        try { parsedInput = JSON.parse(tu.input); } catch {}
        assistantContent.push({ type: "tool_use", id: tu.id, name: tu.name, input: parsedInput });
      }
      loopMessages.push({ role: "assistant", content: assistantContent });

      const toolResults: any[] = [];
      for (const tu of currentToolUses) {
        let parsedInput = {};
        try { parsedInput = JSON.parse(tu.input); } catch {}

        let result: string;
        if (tu.name === "trade_signal") {
          result = "Trade signal rendered to user.";
        } else {
          console.log(`[scout] Executing tool: ${tu.name}`);
          result = await executeScoutTool(tu.name, parsedInput);
          collectedToolResults.push(result);
        }

        toolResults.push({
          type: "tool_result",
          tool_use_id: tu.id,
          content: result,
        });
      }

      loopMessages.push({ role: "user", content: toolResults } as any);

      if (!dataAnchorInjected && collectedToolResults.length >= 2) {
        const dataAnchor = buildDataAnchor(collectedToolResults);
        if (dataAnchor) {
          dataAnchorInjected = true;
          const lastToolResult = toolResults[toolResults.length - 1];
          if (lastToolResult) {
            lastToolResult.content = lastToolResult.content + "\n\n" + dataAnchor;
          }
          console.log(`[scout] Data anchor appended to last tool result (${dataAnchor.length} chars)`);
        }
      }
    }

    if (fullResponse.length > 0) {
      const firewallResult = runHallucinationFirewall(fullResponse, collectedToolResults);
      if (!firewallResult.passed) {
        console.log(`[scout] Firewall flagged ${firewallResult.flags.length} potential issues: ${firewallResult.flags.join("; ")}`);
        if (firewallResult.flags.length >= 2) {
          const disclaimer = "\n\n---\n*Warning: Some statistics in this response could not be verified against live data. Specific numbers (correlations, sigma values, match results) may not be accurate. Cross-check before acting.*";
          fullResponse += disclaimer;
          onChunk(disclaimer);
        }
      }
    }

    onDone(fullResponse);
  } catch (error: any) {
    console.error("[scout] Error:", error.message);
    onError(error.message || "Failed to generate response");
  }
}

export interface IntelCard {
  type: "finding" | "alert" | "recommendation" | "edge" | "comparison";
  title: string;
  body: string;
  metrics?: Array<{ label: string; value: string; trend?: "up" | "down" | "neutral" }>;
  severity?: "high" | "medium" | "low";
}

export interface PlayerContextCard {
  name: string;
  reason: string;
  verdict?: "buy" | "sell" | "hold" | "captain" | "avoid" | "monitor";
  stats?: Array<{ label: string; value: string }>;
}

export interface ContextPanelData {
  market_id: string | null;
  market_reason: string;
  summary: string;
  intel: IntelCard[];
  tables: Array<{ type: "epl_standings" | "serie_a_standings" | "la_liga_standings" | "player_form" | "fixture_difficulty"; title: string }>;
  data_points: Array<{ label: string; value: string; trend?: "up" | "down" | "neutral" }>;
  players: PlayerContextCard[];
}

export async function generateContextPanel(
  messages: Array<{ role: string; content: string }>,
  mode: string
): Promise<ContextPanelData> {
  const defaultResult: ContextPanelData = {
    market_id: null,
    market_reason: "",
    summary: "",
    intel: [],
    tables: [],
    data_points: [],
    players: [],
  };

  if (messages.length < 2) return defaultResult;

  const recentMessages = messages.slice(-6);
  const conversationSummary = recentMessages.map(m => `${m.role}: ${m.content.slice(0, 600)}`).join("\n");

  const foundIds: string[] = [];
  for (const m of messages) {
    if (m.role !== "assistant") continue;
    let match;
    const idPattern = /\[ID:\s*([a-zA-Z0-9_-]{10,})\]/g;
    while ((match = idPattern.exec(m.content)) !== null) {
      foundIds.push(match[1]);
    }
    const intentPattern = /---INTENT---[\s\S]*?market_id:\s*([a-zA-Z0-9_-]{10,})/g;
    while ((match = intentPattern.exec(m.content)) !== null) {
      if (!foundIds.includes(match[1])) foundIds.push(match[1]);
    }
  }

  let searchMarketId: string | null = null;
  if (foundIds.length === 0) {
    try {
      const markets = await fetchPolymarketSports();
      const allText = messages.map(m => m.content.toLowerCase()).join(" ");
      const stopWords = new Set(["the", "will", "this", "that", "with", "from", "have", "been", "more", "than", "most", "over", "under", "winner", "season", "league", "game", "match", "team", "player", "score", "points", "first"]);
      const scored = markets
        .map(m => {
          const name = (m.name || "").toLowerCase();
          const words = name.split(/\s+/).filter(w => w.length > 3 && !stopWords.has(w));
          if (words.length === 0) return { id: m.id, score: 0, matchCount: 0, name };
          const matchCount = words.filter(w => allText.includes(w)).length;
          return { id: m.id, score: matchCount / Math.max(words.length, 1), matchCount, name };
        })
        .filter(m => {
          const minCount = m.matchCount >= 1 && (m as any).score >= 0.8 ? 1 : 2;
          return m.score >= 0.6 && m.matchCount >= minCount;
        })
        .sort((a, b) => b.score - a.score || b.matchCount - a.matchCount);
      if (scored.length > 0) searchMarketId = scored[0].id;
    } catch {}
  }

  const modeContext = mode === "moneyball"
    ? "You think like a quant — focus on edges, mispricings, expected value, probabilities, Kelly sizing."
    : mode === "coach"
    ? "You think like a football manager — focus on form, matchups, momentum, rotation risk, tactical advantages."
    : "You think like an FPL scout — focus on player value, differentials, fixture swings, transfer targets.";

  try {
    const response = await anthropic.messages.create({
      model: "claude-opus-4-6",
      max_tokens: 1200,
      messages: [
        {
          role: "user",
          content: `You are the intelligence briefing agent for a sports analytics HUD. ${modeContext}

Analyze this conversation and produce a TARGETED intelligence briefing — not a data dump, but specific, actionable insights derived from what was discussed.

CONVERSATION:
${conversationSummary}

MARKET IDS FOUND: ${foundIds.length > 0 ? foundIds.join(", ") : (searchMarketId ? `${searchMarketId} (auto-detected from market name matching)` : "none")}

Return ONLY valid JSON:
{
  "market_id": "most relevant market ID from conversation or null",
  "market_reason": "1 sentence why this market matters",
  "summary": "1 crisp sentence — the single most important takeaway",
  "intel": [
    {
      "type": "finding|alert|recommendation|edge|comparison",
      "title": "Short punchy headline (5-8 words)",
      "body": "2-3 sentences of analysis specific to the conversation. Reference actual numbers, players, teams discussed. No generic filler.",
      "metrics": [{"label": "short", "value": "exact number", "trend": "up|down|neutral"}],
      "severity": "high|medium|low"
    }
  ],
  "players": [
    {
      "name": "FPL web_name (e.g. Palmer, Salah, Haaland)",
      "reason": "1 sentence — why this player matters in context of the conversation",
      "verdict": "buy|sell|hold|captain|avoid|monitor",
      "stats": [{"label": "short label", "value": "from conversation"}]
    }
  ],
  "tables": [{"type": "TABLE_TYPE", "title": "Title"}],
  "data_points": [{"label": "Label", "value": "number", "trend": "up|down|neutral"}]
}

INTEL CARD TYPES:
- "finding": A key discovery or stat from the analysis (blue)
- "alert": Risk warning, regression flag, or danger signal (red/amber)
- "recommendation": Actionable move — buy, sell, transfer, captain pick (green)
- "edge": Mispricing, market inefficiency, or value gap (gold)
- "comparison": Head-to-head or A-vs-B breakdown (purple)

PLAYERS ARRAY (CRITICAL):
- Extract EVERY player specifically discussed, compared, or recommended in the conversation
- Use exact FPL web_name format (e.g. "Palmer" not "Cole Palmer", "Salah" not "Mohamed Salah")
- Include their verdict: captain picks → "captain", transfer targets → "buy", players to sell → "sell", etc.
- Include key stats mentioned (projection, form, ownership %, fixture, points)
- Order by relevance to the conversation — most discussed first
- This is the MOST IMPORTANT part of the response — the user needs to see the players being discussed

RULES:
- Generate 2-4 intel cards that are SPECIFIC to this conversation
- Every card must reference actual data/players/teams from the conversation
- metrics values must be real numbers from the conversation (e.g. "99.94%", "+43.9pp", "56¢")
- Never produce generic cards like "Check the standings" or "Monitor form"
- The title should read like a Bloomberg terminal alert headline
- The body should feel like a concise analyst note, not a summary
- For market_id, use the LAST mentioned ID
- TABLE_TYPE: "epl_standings", "serie_a_standings", "la_liga_standings", "player_form", "fixture_difficulty"
- Pick AT MOST 1 table — ONLY if genuinely relevant (e.g. title race discussion → standings). Do NOT default to standings.
- data_points: max 3, only if there are key numbers not covered by intel cards`
        }
      ],
    });

    const text = response.content[0]?.type === "text" ? response.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return defaultResult;

    const parsed = JSON.parse(jsonMatch[0]);

    const intel: IntelCard[] = [];
    if (Array.isArray(parsed.intel)) {
      for (const card of parsed.intel.slice(0, 5)) {
        if (card.title && card.body && card.type) {
          intel.push({
            type: card.type,
            title: card.title,
            body: card.body,
            metrics: Array.isArray(card.metrics) ? card.metrics.slice(0, 3) : undefined,
            severity: card.severity || "medium",
          });
        }
      }
    }

    const players: PlayerContextCard[] = [];
    if (Array.isArray(parsed.players)) {
      for (const p of parsed.players.slice(0, 8)) {
        if (p.name) {
          players.push({
            name: p.name,
            reason: p.reason || "",
            verdict: p.verdict || "monitor",
            stats: Array.isArray(p.stats) ? p.stats.slice(0, 4) : [],
          });
        }
      }
    }

    return {
      market_id: parsed.market_id || (foundIds.length > 0 ? foundIds[foundIds.length - 1] : searchMarketId),
      market_reason: parsed.market_reason || "",
      summary: parsed.summary || "",
      intel,
      tables: Array.isArray(parsed.tables) ? parsed.tables.filter((t: any) => t && t.type).slice(0, 1) : [],
      data_points: Array.isArray(parsed.data_points) ? parsed.data_points.slice(0, 3) : [],
      players,
    };
  } catch (error: any) {
    console.error("[context-panel] Agent error:", error.message);
    const fallbackId = foundIds.length > 0 ? foundIds[foundIds.length - 1] : searchMarketId;
    if (fallbackId) {
      return { ...defaultResult, market_id: fallbackId, market_reason: "Referenced in conversation" };
    }
    return defaultResult;
  }
}
