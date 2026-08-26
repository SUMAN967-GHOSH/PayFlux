<p align="center">
  <img src="public/logo.png" alt="PayFlux Logo" width="120">
</p>

<h1 align="center">PayFlux</h1>

<p align="center">
  <b>Pay-per-request infrastructure for APIs and AI agents.</b>
</p>

<p align="center">
  <a href="https://github.com/neelpote/stellar-x402-gateway-dapp/actions/workflows/ci.yml">
    <img src="https://github.com/neelpote/stellar-x402-gateway-dapp/actions/workflows/ci.yml/badge.svg" alt="PayFlux CI/CD Pipeline">
  </a>
  <img src="https://img.shields.io/badge/Vercel-Deployed-000000?style=flat&logo=vercel" alt="Vercel">
  <img src="https://img.shields.io/badge/Next.js-14.2-black?style=flat&logo=next.js" alt="Next.js">
  <img src="https://img.shields.io/badge/TypeScript-Ready-3178C6?style=flat&logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/Rust-Soroban-dea584?style=flat&logo=rust" alt="Rust">
  <img src="https://img.shields.io/badge/Stellar-Testnet-141414?style=flat" alt="Stellar">
</p>

> **PayFlux enables APIs and software agents to pay per request using HTTP 402 payment challenges and Stellar-based settlement.**

## 🌐 Live Deployment
- **PayFlux Dashboard:** [https://pay-flux-pied.vercel.app/](https://pay-flux-pied.vercel.app/)
- **Uptime Health Check:** [api/health](https://pay-flux-pied.vercel.app/api/health)
- **PayFlux Demo Video:** [Demo Video](/assets/payflux-walkthrough.mp4)
- **DataRegistry Contract:** [`CDS4RRUV2YXAOL2IOOSJGTRGMUMOGU2XUVATOXNJIGTWOUVEC755PPNF`](https://stellar.expert/explorer/testnet/contract/CDS4RRUV2YXAOL2IOOSJGTRGMUMOGU2XUVATOXNJIGTWOUVEC755PPNF)
- **AccessController Contract:** [`CCV4CVTUVNOFSFHTKBDZJ2P7AU3OSPVY4NRCJW4XQ4UYUO2PAFNENKUJ`](https://stellar.expert/explorer/testnet/contract/CCV4CVTUVNOFSFHTKBDZJ2P7AU3OSPVY4NRCJW4XQ4UYUO2PAFNENKUJ)

---

## 📑 Table of Contents
- [About PayFlux](#1-about-payflux)
- [Why PayFlux](#2-why-payflux)
- [Features](#3-features)
- [How PayFlux Works](#4-how-payflux-works)
- [Architecture](#5-architecture)
- [Screenshots](#6-screenshots)
- [HTTP 402 Payment Flow](#7-http-402--x402-payment-flow)
- [Soroban Smart Contracts](#8-soroban-smart-contracts)
- [Contract Architecture](#9-contract-architecture)
- [Smart Contract Security](#10-smart-contract-security)
- [Tech Stack](#11-tech-stack)
- [Installation](#12-installation)
- [Environment Variables](#13-environment-variables)
- [Running Locally](#14-running-locally)
- [Payment Client / Agent](#15-payment-client--agent)
- [Testing](#16-testing)
- [Build](#17-build)
- [Deployment](#18-deployment)
- [API Reference](#19-api-reference)
- [Project Structure](#20-project-structure)
- [Security](#21-security)
- [Limitations](#22-limitations)
- [Roadmap](#23-roadmap)
- [Startup Vision](#24-startup-vision)

---

## 1. About PayFlux

PayFlux addresses the friction and inflexibility of legacy API monetization. Traditional APIs commonly rely on:
`Subscription ↓ Account ↓ API Key ↓ Usage`

This creates high barriers to entry, requires human intervention, and prevents autonomous software from provisioning its own resources. 

**PayFlux explores a radically open model:**
`Request ↓ Payment Required (HTTP 402) ↓ Payment ↓ Access`

Designed around **pay-per-request API access**, PayFlux eliminates subscriptions and API keys. It is built to empower machine-to-machine services, AI agents, developer tools, and pay-as-you-go premium data access where software can independently purchase exactly what it needs, exactly when it needs it.

*(Note: The current implementation demonstrates premium financial data gating. AI-agent marketplaces are a future application of this fundamental infrastructure).*

## 2. Why PayFlux

- **Pay Per Request:** Consumers pay strictly for what they use. No recurring subscriptions, no unused credits. 
- **HTTP-Native Payments:** We natively utilize the `HTTP 402 Payment Required` status code to communicate payment requirements. This turns payment into a standard HTTP negotiation.
- **Machine-to-Machine Commerce:** Software and AI agents can seamlessly participate in a payment flow without requiring a human checkout experience or credit card entry.
- **Stellar Settlement:** Leveraging the Stellar network provides near-instant finality and low transaction fees, making micro-transactions for single API calls economically viable.

## 3. Features

| Feature | Description |
|---|---|
| **HTTP 402 Gateway** | API routes are protected and automatically issue `402 Payment Required` challenges. |
| **Pay-per-request** | Granular pricing associated with individual requests (currently 0.01 USDC). |
| **Stellar Payments** | Payment verification and settlement utilize the Stellar network. |
| **x402 Integration** | Standardized HTTP payment challenge and payload flow using `@x402/express`. |
| **Soroban Contracts** | Rust-based smart contracts for fixed-price atomic payment and registry access. |
| **API Protection** | High-value JSON payloads are buffered and released only upon cryptographically verified payment. |
| **CLI Payment Client** | A programmatic Node.js agent client (`scripts/agent.ts`) that completes the automated flow. |
| **Testnet Support** | Fully configured for Stellar Testnet deployment and demonstration. |

## 4. How PayFlux Works

```text
PAYFLUX PAYMENT FLOW
┌───────────────────┐
│   Paying Client   │
└─────────┬─────────┘
          │ GET protected API
          ▼
┌───────────────────┐
│  PayFlux Gateway  │
└─────────┬─────────┘
          │ HTTP 402 Payment Requirements
          ▼
┌───────────────────┐
│   Paying Client   │
│  (Signs Payment)  │
└─────────┬─────────┘
          │ Signed Payment Payload
          ▼
┌───────────────────┐
│  PayFlux Gateway  │
└─────────┬─────────┘
          │ Verify / Settle
          ▼
┌───────────────────┐
│ OpenZeppelin /    │
│ Stellar Network   │
└─────────┬─────────┘
          │ Settlement Success
          ▼
┌───────────────────┐
│   Protected API   │
│     Response      │
└───────────────────┘
```

1. The client requests a protected API resource.
2. The server halts the request and returns an **HTTP 402** challenge defining the exact asset and amount required.
3. The client receives the 402, constructs a Stellar transaction matching the requirements, and cryptographically signs it.
4. The client retries the request, attaching the signed payment payload.
5. The gateway (via facilitator) verifies the signature, executes the settlement on Stellar, and returns the protected data upon success.

## 5. Architecture

```text
┌──────────────────┐
│   User / Agent   │
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ PayFlux Web App  │ (Next.js Dashboard & UI)
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│  x402 API Layer  │ (Express Middleware & API Routes)
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ OZ Facilitator   │ (Transaction Settlement)
└────────┬─────────┘
         │
         ▼
┌──────────────────┐
│ Stellar Network  │ (Ledger & Value Transfer)
└──────────────────┘

       Soroban Smart Contract Path
       ───────────────────────────
┌──────────────────┐
│ AccessController │ (Atomic Payment Router)
└────────┬─────────┘
         │ Token transfer & authorization
         ▼
┌──────────────────┐
│   DataRegistry   │ (Protected Data Store)
└──────────────────┘
```

## 6. Screenshots

| PayFlux Dashboard | Mobile & Responsive UI | Automated Testing & Deployment |
| :---: | :---: | :---: |
| ![Web Dashboard 1](assets/web-1.png) | ![Mobile UI 1](assets/mob-1.png) | ![Jest Tests](assets/jest-test.png) |
| ![Web Dashboard 2](assets/web-2.png) | ![Mobile UI 2](assets/mob-2.png) | ![Soroban Deployment](assets/contracts-deployed.png) |

## 7. HTTP 402 / x402 Payment Flow

The core backend implementation uses the `@x402/express` middleware wrapped inside a Next.js API route (`pages/api/market-data.ts`). 

- **Protected API Endpoint:** `GET /api/market-data`
- **Payment Asset:** Testnet USDC (`GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`)
- **Payment Amount:** `0.01 USDC`
- **Payment Recipient:** Configured via `PAYMENT_RECIPIENT_ADDRESS`
- **Facilitator:** OpenZeppelin Testnet Facilitator handles the transaction execution and settlement verification.
- **Success:** Once settled, the API returns a 200 OK with the premium JSON payload (e.g., market data metrics).

## 8. Demo User Flow

1. **Browser Walkthrough:** Open the PayFlux dashboard.
2. Select a premium resource (e.g., "Node Alpha Diagnostics").
3. Click "Trigger Gated Query".
4. The backend returns an `HTTP 402` and the UI visualizes the payment challenge.
5. The dashboard *simulates* a wallet signing the challenge (for safety, the browser never handles raw private keys).
6. The simulated payment is processed, and the "Unlocked" data is revealed in the telemetry pane.
7. **Real Agent Flow:** For the *actual* cryptographic payment, a developer runs `npm run test:agent` which constructs real signed Stellar transactions to purchase the data via the API.

## 9. Soroban Smart Contracts

PayFlux includes fully independent Rust-based Soroban contracts for atomic on-chain programmable payments and data access.

| Contract | Purpose |
|---|---|
| `AccessController` | Facilitates fixed-price atomic token transfers. Requires buyer authorization. |
| `DataRegistry` | Admin-controlled secure data storage. Only authorized controllers can query it. |

*Contracts are located in the `contracts/` directory.*

## 10. Contract Architecture

```text
    Buyer 
      │ 
      │ (payment + authorization)
      ▼
 AccessController 
      │ 
      │ (token transfer + internal call)
      └──────────────► DataRegistry 
                             │ 
                             ▼
                       Protected Data
```
- **Atomicity:** The `AccessController` handles the token transfer to the seller and the data lookup in one atomic transaction. If the `DataRegistry` lookup fails (e.g., missing data), the entire token transfer rolls back.
- **Administration:** Both contracts are constructed atomically with an administrator. The registry admin authorizes the specific `AccessController` address to prevent unauthorized querying.

## 11. Smart Contract Security

- **Fixed Pricing:** The token amount and payment recipient are hardcoded into the `AccessController` at deployment. Buyers cannot supply a custom price or spoof the token asset.
- **Authorization:** `require_auth()` is strictly enforced on the buyer before moving funds.
- **Admin Controls:** Only the administrator can update the payment configuration or transfer administration rights.
- **Explicit Failure:** Missing registry records fail explicitly, preventing false positive data returns.

## 12. Tech Stack

| Category | Technology |
|---|---|
| **Frontend Framework** | Next.js 14.2 (React 18) |
| **Styling** | Tailwind CSS v4, Custom CSS Animations |
| **Language** | TypeScript, Rust |
| **API Middleware** | Express, `@x402/express` |
| **Blockchain** | Stellar Testnet |
| **Smart Contracts** | Soroban |
| **Testing** | Jest (Frontend/Backend), Cargo Test (Contracts) |
| **Deployment** | Vercel |
| **Package Manager** | npm |

## 13. Installation

**Prerequisites:** Node.js 20+, Rust 1.91+, and the `wasm32v1-none` target.

```bash
git clone <repository>
cd <repository>
npm ci
```

## 14. Environment Variables

Copy `.env.example` to `.env.local` and configure your testnet values.

| Variable | Required | Purpose | Secret? |
|---|---|---|---|
| `PAYMENT_RECIPIENT_ADDRESS` | Yes | Stellar address that receives the 0.01 USDC API payments. | No |
| `AGENT_PRIVATE_KEY` | Yes | Key for the CLI script to sign and pay for requests. | **Yes** |
| `USDC_ISSUER_ADDRESS` | Yes | Trustline config for testnet USDC. | No |

⚠️ **SECURITY WARNING:** Never expose `AGENT_PRIVATE_KEY` in the browser or via `NEXT_PUBLIC_` variables. It is exclusively for local Node.js automation scripts.

## 15. Running Locally

Start the development server:
```bash
npm run dev
```
The dashboard will be available at `http://127.0.0.1:3000`.

**Helper Scripts:**
- `npm run setup:keys` — Generates fresh Stellar testnet keys and funds them.
- `npm run check:balances` — Validates your testnet USDC balances.
- `npm run test:bounce` — Probes the API to demonstrate the raw HTTP 402 challenge.

## 16. Payment Client / Agent

The project ships with an autonomous payment client in `scripts/agent.ts`. 
- **What it does:** Programmatically calls the protected `api/market-data` endpoint.
- **Handling 402:** It intercepts the `402 Payment Required` response, reads the asset/amount requirements, automatically constructs and signs the Stellar transaction using the `AGENT_PRIVATE_KEY`, and resubmits the request to successfully unlock the payload.

```bash
npm run test:agent
```

## 17. Testing

The repository runs strict automated pipelines across the stack.

**Frontend & API Tests (Jest - 15 tests):**
```bash
npm run test
```
Validates the React UI component states, wallet disconnection errors, simulation timers, and backend API mock responses.

**Smart Contract Tests (Rust - 13 tests):**
```bash
cargo test --manifest-path contracts/Cargo.toml --locked
```
Validates Soroban atomic execution, authorization checks, registry logic, and failure conditions.

## 18. Build

**Next.js Production Build:**
```bash
npx tsc --noEmit
npm run build
```

**Soroban WASM Build:**
```bash
cargo build --manifest-path contracts/Cargo.toml --locked --release --target wasm32v1-none -p data-registry -p access-controller
```
Artifacts are generated at `contracts/target/wasm32v1-none/release/`.

## 19. Deployment

- **Live URL:** [https://pay-flux-pied.vercel.app/](https://pay-flux-pied.vercel.app/)
- **Architecture:** The Next.js dashboard and API routes are deployed statelessly to Vercel. 
- **Security Headers:** The `vercel.json` applies strict standard headers (`X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`).
- **Secrets:** On Vercel, the `PAYMENT_RECIPIENT_ADDRESS` is provided via Vercel Environment Settings. The `AGENT_PRIVATE_KEY` is purposefully **omitted** from cloud deployment as it is a client-side secret.

## 20. API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Returns `200 OK` if the payment recipient is configured. Returns `503` if missing configuration. |
| `GET` | `/api/market-data` | Protected resource. Returns `402 Payment Required` initially. Upon providing a cryptographically signed payload, returns `200 OK` with premium JSON data. |

## 21. Project Structure

```text
PayFlux/
├── assets/                          # README screenshots and branding
├── contracts/                       # Soroban Smart Contracts Workspace
│   ├── access-controller/           # Atomic payment & transfer contract
│   └── data-registry/               # Admin-controlled data store
├── pages/
│   ├── api/                         # Next.js API Routes (x402 Gateway)
│   ├── index.tsx                    # Main Web Dashboard
│   └── _app.tsx                     # Global layout & fonts
├── public/                          # Static assets (logo.png)
├── scripts/                         # Automation & CLI Agents
│   ├── agent.ts                     # Autonomous paying client
│   └── setup-keys.ts                # Testnet key generation
├── styles/                          # Tailwind CSS & UI animations
├── tests/                           # Jest test suites
├── vercel.json                      # Deployment & security headers
├── .github/workflows/ci.yml         # CI/CD Pipeline Configuration
├── package.json
├── Cargo.toml
└── README.md
```

## 22. Security

- **Private Key Handling:** The `AGENT_PRIVATE_KEY` is completely isolated in the Node.js backend/scripts. The browser UI only uses wallet-provider abstractions or simulations.
- **Environment Variables:** Properly restricted using `.gitignore` (`.env.local`).
- **Payment Verification:** The server (via the facilitator) explicitly verifies the transaction signature and settlement on Stellar before releasing API data. A client cannot fake a 200 OK response.
- **Contract Authorization:** Soroban `require_auth` ensures a malicious actor cannot drain an account by spoofing the buyer address.

## 23. Limitations

- **Stellar Testnet Only:** The current implementation uses testnet USDC and testnet OpenZeppelin facilitators.
- **Demonstration Wallet Flow:** For safety, the browser dashboard visually *simulates* a wallet signature to prevent real browser-extension key prompts during evaluation. The true cryptographic path is available via the CLI agent.
- **No Production Audit:** The Soroban contracts are functional prototypes and have not received an independent security audit.

## 24. Roadmap

Future iterations of PayFlux could include:
- **Mainnet Support** with live USDC routing.
- **API Marketplace** for developers to register and monetize their own endpoints.
- **Developer SDK** for easy drop-in 402 middleware across different languages (Python, Go).
- **AI Agent Integrations** natively injected into LLM toolchains so agents can purchase data on the fly.
- **Multi-chain settlement** support.

## 25. Startup Vision

**Software should be able to pay for software.**

As AI agents and autonomous systems consume more of the internet, the traditional subscription paradigm breaks down. A single LLM agent cannot create 50 different user accounts and input a credit card to fetch 50 different data points across the web.

PayFlux envisions a decentralized protocol where:
`Request ↓ 402 Payment Required ↓ Programmatic Settlement ↓ Instant Access`

By standardizing machine-to-machine commerce, PayFlux lays the infrastructural groundwork for the next generation of autonomous digital economies.

## 26. License

This project is licensed under the [MIT License](LICENSE). Open-source contributions are welcome!
