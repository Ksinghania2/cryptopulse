# CryptoPulse

CryptoPulse is a market dashboard built with Angular 17 and Spring Boot 3.5. It combines public crypto prices, selected macro-market data, RSS headlines, a third-party sentiment index, public prediction-market odds, and optional on-chain whale alerts.

## Why is it moving?

CryptoPulse now explains large price moves. Deterministic code detects moves and gathers evidence; an LLM (when configured) only writes the explanation, and every claim must cite evidence.

- **Ingest** (`@Scheduled` + startup backfill): Binance klines, Cointelegraph/CoinDesk/Decrypt/The Block news (deduped by `url_hash`), Fear & Greed, and Polymarket odds are stored in a database (H2 locally, Postgres in production) via Spring Data JPA + Flyway.
- **Move detector**: flags a coin/window when the return is a z-score outlier (≥ 2.5) versus rolling volatility and clears a floor, with a 3-hour cooldown.
- **Retrieval**: builds an evidence pack (events labelled `E1..En` scored by time proximity, coin relevance, source weight) plus computed facts (move %, volume multiple, BTC's move).
- **Explainer + validator**: generates a cited explanation once per move and caches it; a validator drops any driver that cites unknown evidence and falls back to "no clear catalyst". Page views never generate.
- **Frontend**: `/coin/:symbol` (price, Simple/Pro explanation, evidence list, chart with move marker) and `/briefing` (today's briefing + subscribe controls).

The LLM and Telegram delivery are optional and env-gated; without keys the explainer uses a deterministic, evidence-citing fallback.

## Stack

- `src/`: Angular 17 standalone application, TypeScript, SCSS, Chart.js.
- `backend/`: Spring Boot REST API, Java 25, in-process Caffeine cache, Spring Boot Actuator `/health`.
- The application has no database requirement. It does not use pgvector or implement vector search.

## Data Sources And Refresh

| Data | Provider | Current behavior |
| --- | --- | --- |
| BTC, ETH, SOL prices | Binance public ticker API | Backend emits Server-Sent Events every 3 seconds. The frontend falls back to 3-second REST requests, then Binance directly, if the stream or API is unavailable. |
| Historical klines | Binance klines API via backend | `/api/prices/klines?symbol=&interval=&from=&to=` returns OHLCV candles for the Charts page. |
| Macro indices and gold | Yahoo Finance chart endpoint | Backend cache expires after 5 minutes. |
| Fear & Greed | Alternative.me | Provider composite score; cache expires after 5 minutes. |
| Headlines | Cointelegraph RSS | Frontend requests news every 60 seconds; backend cache expires after 5 minutes. |
| Prediction-market odds | Polymarket public Gamma API | Read-only public probabilities and 24-hour volume. |
| Whale activity | Whale Alert Alerts API | Requires a paid provider subscription and `WHALE_ALERT_API_KEY`; until configured the feed reports unavailable. |

## Local Setup

Prerequisites: Node.js supported by Angular 17 (18.13+ or 20.9+) and Java 25.

In PowerShell:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

The API listens on `http://localhost:8081`. In another terminal, from the repository root:

```powershell
npm install
npm start
```

The Angular app listens on `http://localhost:4200`.

## REST API

- `GET /api/prices` — current crypto prices.
- `GET /api/prices/stream` — Server-Sent Events price stream.
- `GET /api/prices/klines` — historical OHLCV candles (query: `symbol`, `interval`, `from`, `to`).
- `GET /api/prices/top` — top tickers by volume.
- `GET /api/coins` — top coins.
- `GET /api/coins/{sym}/explanation` — latest move + cited explanation (or `calm`).
- `GET /api/coins/{sym}/moves?limit=` — recent moves.
- `GET /api/coins/{sym}/timeline?from=&to=` — candles + evidence.
- `GET /api/briefing/today?coins=BTC,ETH` — today's briefing.
- `POST /api/briefing/subscribe`, `DELETE /api/briefing/subscribe` — wallet-auth briefing subscription.
- `GET /api/me/watchlist`, `PUT /api/me/watchlist` — wallet-auth watchlist (persisted).
- `GET /api/eval/summary` — latest evaluation numbers.
- `GET /api/stocks/market-summary` and `GET /api/stocks/sentiment` — macro data and sentiment.
- `GET /api/news` — RSS headlines.
- `GET /api/markets` — read-only Polymarket odds.
- `GET /api/whales` — provider status and Whale Alert events.
- `GET /actuator/health` — Spring Boot Actuator health check.
- `POST /api/auth/challenge`, `POST /api/auth/verify`, `GET /api/auth/session`, `POST /api/auth/logout` — EIP-191 wallet proof.

## Configuration

The Angular app reads the API base URL from `src/environments/environment.ts` (development) or `src/environments/environment.prod.ts` (production). For a production build, set `window.CRYPTOPULSE_API_URL` before the app bootstraps, or rely on the `/api` relative default.

Backend environment variables:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` / `DATABASE_USER` / `DATABASE_PASSWORD` | Postgres connection (defaults to a local H2 file). |
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | Enables LLM explanations; unset uses the deterministic fallback. |
| `LLM_DAILY_CAP` | Max LLM calls per day (default 200). |
| `TELEGRAM_BOT_TOKEN` | Enables Telegram briefing delivery. |
| `INGEST_ENABLED` | Toggle scheduled ingestion (default true). |

## Docker

A `backend/Dockerfile` is provided. Build with `docker build -t cryptopulse/backend backend/` and run with `docker run -p 8080:8080 -e CORS_ALLOWED_ORIGINS=<your-origin> cryptopulse/backend`.

## Build And Tests

```powershell
npm run build
npm test -- --watch=false --code-coverage
cd backend
..\backend\mvnw.cmd -f ..\backend\pom.xml verify
```

## Known Gaps

- Whale Alert data requires a paid subscription/API key.
- Price alerts are stored locally and checked while the Charts page is open.
- MetaMask/EVM sign-in uses a one-time server challenge; sessions are memory-only.
- Angular 17 is out of support; plan an upgrade.