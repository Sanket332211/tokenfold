# Tokenfold

Tokenfold helps engineers and founders break a monthly LLM bill into workloads and compare changes before committing to a migration. It estimates model, caching, batch and routing savings for six providers and separates the fictional Meterline commitment from technical savings.

[Live calculator](https://sanket332211.github.io/tokenfold/) · [Sample report](https://sanket332211.github.io/tokenfold/#sample) · [Demo video](https://raw.githubusercontent.com/Sanket332211/tokenfold/main/media/demo.mp4) · [Automated checks](https://github.com/Sanket332211/tokenfold/actions)

**Deployment scope.** GitHub Pages runs the manual calculator and shareable workload fragments. The Node edition adds AI extraction, durable storage, email, unique snapshot links and dynamic preview cards. The demo shows the local server including its no-key fallback. A local Gemini request returned two validated workloads. Production AI and mail require host credentials. Customer research and multi-day history are incomplete.

![Workload editor with real-time spend](media/calculator.png)
![Server report with optional email](media/report.png)
![Lever assumptions and model comparison](media/comparison.png)

[Mobile screenshot](media/mobile.png)

## Quick start

Use Node 22.14+ and npm. From a fresh clone run

```sh
npm ci
npm run dev
```

Open http://localhost:3000. The dev command builds once and starts the server. Repeat after frontend changes. Run `npm run lint`, `npm run check`, `npm test` and `npm run build` before pushing. Regenerate the three reference documents with `npx tsx reference.ts` after changing the catalog or schema.

## Configuration

Copy `.env.example` to `.env` and set the values locally. Use `npm run build` then `node --env-file=.env --import tsx local.ts` to load that file. Both npm start and npm run dev automatically load .env when present. Exported settings take precedence. Open the port printed by the server.

| Variable | Purpose |
|---|---|
| PORT | HTTP listener, default 3000 |
| PUBLIC_URL | Canonical HTTPS origin for report links, defaults to Render external URL or localhost |
| DB_PATH | Writable persistent SQLite path, defaults to tokenfold.sqlite |
| TRUST_PROXY | Set to 1 only with exactly one trusted reverse proxy that sets the client address |
| GEMINI_API_KEY | Preferred server key for Gemini 3.1 Flash-Lite intake |
| OPENAI_API_KEY | Alternative if Gemini is unset |
| RESEND_API_KEY, MAIL_FROM | Resend key and sender on a verified domain |

## Deploy

### Vercel

Use the Vite preset and import this repository. The serverless entry point is api/index.ts. Connect a **private** Vercel Blob store to production with BLOB_READ_WRITE_TOKEN and add GEMINI_API_KEY as a sensitive production environment variable. Add RESEND_API_KEY and MAIL_FROM for transactional mail. PUBLIC_URL can override the production domain. Redeploy after configuring secrets. Avoid exposing the server credentials with a VITE_ prefix. A missing private store disables server-side operations. The calculator still supports fragment links.

### Persistent Node hosting

For full functionality connect this repo as a Render Blueprint using [render.yaml](render.yaml). Review the paid instance and disk before provisioning. Supply the three secret settings, confirm the proxy topology and use the service URL. Alternatively use a single Node host with a persistent volume, install dev dependencies for tsx, build and run `npm start`. Check /api/reports with a real calculation, visit the link in another browser, and test delivery to an inbox you own. Without mail credentials the lead is saved with sent=0. There is no background retry or alert scheduler.

For Pages choose GitHub Actions as the publishing source. Pushes to main publish dist after verification. Never put credentials in frontend source or Vite variables.

## Decisions

1. Use a separate line for every task because two jobs on the same model can tolerate different delays.
2. Keep the quality floor task-specific so classification can move without weakening a coding agent.
3. Compare complete plans to avoid stacking a replacement and a route on the same traffic.
4. Use an optional AI parser with explicit review because plausible guessed token counts can dominate the estimate.
5. Store immutable report snapshots separately from contacts so sharing a saved link cannot disclose a lead’s company.

Read [architecture](ARCHITECTURE.md), [tests](TESTS.md), [prices](PRICING_SOURCES.md) and [tiers](MODEL_TIERS.md) before interpreting the estimate.

