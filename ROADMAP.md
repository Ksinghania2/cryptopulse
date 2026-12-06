# CryptoPulse — Roadmap

## Shipped
- Live crypto prices (BTC, ETH, SOL) via Binance ticker + SSE stream with REST fallback.
- Historical klines chart (Chart.js) on the Charts page with symbol/interval controls.
- Fear & Greed sentiment from Alternative.me, displayed as a gauge.
- Cointelegraph news feed with search.
- Read-only Polymarket prediction-market odds.
- Optional Whale Alert on-chain feed (requires paid key).
- Macro indices from Yahoo Finance.
- EIP-191 wallet connect (MetaMask) with server-side challenge.
- PWA with PNG icons, manifest, and offline app shell.
- Per-route page titles and a real 404 page.
- Top-50 market table with watchlist (persisted per wallet).
- "Why is it moving?": DB (H2/Postgres) + Flyway, scheduled ingestion + backfill, deterministic move detector, evidence retrieval, cited explainer with validator and "no clear catalyst" fallback, `/coin/:symbol` and `/briefing` pages.

## Next
- LLM explanations via Anthropic (env-gated) and Telegram briefing delivery.
- Replace session-only BTC sparkline with real klines history on Home.
- Add skeleton loaders and retry buttons across all data panels.
- Add a "waking up the server…" state for Render cold starts.
- Consolidate thin pages (Analytics, Market factors) into Markets/Charts.
- Evaluation harness (groundedness, timing hit rate) and an About page.
- Upgrade Angular 17 to a supported LTS.

## Not planned
- No pgvector, no vector search, no database.
- No synthetic whale data, no persistent voting, no LSTM price prediction.
- No YouTube-like video platform.