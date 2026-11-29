# bigchill

A family or school selects its city and daily commitments to compare feasible routines during urban smog. The Delhi sample models a fixed school pickup and a flexible grocery trip. Live forecasts cover Delhi, Kolkata and Bengaluru.

## Run locally

Use Node 22 and npm. Run `npm ci`, then `npm run dev` and open http://localhost:3000. The home page and planner are delivered by separate contributors. A working integrated checkout needs both app/page.tsx and src/domain/build-plan.ts. Configure local credentials in .env.local using the names from .env.example. Sample generation requires none.

## Demo

Select the Delhi sample. Compare the 10:00 grocery errand with 13:00, keeping the 14:00 pickup fixed. The illustrative forecast falls from 90 to 60 µg/m³. Combining 8 km into 5 km of driving avoids 3 vehicle-km if the trip is made as entered. Lock groceries at 10:00 and regenerate. Its scheduling benefit should disappear. Try the school preset and print the advisory. These are acceptance scenarios pending integrated verification.

## Runtime and evidence

| Criterion | Implementation and check |
|---|---|
| Problem alignment | [Delhi fixture](src/fixtures/delhi-sample.ts) and [golden journey](tests/browser/integration.spec.ts) capture fixed commitments and quantitative comparisons. |
| Code quality | [Shared types](src/domain/types.ts), separate forecast and generation adapters, strict typecheck and lint in [CI](.github/workflows/ci.yml). |
| Security | [Input boundary](src/server/input.ts), [quota and model validation](src/server/generation.ts), [policy](SECURITY.md). |
| Efficiency | [Per-city coalescing and cache](src/server/forecast.ts), exercised by concurrent reads in the server tests. |
| Testing | Run `npm test` for mocked transports, then `npm run build`, `npx playwright install chromium` and `npm run test:e2e` for production browser/HTTP checks. |
| Accessibility | Browser landmark check and [manual assessment](ACCESSIBILITY.md). |

The browser requests /api/forecast by city. On explicit generation it sends constraints to /api/plan. The server validates them, resolves a forecast, runs the planner and optionally lets Gemini order eligible actions. Citations, reasons, timings and impacts come from the planner. Sample always uses rules. Household requests are private and uncached. See [forecast provenance](docs/adr/001-forecast.md) and [model authority](docs/adr/002-generation.md).

## Vercel

Import the public repository using the Next.js preset, Node 22, npm ci and npm run build. Set GEMINI_API_KEY and GEMINI_MODEL to a Gemini API key and a generateContent-capable model available for that key. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN to the HTTPS REST endpoint and write token of a shared Upstash Redis instance. AI_DAILY_LIMIT defaults to 40 reserved calls per UTC day. Use separate quota stores and credentials for preview and production. Redeploy after changes. Verify a signed-out live generation reports ai and check rules fallback in a separate preview. The source tree contains no deployment URL or verified live AI run.

Keep source and packed Git history below 10 MB, and host the recording separately. The owner controls public release, Vercel deployment and contest submissions.

To measure a local production run, start a fresh process with `npm run start -- --port 3100` and run `node --experimental-strip-types scripts/measure.mjs`. The script reports the first sample-plan request, ten subsequent requests and the JavaScript transfer bytes on one fresh browser load. Local first-request latency and deployed serverless cold starts are different measurements. Record the deployment measurements separately.

An adapter-level check on Windows and Node 22.18.0 retrieved 72 Delhi forecast hours. One uncached Open-Meteo request took 3,245 ms. Ten subsequent in-process cache reads each took 0.05 ms or less. Production page transfer and deployed endpoint latency remain pending. Run `python scripts/check-size.py` to measure the source archive and packed Git objects before submission.

A local production smoke test on 29 November 2026 returned HTTP 200, a fresh Delhi forecast, `generation: "ai"` and four actions through the configured Redis and Gemini services. On Windows with Node 22.18.0, a separate production sample run measured 275 ms on the first request and 15–36 ms across ten warm requests. One fresh Chromium load transferred 144,929 bytes of initial JavaScript.

[Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security](SECURITY.md) · [Accessibility](ACCESSIBILITY.md) · [MIT license](LICENSE)
