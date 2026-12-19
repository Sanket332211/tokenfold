# Verification

Run `npm ci` and `npm test` on Node 22. The Node test runner uses tsx. No real API credentials or paid network calls are needed.

## engine.test.ts

1. List price uses both token directions per million.
2. A short repeated prefix earns no cache credit.
3. A cold write premium offsets subsequent reads.
4. Batch applies to the post-cache amount.
5. DeepSeek gets no unverified batch credit.
6. Every catalog, task and quality combination reconciles all four levers to total savings. Full switches exclude routing. Three alternatives must exist.
7. Frontier quality disables splitting.
8. Commitments apply after technical savings and stay outside the headline.
9. A valid inferred field survives parsing.
10. Unknown models, unknown inference keys, malformed counts and invalid percentages fail.
11. Private fields fail the public schema.
12. Extraction preserves two distinct workloads.

## api.test.ts

The server contracts suite uses an ephemeral port, in-memory SQLite and intercepted provider calls.

1. A saved contact stays out of the public report. The simulated mail contains the correct report URL. The card must exceed a blank PNG size with system fonts disabled.
2. Invalid JSON shape yields 502 and a valid inferred workload succeeds.
3. Oversized text and hourly IP exhaustion stop before inference.
4. Rotating IPs cannot exceed 90 daily reservations. The prompt size is bounded.

Run individual suites with `npx tsx --test api.test.ts` or `npx tsx --test engine.test.ts`. Run lint and type checks with `npm run lint` and `npm run check`. CI builds the frontend after these checks. Real provider acceptance and inbox placement require separately configured integration checks.

## Live checks

Run `node smoke.mjs` with Chrome installed to edit a synthetic workload at 390 px, reload, add Google, calculate and open the share URL in a clean context. It checks totals, width and the sample page. The post-deploy mobile job runs Lighthouse on the public URL and uploads its JSON. Read all three scores in the job summary. The audit reports variability rather than gating the release on a single measurement.
The Gemini mock checks the request header, JSON mode, valid and invalid response handling, and shared quota with OpenAI.
## storage.test.ts

Run npx tsx --test storage.test.ts. Two fake private-store tests simulate concurrent requests for the last available slot and verify that lead contacts are isolated from reports and absent from storage keys.
