# Signal - The Sports Intelligence Platform

## Overview

Signal is an analytics and prediction market platform for Fantasy Premier League (FPL), aiming to be the "Bloomberg Terminal for FPL." It integrates FPL data analysis (player stats, fixtures, edge signals) with a dual prediction market engine. This includes public markets leveraging Polymarket's platform for major sporting events and proprietary "Vaults" offering parimutuel betting pools with USDC escrow and automated settlement. The platform provides a data-rich dashboard with terminal-style UI across various views such as Markets, Research, Simulations, History, Scout (AI assistant), Vaults, and Portfolio. Key capabilities include mini-league live rankings with estimated scoring and chip tracking, a GW Simulator for player projections and match outcomes, a Transfer Planner, a Leakage Detector for underperforming players, DGW Intelligence Alerts, and an AI-powered chat assistant called Scout.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework:** React with TypeScript, Vite for bundling
- **Routing:** Wouter
- **UI Components:** shadcn/ui (New York style) built on Radix UI with Tailwind CSS v4
- **Data Fetching:** TanStack React Query
- **Charts:** Recharts
- **Fonts:** JetBrains Mono (unified single font across entire app)
- **Design Language:** Terminal/Bloomberg-inspired aesthetic, dark theme, sharp corners, monospace typography.
- **Path Aliases:** `@/` for `client/src/`, `@shared/` for `shared/`, `@assets/` for `attached_assets/`.
- **Customizable Widget Grid:** Responsive CSS grid layout with drag-to-reorder, preset size cycling (sm/md/lg/full → column spans), widget toggle on/off, and persistent order/size/visibility in `localStorage`. Grid snaps widgets to columns (1/2/3 col responsive) preventing overlap and misalignment.
- **PWA / Mobile:**
  - Progressive Web App with manifest, service worker (stale-while-revalidate + offline shell caching), app shortcuts
  - Mobile bottom tab bar (5 tabs: Terminal, Scout, Markets, Transfers, More) via `MOBILE_TAB_ITEMS` in TerminalLayout — visible on screens < md, replaces sidebar
  - Desktop sidebar hidden on mobile, secondary nav bar hidden on mobile
  - Safe area support via `env(safe-area-inset-bottom)`, `viewport-fit=cover`, `100dvh`
  - All key pages (Terminal, Markets, Scout) responsive with mobile-first Tailwind classes
  - Scout command palette and chat input positioned above mobile tab bar (56px offset)

### Backend
- **Runtime:** Node.js with Express 5
- **Language:** TypeScript, executed via `tsx`
- **API Pattern:** RESTful JSON API (`/api/*`)
- **Key Endpoints:** `/api/players`, `/api/fixtures`, `/api/markets`, `/api/edge-signals`, and Scout AI endpoints for chat.
- **Dev Server:** Vite dev server integrated as middleware.
- **Build:** Custom script using Vite for client and esbuild for server.

### Database
- **Database:** PostgreSQL (via `DATABASE_URL`)
- **ORM:** Drizzle ORM with `drizzle-zod` for schema validation
- **Schema Location:** `shared/schema.ts`
- **Migrations:** Managed via `drizzle-kit push`
- **Key Tables:** `users`, `players`, `fixtures`, `markets`, `trades`, `positions`, `orders`, `edgeSignals`, `conversations`, `messages`, `statusPageViews`, `statusTotals`, `statusDailyStats`, `statusWeeklyStats`, `statusDailyIps`, `statusWeeklyIps`, `statusAllTimeIps`, `statusAllTimeSessions`, `signalVotes`, `signalUsers`.
- **IDs:** UUID-based primary keys.
- **Seeding:** `server/seed.ts` populates data on first run.

### Storage Layer
- **Pattern:** Repository/Storage pattern using `IStorage` interface and `DatabaseStorage` class for database abstraction.

### Authentication Flow
- **Unified Landing Page:** Unauthenticated users always see a single landing page (`client/src/pages/landing.tsx`) with Privy wallet creation/sign-in CTA. No scattered login prompts on individual pages.
- **Auth Gate:** `AuthGate` component in `App.tsx` checks Privy authentication. Unauthenticated → landing page. Authenticated → full app routes.
- **Privy:** Wallet + email login methods. Embedded wallets auto-created for users without one on login.
- **Post-login:** Users are prompted to link FPL Team ID on first visit to Scout. 5 free AI prompts, then premium paywall.

### Pages Structure (all require authentication)
- `/`: Terminal (Main dashboard)
- `/markets`: Markets (Gamified "Add Intelligence" — league portal cards (EPL, UCL, World Cup) → market grid with signal voting, crowd sentiment, leaderboard)
- `/research`: Analysis (Squad intelligence & research feed, requires Team ID login)
- `/simulations`: Transfers & Squad (Match/gameweek simulations, Transfer Planner, Leakage Detector, Squad Test Mode)
- `/history`: History (Historical player data)
- `/scout`: Scout (AI chat assistant)
- `/vaults`: Vaults (Private betting pools)
- `/portfolio`: Dashboard (Portfolio overview)
- `/settings`: Settings (Profile management — username editing with 3-change limit, Twitter/X handle linking, wallet address display, USDC balance, account plan info)
- `/status`: Status (Real-time site analytics & system health)

### Technical Implementations
- **Mini-League Live Rankings:** Estimated scoring based on live GW points, estimated bonus, auto-substitutions, and chip usage.
- **GW Simulator:** Poisson match outcome model, player projection engine with DEFCON ratings, and 3-GW lookahead.
- **Transfer Planner:** Top targets, differential mode, and hit simulator.
- **Leakage Detector:** Identifies underperforming players with "Waste Score" and suggests replacements.
- **Squad Test Mode:** Visual pitch-layout squad builder with formation selector (7 formations), player swapping between starting XI and bench, captain/vice-captain management, player replacement from full pool, and real-time projected points with captain multiplier.
- **DGW Intelligence Alerts:** Detects and alerts on upcoming double gameweeks.
- **Scout AI:** Unified tool-use architecture across ALL AI-powered features. Every Scout entry point (main chat page, floating command palette, market analysis, intelligence feed quick-recs) routes through the single `streamScoutResponse` function in `server/scout.ts`. This uses structured Anthropic tool calls — the model calls specific tools (get_player_stats, get_fixture_difficulty, get_user_team, get_mini_league, compare_players, get_prediction_markets, analyze_price_form_correlation, etc.) to fetch only the data it needs. Tool definitions and execution handlers in `server/scout-tools.ts`. Tool-call loop supports up to 5 rounds of tool invocations per query. **Model:** Claude Opus 4.6 for all query types. **Opponent modelling:** Tools for predict_rival_transfers (analyzes squad weaknesses), get_chip_tracker (tracks chip usage across mini-league), get_effective_ownership (EO calculations within specific mini-leagues). **Price-Form Correlation:** `analyze_price_form_correlation` tool computes Pearson correlation, rolling 5-GW windows, lead/lag cross-correlation, z-score divergences, result-impact averages, and streak analysis between market price and season points for any PL team. **Hallucination firewall:** Post-validation layer that checks response for unverified prices, goal/assist counts, ownership stats, and narrative fabrication patterns against actual tool results. Logs flags server-side. War room commander persona. Supports image upload, trade signals, conversation persistence. Minimal seed context provides team summary; all detailed data fetched on-demand via tools. **Player name matching:** Scored matching with initial-dot support (e.g., "M.Fernandes" matches first initial + surname), returning multiple close matches for disambiguation. **Moneyball Mode:** Dual-mode system (Scout/Quant) with mode parameter passed through API. Moneyball mode transforms Scout into a stats PhD persona focused on quantitative prediction market trading. Dedicated tools: `compute_expected_value` (EV with confidence adjustment, Sharpe ratio), `kelly_criterion` (full/half/quarter Kelly, risk-of-ruin), `scan_pl_correlations` (multi-team divergence scanner ranking by z-score), `project_league_table` (Monte Carlo simulation with Poisson match model, form-weighted team strengths). Frontend: SCOUT/QUANT toggle in header with amber color theme, mode-specific quick prompts, distinct background gradients. Mode switching clears conversation history.
- **Markets:** Analysis-only mode. In-app betting removed; users are redirected to Polymarket for trading. YES/NO prices displayed as static labels.

## External Dependencies

- **PostgreSQL Database:** Primary data store.
- **Polymarket:** Public Gamma API for prediction market data (read-only, no API key).
- **Claude (Anthropic SDK):** Used by Scout AI for conversational capabilities.
- **NPM Dependencies:**
    - `drizzle-orm`, `drizzle-kit`, `pg`
    - `express` v5
    - `@tanstack/react-query`
    - `recharts`
    - `wouter`
    - `zod`, `drizzle-zod`
    - `Radix UI`, `tailwindcss` v4
    - `vaul`, `cmdk`, `embla-carousel-react`, `react-day-picker`, `input-otp`
- **Opta (Stats Perform):** Optional premium data source for Scout AI. When `OPTA_API_KEY` is set, Scout gets enhanced with Opta's granular match stats, shot-level xG, defensive actions, progressive passing data, and detailed match statistics. Falls back gracefully to FPL API data when Opta is not configured. Service layer in `server/opta.ts`, status endpoint at `/api/opta/status`.
- **Replit-Specific Dependencies:**
    - `@replit/vite-plugin-runtime-error-modal`
    - `@replit/vite-plugin-cartographer`
    - `@replit/vite-plugin-dev-banner`
    - `vite-plugin-meta-images`

## Security

### Hardening (Feb 2026)
- **Security Headers:** Helmet.js with CSP, X-Frame-Options, HSTS, X-Content-Type-Options
- **Rate Limiting:** express-rate-limit — 300 req/15min general API, 30 req/15min for AI endpoints (`/api/scout/*`, `/api/markets/:id/analysis`)
- **Input Validation:** Zod schemas enforce types on all POST endpoints (trades, execute-trade, quick-rec)
- **Prompt Injection Prevention:** Chat history roles validated to "user"/"assistant" only, content truncated to 10k chars, history capped at 50 messages, control characters stripped
- **Image Upload Validation:** Allowed types: JPEG/PNG/GIF/WebP only, max 4MB per image, max 5 images
- **Password Hashing:** bcrypt (10 rounds) on all `createUser` calls; `verifyPassword` helper available
- **Error Sanitization:** 500 errors return generic "Internal Server Error" — no raw error.message leakage
- **CORS:** Configured via `ALLOWED_ORIGINS` env var (comma-separated origins); defaults to permissive in dev
- **JSON Body Limit:** 5MB (reduced from 20MB)
- **Admin Auth:** Server-side `requireAdmin` middleware on `GET /api/status` — requires `x-admin-token` header matching `ADMIN_PASSWORD`
- **FPL API Timeouts:** All FPL fetch calls use AbortController with 10s timeout via `fetchWithTimeout` helper (server/fpl.ts, server/scout-tools.ts, server/scout.ts)
- **IP Privacy:** Raw IPs hashed with SHA-256 + salt before database storage in status tracking
- **Session Cleanup:** Periodic 60s interval cleans stale sessions from activeSessions Map (prevents memory leak)
- **Service Worker:** Precache uses individual `cache.add()` with error handling per URL — single 404 won't crash SW installation
- **Trade Execution:** Uses actual market yes/no prices instead of hardcoded 0.5; "scout-trader" is system user for AI-initiated trades
- **Server-Side Signing Architecture (Feb 2026):** All CLOB API credentials (key/secret/passphrase) are stored server-side only and never exposed to the client. The `/api/polymarket/credentials` endpoint was removed. Trading operations use explicit authenticated server endpoints (`POST /api/polymarket/order`, `GET /api/polymarket/orders`, `GET /api/polymarket/trades`, `DELETE /api/polymarket/order/:orderId`, `DELETE /api/polymarket/orders`). Client-side only handles wallet-based order signing via `ClobClient.createOrder()` (no credentials needed). The CLOB proxy was removed entirely. The relay proxy no longer passes through client-sent `poly_*` headers — all API authentication headers are generated server-side only.
- **Dependencies:** npm audit fix applied; remaining 4 moderate vulns are in dev-only drizzle-kit (accepted risk)

## Quality & CI/CD

### Testing
- **Framework:** Vitest with jsdom environment, React Testing Library
- **Config:** `vitest.config.ts` with path aliases matching Vite config
- **Setup:** `vitest.setup.ts` loads jest-dom matchers
- **Test Files:** `shared/schema.test.ts` (schema validation), `server/routes.test.ts` (storage interface), `server/scout-tools.test.ts` (player matching, hallucination firewall)
- **Run:** `npx vitest run` (single run) or `npx vitest` (watch mode)

### Linting
- **ESLint 9** with flat config (`eslint.config.js`): typescript-eslint, react-hooks, react-refresh, prettier compat
- **Rules:** Errors on hooks violations and dead code; warns on unused vars, explicit any, empty blocks
- **Run:** `npx eslint server/ shared/ client/src/`

### Formatting
- **Prettier** with `.prettierrc`: 2-space indent, double quotes, trailing commas, 100 char width
- **Run:** `npx prettier --check "client/src/**/*.{ts,tsx}" "server/**/*.ts" "shared/**/*.ts"`

### CI/CD
- **GitHub Actions** workflow at `.github/workflows/ci.yml`
- **Pipeline:** Install → Type check (tsc) → Lint (ESLint, errors fail) → Format check (Prettier, advisory) → Test (Vitest) → Build
- **Triggers:** Push to main, pull requests to main