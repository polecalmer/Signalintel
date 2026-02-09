# Bespoke Markets

## Overview

Bespoke Markets is a Fantasy Premier League (FPL) analytics and prediction market platform — described as the "Bloomberg Terminal for FPL." It combines deep FPL data analysis (player stats, fixtures, edge signals) with a dual prediction market engine:

1. **Public Markets** — A UI layer wrapping Polymarket's prediction markets for major sporting events
2. **Bespoke Markets (Vaults)** — Proprietary parimutuel betting pools where users create private leagues with USDC escrow and automated settlement

The current implementation is a full-stack web application with a terminal-style UI, seeded with FPL player data, fixtures, and edge signals. The Markets section pulls live prediction market data from Polymarket's public Gamma API (no API key required). It serves as a data-rich dashboard with multiple views: Terminal (home), Markets, Research, Simulations, History, Scout (AI assistant), Vaults, and Portfolio.

### Mini-League Live Rankings
- **Estimated Scoring:** League standings are re-ranked by estimated total points, factoring in:
  - Live GW points from FPL live API (`event/{gw}/live/`)
  - Estimated bonus from BPS rankings (top 3 BPS per fixture get 3/2/1 bonus) — only for non-finished fixtures
  - Guaranteed auto-substitutions (starters with 0 minutes in finished fixtures replaced by eligible bench players)
  - Transfer costs deducted
- **Fixture Awareness:** Uses `finished_provisional`/`finished` flags to distinguish between in-progress and completed fixtures
- **Chip Tracking:** Fetches chip usage (Wildcard, Free Hit, Bench Boost, Triple Captain) per manager from entry history API
- **Data Fields:** `est_gw_points`, `est_total`, `est_rank`, `est_bonus`, `auto_sub_points`, `active_chip` per standing entry

### GW Simulator (Simulations Tab)
- **Engine:** `server/simulations.ts` — Poisson match outcome model + player projection engine
- **Match Probabilities:** Uses FPL team strength ratings (attack_home, attack_away, defence_home, defence_away) with Poisson distribution to compute home/draw/away percentages and expected goals
- **DEFCON Ratings:** Defensive Condition rating (1-5 scale) computed from goals conceded per game and clean sheet %. DEFCON 1 = best defense, DEFCON 5 = weakest. Applied as clean sheet bonus for GKP (0.6x), DEF (0.4x), and MID (0.15x) positions
- **Player Projections:** Weighted model combining form (30%), per-90 points rate (35%), xGI conversion (25%), and ppg (10%), adjusted for fixture difficulty, start likelihood, and opponent DEFCON
- **3-GW Lookahead:** Projects points across the next 3 gameweeks, aggregating per-fixture projections. DGW teams get credit for each fixture. Shows fixture run-in tags with difficulty color coding
- **Filters:** Players must have 3+ starts and 90+ minutes to appear in projections (prevents small-sample inflation)
- **DGW-Aware Projections:** Next-GW `projected_pts` sums across all fixtures in a double gameweek (not just the first fixture)
- **Caching:** 5-minute TTL server-side cache
- **Endpoint:** `GET /api/simulations` returns fixtures_by_gw (3 GWs), defcon_ratings, and top 100 player projections with projected_3gw totals

### Transfer Planner (Simulations Sub-tab)
- **Sub-tabs:** Simulations page has "Projections" and "Transfer Planner" tabs in the header
- **Top Targets Table:** Shows all players ranked by value metrics (V/GW = projected_pts/price, V/3G = projected_3gw/price), with position filter, max price filter, and sortable columns
- **Differential Mode:** Toggle to filter players under 15% ownership, sorted by differential score (projected_3gw weighted by inverse ownership)
- **Hit Simulator:** Right sidebar where users add transfer pairs (sell/buy), search players by name, see per-pair net GW and 3GW delta
- **Impact Summary:** Shows Net GW Gain, Net 3GW Gain, Hit Cost (-4 per extra transfer beyond free transfers), and Break-even GW
- **Free Transfers:** Adjustable 0-5 counter that reduces hit cost accordingly

### Leakage Detector (Simulations Sub-tab)
- **Purpose:** Identifies underperforming players (duds) who start often but deliver poor value relative to their cost
- **Waste Score:** Computed from projected_3gw vs position average, weighted by price (higher price = more wasteful underperformance)
- **Severity Levels:** SEVERE (score >= 6), HIGH (score >= 4), MODERATE (score > 2)
- **Filters:** Position filter, price buffer for replacement search (default +£0.5)
- **Replacements:** For each leak, suggests up to 5 same-position players with better projections within budget, showing upgrade delta (GW/3GW) and price savings
- **Expandable Rows:** Click to reveal fixtures, detailed stats, and replacement table

### DGW Intelligence Alerts
- **Detection:** Scans next 5 upcoming gameweeks for teams with 2+ fixtures (double gameweeks)
- **Alert Content:** Lists DGW teams, number of extra matches, and top 8 key players sorted by form with price/ownership
- **Priority:** DGW alerts for the next gameweek get priority 95 (near top of feed); future DGWs get priority 35
- **Display:** Purple badge in intelligence feed with "DGW Alert" type

### Scout AI (Chat Assistant)
- **Backend:** `server/scout.ts` — Streaming chat with Claude claude-sonnet-4-5 via Replit AI Integrations (Anthropic SDK)
- **Auth:** Uses `AI_INTEGRATIONS_ANTHROPIC_API_KEY` and `AI_INTEGRATIONS_ANTHROPIC_BASE_URL` env vars (auto-provisioned)
- **Live Context:** Builds real-time context from FPL bootstrap API (top 30 players by form, injury updates), Polymarket odds (top 20 markets), and GW projections from simulations engine. Cached with 5-minute TTL
- **Intent Detection:** When users express trading/betting intent, Scout outputs structured `---INTENT---` blocks with type (BUY_YES/BUY_NO/SELL/HEDGE/COMPARE), market name, confidence, edge %, and reasoning
- **Persistence:** Conversations and messages stored in PostgreSQL via `conversations` and `messages` tables
- **Streaming:** SSE (Server-Sent Events) for real-time response streaming via `POST /api/scout/chat/:id`
- **Endpoints:**
  - `GET /api/scout/conversations` — List all conversations
  - `GET /api/scout/conversations/:id` — Get conversation with messages
  - `POST /api/scout/conversations` — Create new conversation
  - `DELETE /api/scout/conversations/:id` — Delete conversation
  - `POST /api/scout/chat/:id` — Send message and stream AI response
- **Frontend:** React chat UI with conversation sidebar, streaming message display, intent card rendering, and quick-prompt suggestions

### Customizable Widget Grid (Terminal)
- **Layout:** CSS Grid with custom mouse-based resize handles (no external library)
- **Components:** `ResizableWidget` (individual widget with resize handles), `WidgetGrid` (grid renderer), `WidgetDropdown` (toggle visibility), `useWidgetLayout` (state/persistence hook)
- **File:** `client/src/components/terminal/WidgetGrid.tsx`
- **Resize:** Each widget has 3 resize handles — right edge (width/colSpan), bottom edge (height in px), and corner (both). Drag to dynamically adjust. Width snaps to 1–3 grid columns, height is continuous 120–900px.
- **Reorder:** Up/down arrow buttons in widget title bar to swap position in the grid
- **Persistence:** Widget visibility in `localStorage` key `bespoke-widget-visibility`, order in `bespoke-widget-order-v3`, dimensions (colSpan + height) in `bespoke-widget-dimensions-v1`
- **Dropdown:** "Widgets" button in terminal header opens a dropdown to toggle widget visibility with checkmarks
- **Reset:** "Reset Layout" button restores default positions, visibility, and dimensions
- **Responsive:** 3 columns on desktop (>=1024px), 2 on tablet (>=640px), 1 on mobile
- **Cleanup:** Resize listeners are cleaned up on unmount and window blur to prevent memory leaks
- **Widgets:** pitch, gw-status, mini-league, edge-signals, projections, xstats, markets-ticker, intel-feed

### Polymarket Integration
- **Service:** `server/polymarket.ts` fetches live sports markets from `https://gamma-api.polymarket.com/events`
- **Caching:** 5-minute TTL server-side cache to avoid excessive API calls
- **Categories:** Soccer only — EPL, UCL, La Liga, Serie A, Bundesliga, World Cup (filtered from broader Polymarket sports data)
- **Fallback:** If Polymarket returns empty data, the endpoint falls back to seeded DB mock data
- **No auth required:** The Gamma API is public and free for read-only access
- **Data mapping:** Polymarket events/markets → normalized format matching frontend schema (name, category, volume, yes_price, no_price, change_pct, etc.)

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework:** React with TypeScript, bundled by Vite
- **Routing:** Wouter (lightweight client-side router)
- **UI Components:** shadcn/ui (New York style) built on Radix UI primitives with Tailwind CSS v4
- **Data Fetching:** TanStack React Query with a custom `apiRequest` helper and `getQueryFn` factory
- **Charts:** Recharts for data visualization (area charts, pie charts, line charts)
- **Fonts:** Space Grotesk (display), JetBrains Mono (monospace/terminal), Inter (body)
- **Design Language:** Terminal/Bloomberg-inspired aesthetic with sharp corners (all radii set to 0), monospace typography, dark theme support, and a financial dashboard layout
- **Path Aliases:** `@/` maps to `client/src/`, `@shared/` maps to `shared/`, `@assets/` maps to `attached_assets/`

### Backend
- **Runtime:** Node.js with Express 5
- **Language:** TypeScript, executed via `tsx`
- **API Pattern:** RESTful JSON API under `/api/*` prefix
- **Key Endpoints:**
  - `GET /api/players` — All FPL players
  - `GET /api/players/:id` — Single player
  - `GET /api/fixtures?gameweek=N` — Fixtures, optionally filtered by gameweek
  - `GET /api/markets` — Prediction markets, optionally filtered by category
  - `GET /api/markets/:id` — Single market
  - `GET /api/markets/:id/orders` — Order book for a market
  - `GET /api/edge-signals` — Edge signals enriched with player names
- **Dev Server:** Vite dev server is integrated as middleware in development; static files served in production from `dist/public`
- **Build:** Custom build script using Vite for client and esbuild for server, outputting to `dist/`

### Database
- **Database:** PostgreSQL (required via `DATABASE_URL` environment variable)
- **ORM:** Drizzle ORM with `drizzle-zod` for schema validation
- **Schema Location:** `shared/schema.ts` (shared between client and server)
- **Migrations:** Managed via `drizzle-kit push` (no migration files approach)
- **Key Tables:**
  - `users` — Basic auth (username/password)
  - `players` — FPL player data (name, team, position, xG, xA, form, ownership, points, etc.)
  - `fixtures` — Match fixtures with difficulty ratings and scores
  - `markets` — Prediction markets
  - `trades` — User trade history
  - `positions` — User portfolio positions
  - `orders` — Market order books
  - `edgeSignals` — Model-vs-market edge opportunities
- **IDs:** UUID-based primary keys using `gen_random_uuid()`
- **Seeding:** `server/seed.ts` populates the database with realistic FPL data on first run

### Storage Layer
- **Pattern:** Repository/Storage pattern via `IStorage` interface implemented by `DatabaseStorage` class in `server/storage.ts`
- **Purpose:** Abstracts all database operations, making it possible to swap implementations

### Pages Structure
| Route | Page | Purpose |
|-------|------|---------|
| `/` | Terminal | Main dashboard with pitch view, intelligence feed, mini-league, rank panel |
| `/markets` | Markets | Prediction market trading interface with order books and charts |
| `/research` | Research | Curated FPL research feed, rival watch, team context |
| `/simulations` | Simulations | Match and gameweek outcome simulations |
| `/history` | History | Historical player performance data browser |
| `/scout` | Scout | AI-powered chat assistant for FPL analysis |
| `/vaults` | Vaults | Private betting pool management and league standings |
| `/portfolio` | Dashboard | Portfolio overview with P&L, positions, allocation |

## External Dependencies

### Required Services
- **PostgreSQL Database** — Primary data store, must be provisioned and `DATABASE_URL` set as environment variable

### Key NPM Dependencies
- **drizzle-orm** + **drizzle-kit** — Database ORM and migration tooling
- **pg** — PostgreSQL client driver
- **express** v5 — HTTP server framework
- **@tanstack/react-query** — Server state management
- **recharts** — Charting library
- **wouter** — Client-side routing
- **zod** + **drizzle-zod** — Runtime validation and schema generation
- **Radix UI** — Full suite of accessible UI primitives (dialog, dropdown, tabs, tooltip, etc.)
- **tailwindcss** v4 — Utility-first CSS via Vite plugin
- **vaul** — Drawer component
- **cmdk** — Command palette
- **embla-carousel-react** — Carousel component
- **react-day-picker** — Calendar/date picker
- **input-otp** — OTP input component

### Replit-Specific
- **@replit/vite-plugin-runtime-error-modal** — Runtime error overlay in development
- **@replit/vite-plugin-cartographer** — Dev tooling (dev only)
- **@replit/vite-plugin-dev-banner** — Dev banner (dev only)
- Custom `vite-plugin-meta-images` for OpenGraph meta tag management

### Future/Planned Integrations (from roadmap)
- **Polymarket** — Conditional Token Framework (CTF) for public prediction markets
- **Smart Contracts** — Parimutuel vault escrow on-chain (USDC on Polygon/similar)
- **FPL Official API** — Oracle data source for automated settlement
- **Redis** — Planned for caching live odds (not yet implemented)
- **Meta-transactions/Relayer** — Gas-free trading experience (planned)