# Bespoke Markets

## Overview

Bespoke Markets is an analytics and prediction market platform for Fantasy Premier League (FPL), aiming to be the "Bloomberg Terminal for FPL." It integrates FPL data analysis (player stats, fixtures, edge signals) with a dual prediction market engine. This includes public markets leveraging Polymarket's platform for major sporting events and proprietary "Vaults" offering parimutuel betting pools with USDC escrow and automated settlement. The platform provides a data-rich dashboard with terminal-style UI across various views such as Markets, Research, Simulations, History, Scout (AI assistant), Vaults, and Portfolio. Key capabilities include mini-league live rankings with estimated scoring and chip tracking, a GW Simulator for player projections and match outcomes, a Transfer Planner, a Leakage Detector for underperforming players, DGW Intelligence Alerts, and an AI-powered chat assistant called Scout.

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
- **Key Tables:** `users`, `players`, `fixtures`, `markets`, `trades`, `positions`, `orders`, `edgeSignals`, `conversations`, `messages`.
- **IDs:** UUID-based primary keys.
- **Seeding:** `server/seed.ts` populates data on first run.

### Storage Layer
- **Pattern:** Repository/Storage pattern using `IStorage` interface and `DatabaseStorage` class for database abstraction.

### Pages Structure
- `/`: Terminal (Main dashboard)
- `/markets`: Markets (Trading interface)
- `/research`: Analysis (Squad intelligence & research feed, requires Team ID login)
- `/simulations`: Transfers & Squad (Match/gameweek simulations, Transfer Planner, Leakage Detector, Squad Test Mode)
- `/history`: History (Historical player data)
- `/scout`: Scout (AI chat assistant)
- `/vaults`: Vaults (Private betting pools)
- `/portfolio`: Dashboard (Portfolio overview)

### Technical Implementations
- **Mini-League Live Rankings:** Estimated scoring based on live GW points, estimated bonus, auto-substitutions, and chip usage.
- **GW Simulator:** Poisson match outcome model, player projection engine with DEFCON ratings, and 3-GW lookahead.
- **Transfer Planner:** Top targets, differential mode, and hit simulator.
- **Leakage Detector:** Identifies underperforming players with "Waste Score" and suggests replacements.
- **Squad Test Mode:** Visual pitch-layout squad builder with formation selector (7 formations), player swapping between starting XI and bench, captain/vice-captain management, player replacement from full pool, and real-time projected points with captain multiplier.
- **DGW Intelligence Alerts:** Detects and alerts on upcoming double gameweeks.
- **Scout AI:** Streaming chat via Claude sonnet-4-5 (Anthropic SDK) with extended thinking enabled for internal validation. War room commander persona — clean, decisive output without verbose thinking/working steps. Server pre-computes squad validation (club counts, position counts, locked clubs) from the FPL API before sending to the AI, so the model receives verified facts rather than raw data to interpret. Supports intent detection, persistence of conversations, and **image upload** (file picker + clipboard paste) for FPL screenshot analysis — users can upload full squad or mid-transfer screenshots to discuss transfer decisions with AI. Both the main Scout tab and the Scout command palette support image uploads.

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