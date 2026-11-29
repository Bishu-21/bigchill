# Evaluation

Challenge 6, Urban Air Quality Assistant. A GenAI-powered assistant helps families and communities navigate severe winter smog and urban air pollution. It suggests low-emission daily routines, indoor air-quality actions, and sustainable alternatives tailored to location and lifestyle, and it explains the direct impact of each choice.

## Problem alignment (high)

| Requirement | Where it is satisfied |
| --- | --- |
| Families and communities | Audience is `family` or `school`. The school path prints an advisory. |
| Location | Cities are Delhi, Kolkata, and Bengaluru. Times are Asia/Kolkata wall-clock values. |
| Lifestyle | Each plan uses that household’s fixed commitments, equipment, budget in INR, and transport modes. |
| Severe winter smog | The Delhi sample hour is 90 µg/m³ and US AQI 145, Unhealthy for Sensitive Groups. |
| Low-emission daily routines | Feasible windows are compared with duration-weighted PM2.5. Fixed times stay. The sample moves groceries from 10:00 to 13:00. |
| Indoor air quality | Actions match owned equipment and budget, including a zero-cost step. No indoor µg/m³ figure is invented. |
| Sustainable alternatives | A swap uses only modes the user listed. Vehicle-km is baseline minus revised driving distance, and only when both distances are supplied and a car is available. The sample is 8 km to 5 km, which is 3 vehicle-km. |
| Direct impact | Every action has an impact description. The results view prefixes it with “Direct impact:”. |
| GenAI | Gemini may reorder eligible action IDs and choose a reason ID. Invalid model output falls back to the rules plan. The Delhi hour used in unit tests is a fixture. The deployed planner requests a live Open-Meteo forecast. |

Tests: `src/domain/build-plan.test.ts`, `tests/browser/journeys.spec.ts`.

## Code quality (high)

Strict TypeScript (`tsconfig.json`). ESLint uses `eslint-config-next` and a 250-line cap on production modules (`eslint.config.mjs`). The decision engine in `src/domain/` does not read the clock, the network, or an API key (`build-plan.test.ts`, “domain purity”). Routes, forecast, and the model adapter are separate from that engine.

## Security (medium)

- Credentials for Gemini and Redis are read from the server environment. The client never receives them.
- `readInput` accepts `application/json` only and stops reading at 16,384 bytes.
- The schema is a Zod strict object: unknown fields are rejected, routine ids are bounded, and windows must contain the activity.
- `allowClient` limits requests that reach a warm instance to 30 per minute, shared across the plan and forecast routes. On Vercel, and in Vitest, the key is the leftmost valid `x-forwarded-for` address. Elsewhere every caller shares the `local` bucket. A rejected request receives HTTP 429 and `Retry-After: 60`. The Redis quota independently caps paid model calls across instances.
- Provider failures return `{ error: "Plan unavailable" }` or `{ error: "Forecast unavailable" }` with no exception text.
- The model URL is called only when the quota store is `https` and the host ends with `.upstash.io`. The returned action IDs and reason IDs must match the rules plan or the response is discarded.
- `next.config.ts` sets `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Content-Security-Policy`, and a Permissions-Policy that disables camera, microphone, and geolocation. `X-Powered-By` is off.

Tests: `tests/server.test.ts`, `tests/plan-route.test.ts`, `src/server/limit.test.ts`.

## Efficiency (medium)

`createForecastService` keeps one fresh forecast per city for 15 minutes and shares one in-flight request across concurrent readers. The provider call times out at 4.5 seconds. The rate-limit map stops growing at 2,000 keys. Gemini runs only after a plan is requested, with a 6.5 second timeout and a daily shared quota. The plan route accepts `mode: "live"` only and always reads that city forecast. The domain planner is a pure function of the input and the forecast.

Tests: `tests/server.test.ts` (one upstream call for two concurrent reads). Measurement: `scripts/measure.mjs`.

## Testing (low)

`npm test` runs Vitest. Latest local run: **57 passed, 13 files**, Vitest 4.1.12. Covered cases include the Delhi fixture, a locked errand, zero versus null, local midnight, overlapping commitments, partial hours, ties, missing equipment, missing transport, stale and unavailable forecasts, request size, unknown city, rate limit, hidden provider errors, quota failure, and rejected model selections.

`npm run test:e2e` runs Playwright against mocked live-shaped forecast and plan responses: the family journey, the locked grocery trip, axe on the results view, a 320 px school print view, and keyboard activation with a 200% zoom reflow. CI runs lint, format, typecheck, unit tests, the production build, and Playwright (`.github/workflows/ci.yml`).

## Accessibility (low)

See [ACCESSIBILITY.md](ACCESSIBILITY.md). The results view is checked with `@axe-core/playwright` and the test expects zero violations (`tests/ui/bigchill.spec.ts`).

## Reproduce

```sh
npm run lint
npm run typecheck
npm test
npm run test:e2e
```
