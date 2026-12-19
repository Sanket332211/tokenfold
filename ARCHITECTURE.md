# Architecture

```mermaid
flowchart LR
  U[Browser draft] --> M[Manual editor]
  U --> A[Express intake]
  A --> Q[Shared quota]
  Q --> L[Gemini or OpenAI JSON]
  L --> Z[Zod and inference flags]
  Z --> M
  M --> E[TypeScript engine]
  E --> P[Static URL fragment]
  M --> S[Server validation and recompute]
  S --> D[(Private snapshots)]
  D --> R[HTML report and PNG card]
  R --> C[Separate lead table]
  C --> T[Resend]
```

## Trust boundaries

Vite bundles vanilla TypeScript, local DM Sans and selected SVG icons. One editor, one report and a modal do not require a client router. The browser shares the pure catalog and cost functions with Node. Zod loads separately when needed. Express and SQLite keep the deployment small and let a single transaction reserve budget across simultaneous requests. Local SQLite requires a durable filesystem. On Vercel, private Blob storage replaces the local file.

Free text is user data. Only the optional intake endpoint sees it. The model returns JSON, then both boundaries validate the schema. The editor marks guesses, supports changes and hides the estimate until confirmation. Failures leave the manual draft available. Inference flags are self-reported. A valid guess can still be wrong.

A server calculation validates at most eight lines and recomputes the report. Each random UUID points to a snapshot including original rates. A public GET never joins against leads. The server injects preview metadata and renders PNG on demand. Static mode recalculates from validated fragment fields with current rates instead. Fragments can change and anyone receiving them can read the workload. The local draft includes description text. Reset clears it. Public reports are unlisted, not confidential. Before a commercial launch add deletion, retention limits, backups and consent management.

## Cost and availability

Fixed UTC buckets allow six intake calls, four lead submissions and 80 other API operations per IP per hour. JSON bodies stop at 12 KB. Intake stops at 1,200 characters. Email fields are bounded, and each address can receive at most three sends daily. Only trust forwarded IPs behind a verified single proxy. Return 429 on exhaustion. Provider timeouts are 12 seconds for intake and eight for mail. Failed sends remain recorded. No automatic retries.

A conditional Blob update on Vercel or a SQLite atomic increment locally reserves one of 90 global UTC daily slots before each model request, including failures. At [Luna short rates](PRICING_SOURCES.md), even a conservative 20,000 input-token allowance and 1,800 output tokens cost $0.0029 per call, $0.261 per day. The test guards prompt bytes plus maximum user bytes below 20,000. No tools, history or arbitrary model IDs. Use a dedicated key, keep the database persistent and recheck rates before deployment. The threshold assumes a single shared store and a dedicated key. Do not simultaneously expose multiple deployments with the same key and separate counters.

## Serverless storage

Reports and contact records live in separate private prefixes. Quota requests bypass CDN caching, read the latest counter and condition updates on its ETag. New counters disallow overwrites. Conflicting requests retry up to four attempts. An unavailable store blocks inference. For high write volumes move counters to a transactional database. Monitor Blob operation quotas, add cleanup for old counter records and review [conditional writes](https://vercel.com/docs/vercel-blob).

## At 10,000 reports per day

Average writes are modest at 0.116 reports per second. Bursts and image rendering matter first. Cache PNGs by immutable UUID at the CDN, move mail to a durable idempotent queue and index lead timestamps. Measure p95 generation and lock waits. Before adding a second region migrate snapshots and quotas together to shared Postgres with atomic reservations. Keep manual calculation independent of AI availability. Raise quota only after recomputing the worst-case daily bill.

Gemini takes precedence when both keys exist. No cross-provider retry occurs. At [Gemini 3.1 Flash-Lite rates](https://aistudio.google.com/docs/pricing#gemini-3.1-flash-lite) checked 2026-12-19 ($0.25 per million text input and $1.50 output), the same conservative token envelope costs $0.0077 per call and $0.693 per 90 calls. Both paths share the same daily counter.
