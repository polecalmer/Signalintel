# Bespoke Markets

The Bloomberg Terminal for Fantasy Premier League.

Bespoke Markets is an analytics and prediction market platform that combines FPL data analysis with prediction market intelligence. It provides a data-rich, terminal-style dashboard for serious FPL managers who want an edge.

## Features

### Terminal Dashboard
Customizable widget grid with drag-to-reorder, resizable widgets, and persistent layout. Widgets include live player stats, fixture difficulty, edge signals, prediction market odds, mini-league standings, and more.

### Scout AI
AI-powered assistant (Claude) that acts as a "war room commander" for FPL decisions. Features include:
- Streaming chat with live FPL data context
- Image upload for FPL screenshot analysis (squad screenshots, transfer pages)
- Transfer recommendations with club-limit and position enforcement
- Player comparisons with GW-by-GW history
- Wildcard/chip strategy planning

### Markets
Live prediction market data from Polymarket for sports events, with edge signal detection comparing market odds to model projections.

### Simulations
- **GW Simulator** - Poisson match outcome model with player projections and DEFCON ratings
- **Transfer Planner** - Top targets, differential mode, and hit simulator
- **Leakage Detector** - Identifies underperforming players with "Waste Score"
- **Squad Test Mode** - Visual pitch-layout squad builder with 7 formations

### Mini-League Rankings
Live estimated scoring with bonus predictions, auto-substitution modeling, and chip tracking across your mini-leagues.

### DGW Intelligence
Automatic detection and alerts for upcoming double gameweeks with fixture analysis.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React, TypeScript, Vite |
| Routing | Wouter |
| UI | shadcn/ui, Radix UI, Tailwind CSS v4 |
| Data Fetching | TanStack React Query |
| Charts | Recharts |
| Backend | Node.js, Express 5, TypeScript |
| Database | PostgreSQL, Drizzle ORM |
| AI | Claude (Anthropic SDK) |
| Markets Data | Polymarket Gamma API |

## Project Structure

```
client/
  src/
    components/    # Reusable UI components
    pages/         # Route pages (terminal, markets, scout, etc.)
    hooks/         # Custom React hooks
    lib/           # Utilities
server/
  index.ts         # Server entry point
  routes.ts        # API route definitions
  scout.ts         # Scout AI logic
  fpl.ts           # FPL API integration
  polymarket.ts    # Polymarket API integration
  simulations.ts   # GW simulation engine
  edge-engine.ts   # Edge signal computation
  storage.ts       # Database storage layer
  seed.ts          # Database seeding
shared/
  schema.ts        # Drizzle ORM schema (shared types)
```

## Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL database

### Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/YOUR_USERNAME/bespoke-markets.git
   cd bespoke-markets
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables:
   ```bash
   DATABASE_URL=postgresql://user:password@localhost:5432/bespoke_markets
   ```

4. Push the database schema:
   ```bash
   npx drizzle-kit push
   ```

5. Start the development server:
   ```bash
   npm run dev
   ```

   The app will be available at `http://localhost:5000`.

### Optional Configuration

| Variable | Description |
|----------|------------|
| `ANTHROPIC_API_KEY` | Required for Scout AI chat functionality |
| `OPTA_API_KEY` | Optional premium data from Stats Perform for enhanced Scout analysis |

## API Data Sources

- **FPL API** - Official Fantasy Premier League API for player stats, fixtures, standings, and team data (no key required)
- **Polymarket Gamma API** - Public prediction market data for sports events (no key required)
- **Anthropic Claude** - Powers the Scout AI assistant (API key required)
- **Opta / Stats Perform** - Optional premium match stats, xG data, and detailed player analytics

## Pages

| Route | Page | Description |
|-------|------|-------------|
| `/` | Terminal | Main dashboard with customizable widget grid |
| `/markets` | Markets | Prediction market trading interface |
| `/research` | Research | FPL research feed |
| `/simulations` | Simulations | GW simulator, transfer planner, leakage detector, squad test |
| `/history` | History | Historical player data |
| `/scout` | Scout | AI chat assistant |
| `/vaults` | Vaults | Private betting pools |
| `/portfolio` | Portfolio | Portfolio overview |

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/your-feature`)
3. Commit your changes (`git commit -m 'Add your feature'`)
4. Push to the branch (`git push origin feature/your-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
