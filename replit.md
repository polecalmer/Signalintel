# Signal - The Sports Intelligence Platform

## Overview

Signal is an analytics and prediction market platform for Fantasy Premier League (FPL). It aims to be the "Bloomberg Terminal for FPL" by integrating FPL data analysis with a dual prediction market engine. The platform provides a data-rich dashboard with a terminal-style UI across various views such as Markets, Research, Simulations, History, Scout (AI assistant), Vaults, and Portfolio. Key capabilities include mini-league live rankings, a GW Simulator for player projections, a Transfer Planner, a Leakage Detector, DGW Intelligence Alerts, and an AI-powered chat assistant called Scout.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
-   **Framework:** React with TypeScript, Vite
-   **UI:** shadcn/ui (New York style) built on Radix UI with Tailwind CSS v4
-   **Design:** Terminal/Bloomberg-inspired aesthetic, dark theme, sharp corners, monospace typography (JetBrains Mono).
-   **Customizable Widget Grid:** Responsive CSS grid layout with drag-to-reorder, preset size cycling, widget toggle, and persistence in `localStorage`.
-   **PWA / Mobile:** Progressive Web App with manifest and service worker. Mobile-first design with a bottom tab bar for small screens.

### Backend
-   **Runtime:** Node.js with Express 5
-   **Language:** TypeScript
-   **API:** RESTful JSON API (`/api/*`)
-   **Build:** Custom script using Vite for client and esbuild for server.

### Database
-   **Database:** PostgreSQL
-   **ORM:** Drizzle ORM with `drizzle-zod` for schema validation.
-   **Schema:** `shared/schema.ts` defining tables like `users`, `players`, `fixtures`, `markets`, `trades`, `conversations`, etc.
-   **IDs:** UUID-based primary keys.

### Authentication
-   **Privy:** Wallet + email login methods. Embedded wallets are auto-created.
-   **Flow:** Unauthenticated users land on a single page, authenticated users access the full application. Users link their FPL Team ID post-login.

### Pages Structure (all require authentication)
-   `/`: Terminal (Main dashboard)
-   `/markets`: Markets (Gamified analysis with signal voting, crowd sentiment)
-   `/research`: Analysis (Squad intelligence & research feed)
-   `/simulations`: Transfers & Squad (Match/gameweek simulations, Transfer Planner)
-   `/history`: History (Historical player data)
-   `/scout`: Intelligence (Two-layer IDE: Agent Selector Grid → IDE-like research workspace with data panels)
-   `/vaults`: Vaults (Private betting pools)
-   `/portfolio`: Dashboard (Portfolio overview)
-   `/settings`: Settings (Profile management)
-   `/manager/:id`: Manager Profile (FPL manager deep-dive from mini-league clicks)
-   `/status`: Status (Real-time site analytics & system health)

### Technical Implementations
-   **Mini-League Live Rankings:** Estimated scoring with bonus, auto-subs, and chip tracking.
-   **Mini-League Comparison:** Compare 1-5 managers with customizable charts (cumulative points, rank progression, GW points bar), stats cards (avg/GW, best/worst GW, hits, consistency), and chip timeline. Integrated as a "Compare" tab in the Mini-League widget.
-   **GW Simulator:** Poisson match outcome model, player projection engine with DEFCON ratings, 3-GW lookahead.
-   **Transfer Planner:** Top targets, differential mode, hit simulator.
-   **Leakage Detector:** Identifies underperforming players with "Waste Score."
-   **Squad Test Mode:** Visual squad builder with formation selector, player swapping, and real-time projected points.
-   **DGW Intelligence Alerts:** Detects and alerts on upcoming double gameweeks.
-   **Scout AI:**
    -   Unified tool-use architecture (`streamScoutResponse` function) using Anthropic tool calls (e.g., `get_player_stats`, `get_fixture_difficulty`, `compare_players`, `analyze_price_form_correlation`).
    -   **Model:** Claude Opus 4.6.
    -   **Opponent modelling:** Tools for `predict_rival_transfers`, `get_chip_tracker`, `get_effective_ownership`.
    -   **Moneyball Mode:** Quant persona with multi-lens analysis framework: Monte Carlo simulations (`project_league_table`), FPL Crowd Intelligence (`get_fpl_crowd_signals` — ownership trajectory, transfer momentum, crowd conviction based on Bespoke Research), correlation analysis (`scan_pl_correlations`), plus `compute_expected_value`, `kelly_criterion`, `get_orderbook_depth`. For season-long markets, must use at least 2 of 3 analytical lenses (Monte Carlo, Crowd Signals, Correlation).
    -   **Coach Mode:** "The Gaffer" — managerial persona that reads momentum shifts, form trajectories, tactical matchups, squad dynamics, rotation risk, and the intangibles that stats alone miss. Uses same tools but interprets through a coaching lens. Emerald/green color scheme.
    -   **Signal Mode (default):** Multi-agent router/synthesis architecture. Sends the user's question to all 3 personas (Scout, Coach, Quant) in parallel via `runParallelAgents` using non-streaming `anthropic.messages.create` with independent tool loops (up to 8 iterations each, 55s timeout). Results are collected via `Promise.allSettled`, then a synthesis agent (Opus 4.6) produces a unified intelligence brief streamed to the user. Cyan/indigo gradient UI. Functions: `runSingleAgentNonStreaming`, `runParallelAgents`, `streamSynthesizedResponse` in `server/scout.ts`. Route branches on `mode === "signal"` in `server/routes.ts`.
    -   **Hallucination firewall:** Post-validation layer to prevent unverified information including crowd signal fabrication detection.
    -   **Market Microstructure:** Polymarket-style market impact analysis. `get_orderbook_depth`, `scan_pl_correlations`, and `analyze_price_form_correlation` all compute buy/sell impact at $500/$1K/$2K by walking the orderbook — showing average fill price, worst fill, price impact %, partial fill warnings, and executability verdicts. Identifies "phantom markets" where quoted prices aren't actually executable.
    -   **Context Panel Auto-Detection:** The right-side ContextMarketPanel auto-detects market IDs from AI conversation content (via `[ID:xxx]` patterns in tool outputs) and renders a full market detail view with price chart, yes/no prices, volume, change %, description, and Polymarket trade link. Falls back to a generic market list when no market is detected in the conversation.
-   **FPL Manager Profile:** Clickable from mini-league entries → `/manager/:id` page with full season GW history, overall/GW rank charts, current squad, recent transfers, chips used, past seasons, and computed analytics (avg/best/worst GW, consistency, bench points, hit costs). API: `/api/fpl/manager/:id`.
-   **Markets:** Multi-sport prediction markets (EPL, UCL, Serie A, La Liga, NBA, NFL, World Cup) with signal voting and crowd sentiment. Serie A (Scudetto, Top 4, Capocannoniere, Retrocessione) and La Liga (Title, Top 4, Pichichi, Descenso) race categories with team-based market detection. Analysis-only mode; users are redirected to Polymarket for trading. Live league standings tables (via Biwenger API) for EPL, Serie A, and La Liga with UCL/UEL/relegation zone indicators.

## External Dependencies

-   **PostgreSQL Database:** Primary data store.
-   **Polymarket:** Public Gamma API for prediction market data (read-only).
-   **Claude (Anthropic SDK):** Used by Scout AI for conversational capabilities.
-   **NPM Dependencies:** `drizzle-orm`, `express`, `@tanstack/react-query`, `recharts`, `wouter`, `zod`, `Radix UI`, `tailwindcss`.
-   **Biwenger API:** Free public API for EPL/La Liga/Serie A standings data (`biwenger.as.com/api/v2/competitions/`).
-   **Opta (Stats Perform):** Optional premium data source for enhanced Scout AI capabilities.
-   **Replit-Specific Dependencies:** `@replit/vite-plugin-runtime-error-modal`, `@replit/vite-plugin-cartographer`, `@replit/vite-plugin-dev-banner`, `vite-plugin-meta-images`.