# CryptoPulse

**Live Demo**: https://crypto-pulse.vercel.app (frontend) | https://crypto-dashboard-0x01.onrender.com/api (backend)

CryptoPulse is a market dashboard built with Angular 17 and Spring Boot 3.5. It combines public crypto prices, selected macro-market data, RSS headlines, a third-party sentiment index, public prediction-market odds, and optional on-chain whale alerts.

This project includes a Vercel static frontend and a Render Java API deployment for demonstration purposes.

## Stack

- `src/`: Angular 17 standalone application, TypeScript, SCSS.
- `backend/`: Spring Boot REST API, Java 25, in-process Caffeine cache.
- The application has no database requirement. It does not use pgvector or implement vector search.

## Data Sources And Refresh

| Data | Provider | Current behavior |
| --- | --- | --- |
| BTC, ETH, SOL prices | Binance public ticker API | Backend emits Server-Sent Events every 3 seconds. The frontend falls back to 3-second REST requests, then Binance directly, if the stream or API is unavailable. |
| Macro indices and gold | Yahoo Finance chart endpoint | Backend cache expires after 5 minutes. Yahoo's unofficial endpoint may change or become unavailable. |
| Fear & Greed | Alternative.me | Provider composite score; cache expires after 5 minutes. On failure the API reports unavailable, not a made-up neutral score. |
| Headlines | Cointelegraph RSS | Frontend requests news every 60 seconds; backend cache expires after 5 minutes. |
| Prediction-market odds | Polymarket public Gamma API | Read-only public probabilities and 24-hour volume. No CryptoPulse votes are mixed into these values. |
| Whale activity | Whale Alert Alerts API | Server-side WebSocket. Requires a paid provider subscription and `WHALE_ALERT_API_KEY`; until configured the feed reports unavailable and returns no transactions. |

The home-page BTC chart plots observations collected during the current browser session; it is not historical candle data and resets when the page is reloaded. The frontend consumes `/api/prices/stream` using Server-Sent Events, with REST and direct Binance fallbacks. There is no price WebSocket client. Whale Alert uses a separate backend WebSocket connection when configured.

The Fear & Greed score is provided by Alternative.me, not calculated by CryptoPulse. Its methodology describes a 0–100 composite of volatility, momentum/volume, social activity, Bitcoin dominance, and search trends. The asset guide at `/investments` is educational content only and does not provide live prices, valuations, performance data, or buy/sell signals.

## Local Setup

Prerequisites: Node.js supported by Angular 17 (18.13+ or 20.9+) and Java 25. Docker and a global Maven installation are not required; use the included Maven wrapper.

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

The Angular app listens on `http://localhost:4200`. The app uses in-process caching and keeps no user or poll data in a database.

## REST API

- `GET /api/prices` — current crypto prices.
- `GET /api/prices/stream` — Server-Sent Events price stream.
- `GET /api/stocks/market-summary` and `GET /api/stocks/sentiment` — macro data and sentiment.
- `GET /api/news` — RSS headlines.
- `GET /api/markets` — read-only Polymarket odds.
- `GET /api/whales` — provider status and Whale Alert events; requires the server-side provider key for live events.
- `POST /api/auth/challenge`, `POST /api/auth/verify`, `GET /api/auth/session`, and `POST /api/auth/logout` — one-time EIP-191 wallet proof and 12-hour in-memory sessions.

The Angular app uses `src/environments/environment.ts` for local API requests. For a production frontend, set `window.CRYPTOPULSE_API_URL` in the script near the top of `src/index.html` to the deployed API base URL, ending in `/api`, before building.

## Deploying Frontend And API Separately

For a Vercel static frontend and a Render API:

1. Deploy `backend/` as a Java web service. Build with `./mvnw clean package`; start with `java -jar target/stock-dashboard-0.0.1-SNAPSHOT.jar`.
2. Set `PORT` and `CORS_ALLOWED_ORIGINS` in the API service. Set `WHALE_ALERT_API_KEY` only if you have an active Whale Alert subscription; keep it in Render's secret environment, never in Angular or Git.
3. Set `CORS_ALLOWED_ORIGINS` to the exact Vercel origin (comma-separated if multiple origins are needed). The API allows configured origins only.
4. Set `window.CRYPTOPULSE_API_URL` in `src/index.html` to `https://<your-api-host>/api`, commit that deployment configuration, and deploy the repository root to Vercel. `vercel.json` sets the build command, the `dist/crypto-pulse/browser` output directory, and the SPA route fallback.

## Docker

A Dockerfile is available for the backend. Build with `docker build -t cryptopulse/backend .` and run with `docker run -p 8080:8080 -e CORS_ALLOWED_ORIGINS=<your-origin> cryptopulse/backend`. Confirm the runtime supports Java 25.

## Actuator Health

Spring Boot Actuator `/health` endpoint is enabled for host health checks.

## Known Gaps

- Whale Alert data requires a paid subscription/API key. Without it, the feature intentionally shows unavailable rather than synthetic records.
- Price alerts are stored locally and checked while the Charts page is open; browser notifications are optional. The API has a bounded in-process per-client rate limit (default 120 requests per minute, configurable with `API_RATE_LIMIT_PER_MINUTE`). Multi-instance deployments should also apply an edge/API-gateway limit. A centralized upstream retry/circuit-breaker policy is not implemented.
- CI runs frontend/backend tests and produces coverage artifacts. The frontend is an installable PWA with an offline app shell; it does not cache market API responses.
- MetaMask/EVM sign-in uses a one-time server challenge and verifies the EIP-191 signature before issuing a 12-hour bearer session. Challenges and sessions are memory-only and are lost on backend restart; there are no persistent user profiles or account data, no WalletConnect, and no non-EVM wallets. Signing sends no transaction and never exposes a private key.

## Build And Tests

```powershell
npm run build
npm test -- --watch=false --code-coverage
cd backend
..\backend\mvnw.cmd -f ..\backend\pom.xml verify
```

Tests use Karma/Jasmine for Angular and JUnit/Spring Boot Test for the backend. Angular coverage is emitted under `coverage/`; JaCoCo HTML coverage is emitted under `backend/target/site/jacoco/` by Maven `verify`.
