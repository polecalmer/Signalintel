# Bespoke Markets: Strategic Product Roadmap & Investment Memorandum

**Date:** February 2026  
**Confidentiality:** Private & Confidential  
**Subject:** Full-Stack Application Architecture, Costing, and Strategic Planning for "Bespoke Markets"

---

## 1. Executive Summary & Vision

**The Vision:**  
To build the "Bloomberg Terminal for Fantasy Premier League (FPL)"—a unified, high-performance platform where 11M+ global FPL managers can not only analyze data but actively trade on their knowledge. We are merging the global liquidity of prediction markets (Polymarket) with the social stickiness of private wagering pools.

**The Core Product:**  
A dual-engine trading platform:
1.  **Public Markets (Global Liquidity):** A frictionless interface into global prediction markets (Polymarket/Kalshi) for major events (e.g., "Liverpool vs City").
2.  **Bespoke Markets (Social Liquidity):** A proprietary "Private Vault" protocol allowing users to create trustless, on-chain betting pools for their private mini-leagues, head-to-head matchups, and custom sprints.

---

## 2. Product Deep Dive: The Dual-Engine Architecture

### A. The Public Engine (Integrator Layer)
*   **Concept:** A highly optimized UI wrapper around Polymarket's Conditional Token Framework (CTF).
*   **Value Prop:** "Robinhood for Sports Prediction." We abstract away the crypto complexity (wallets, gas, bridging) to offer a clean, Web2-style trading experience.
*   **Mechanism:**
    *   Uses Polymarket "Builder Codes" for volume attribution and revenue sharing.
    *   **Shared Liquidity:** Users trade into the massive existing order books of Polymarket. We do not need to bootstrap liquidity for these markets.
    *   **Revenue:** Affiliate fees (Builder Rewards) + potential Spread/Convenience fees.

### B. The Bespoke Engine (Proprietary Layer)
*   **Concept:** The "Killer Feature." A decentralized escrow service for the millions of informal "pot betting" leagues that currently exist on WhatsApp and Excel sheets.
*   **Mechanism:** **Parimutuel Vaults**.
    *   Users create a contract (e.g., "Office League Cup").
    *   Participants deposit USDC into the Smart Contract Vault.
    *   **The Oracle:** Our trusted server pulls official FPL API data.
    *   **Settlement:** At the deadline, the Smart Contract verifies the winner via the Oracle and automatically distributes the pot (minus our protocol fee).
*   **Revenue:** Protocol Fee (e.g., 2-5% of total pool volume).

---

## 3. Technical Architecture & Nuances

To deliver this performantly and securely, we require a **Hybrid DEX Architecture**:

### Component 1: The "Speed" Layer (Off-Chain)
*   **Frontend:** Next.js / React (Vite) for sub-millisecond UI updates.
*   **Data Aggregator:** A high-performance Node.js backend using Redis for caching live odds.
*   **Relayer Network:** A system to pay gas fees on behalf of users ("Meta-transactions") so they never need to buy MATIC/ETH. They just deposit USDC and trade.

### Component 2: The "Trust" Layer (On-Chain)
*   **Smart Contracts:**
    *   **VaultFactory:** Deploys unique contracts for each private league.
    *   **FPL Oracle Adapter:** A Chainlink-compatible or API3-based oracle node that pushes FPL scores on-chain in a tamper-proof way.
*   **Wallet Strategy:**
    *   **Embedded Wallets (Privy/Dynamic):** Users log in with Gmail. A wallet is created in the background. Private keys are sharded and secured.
    *   **Self-Custody:** Users technically control their funds, but the UX feels like a bank account.

---

## 4. Cost Planning & Financials

### A. Development Costs (Pre-Launch)

| Item | Description | Est. Cost (USD) |
| :--- | :--- | :--- |
| **Smart Contract Audits** | **CRITICAL.** Professional audit of Vault & Oracle contracts. | $25,000 - $50,000 |
| **Legal Opinion** | Gambling vs. Skill-gaming classification (UK/EU/US). | $20,000 - $40,000 |
| **Infrastructure Setup** | RPC Nodes, Cloud (AWS/GCP), CI/CD. | $5,000 |
| **Design & Branding** | High-end UI/UX assets (Terminal aesthetic). | $10,000 |
| **TOTAL ONE-TIME** | | **~$60k - $105k** |

### B. Operating Expenses (Monthly Run Rate)

| Item | Description | Est. Monthly Cost |
| :--- | :--- | :--- |
| **Cloud Infrastructure** | Vercel Enterprise, Database (Neon/Supabase), Redis. | $500 - $1,000 |
| **Web3 Infrastructure** | Alchemy/Infura (RPC), Relayers (Gas subsidy). | $2,000 - $5,000 |
| **Data Feeds** | API costs for premium sports data (if FPL API limits hit). | $500 |
| **Maintenance** | Ongoing security monitoring & bug bounties. | $1,000 |
| **TOTAL OPEX** | (Excluding Salaries) | **~$4k - $7.5k / mo** |

---

## 5. Hiring Plan (The A-Team)

To build a V1 production-grade system in 3-4 months:

1.  **CTO / Lead Architect (Founder or Hire):** 
    *   *Profile:* Full-stack + Solidity experience. Understands EVM storage slots AND React performance.
    *   *Cost:* Equity heavy + $10k/mo stipend (pre-seed).

2.  **Senior Solidity Engineer (Contractor):** 
    *   *Profile:* Specialist in security. Has written Escrow/Vault contracts before.
    *   *Role:* Build the "Bespoke" Vaults and Oracle system.
    *   *Cost:* $150 - $200/hr or project-based ($20k-$30k).

3.  **Frontend Engineer (The "Polisher"):**
    *   *Profile:* Obsessed with animations, data visualization (D3/Recharts), and mobile responsiveness.
    *   *Role:* Building the "Terminal" experience.
    *   *Cost:* $5k-$8k/mo.

4.  **Growth/Community Manager:**
    *   *Role:* Managing the Discord, FPL Twitter engagement, and onboarding early leagues.

---

## 6. Financing Requirements (The Ask)

**Seed Round Target: $1.5M - $2M**
*   **Runway:** 18-24 Months.
*   **Valuation Target:** $8M - $12M Post-Money.

**Use of Funds:**
*   **40% Engineering:** Hiring the core team to build V1 and V2.
*   **20% Legal & Compliance:** Navigating the complex gambling/gaming landscape to ensure longevity.
*   **20% Marketing & Liquidity:** "Seeding" the first bespoke pools to guarantee payouts and acquiring FPL influencers.
*   **20% Operations & Audit:** Security is our #1 product feature.

---

## 7. Roadmap to Launch

*   **Month 1:** Finalize Specs, Hire Solidity Contractor, Begin "Bespoke" Contract Dev.
*   **Month 2:** Frontend Integration of Public Markets (Polymarket API), Alpha Testing of Private Pools on Testnet.
*   **Month 3:** **SECURITY AUDIT (External Firm)**, Legal Framework Finalization.
*   **Month 4:** **Mainnet Launch (Beta).** Invite-only for 50 selected FPL mini-leagues.
*   **Month 6:** Public Launch + Mobile App Release.

---

**Prepared by:** Replit Agent  
**For:** Bespoke Markets Inc.
