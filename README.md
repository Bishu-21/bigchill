# bigchill

**Plan a family or school day around urban smog.** bigchill compares feasible schedules, suggests affordable indoor actions, and explains travel swaps using the household's own constraints.

Built for **Hack2Skill PromptWars Virtual · Main Challenge 06 · Urban Air Quality Assistant**. Live modeled forecasts cover **Delhi, Kolkata, and Bengaluru**. The Delhi sample works without credentials.

[Open bigchill on Vercel](https://bigchill-one.vercel.app/) · [Try the sample locally](#quickstart) · [Review the evidence](#evaluation-evidence) · [Get help](#community)

## One day with bigchill

A Delhi parent has a fixed 14:00 school pickup, a flexible grocery trip, no purifier, and ₹0 to spend on equipment. Open **Delhi sample day** to reproduce this scenario.

| Decision | What changes | What the result means |
| --- | --- | --- |
| Keep school pickup at 14:00 | The fixed commitment stays in place. | The planner respects commitments it cannot move. |
| Move a 20-minute grocery trip from 10:00 to 13:00 | The sample's duration-weighted outdoor PM2.5 falls from 90 to 60 µg/m³. | A 30 µg/m³ lower modeled concentration for the same duration. The forecast is still elevated. |
| Choose a ₹0 indoor action | Reduce indoor smoke sources using options within the household's constraints. | A qualitative benefit with a linked source. |
| Combine trips | Enter 8 km of baseline driving and 5 km after combining trips. | 3 vehicle-km avoided if the household drives the revised itinerary. |

**Try changing the constraint.** Lock groceries at 10:00 and regenerate. The timing benefit disappears, while school pickup stays fixed. Switch to the school coordinator preset to print an advisory without household inputs.

## Quickstart

Use **Node.js 22** and npm.

~~~sh
git clone https://github.com/Bishu-21/bigchill.git
cd bigchill
npm ci
npm run dev
~~~

Open [localhost:3000](http://localhost:3000) and select **Open Delhi sample day**. For live forecasts, select a supported city. Live AI additionally needs the server configuration below.

## How it works

~~~mermaid
flowchart LR
    A[City and household constraints] --> B[Next.js plan route]
    F[Open-Meteo forecast or explicit sample] --> B
    B --> C[Deterministic decision engine]
    C --> D[Feasible actions and sourced impacts]
    D --> E[Optional Gemini prioritization]
    D --> G[Rules-based plan]
    E -->|Validated action and reason IDs| H[AI-assisted plan]
    E -->|Unavailable or invalid| G
~~~

- **Schedule.** The engine compares feasible non-overlapping windows using duration-weighted PM2.5. Fixed commitments stay in place. Missing data suppresses comparisons that depend on it.
- **Ground the advice.** The rules supply timings, calculations and sources. Gemini receives eligible action and reason IDs, coarse constraints and computed impact facts. Redis reserves a shared quota slot before the model call. The server validates the selection and returns a labeled rules-based plan if the model path fails.
- **Show the source.** Forecast provenance and freshness appear independently of the plan's generation mode. Live data is regional modeled outdoor air quality. PM2.5 is shown in µg/m³ and the provider's index is labeled **US AQI**. Street-level conditions, indoor concentrations and personal dose require other evidence. [Open-Meteo and CAMS data](https://open-meteo.com/en/docs/air-quality-api) · [AirNow AQI categories](https://www.airnow.gov/aqi/aqi-basics/)

[Forecast ADR](docs/adr/001-forecast.md) · [Model authority ADR](docs/adr/002-generation.md) · [Module boundaries ADR](docs/adr/003-module-boundaries.md)

## Evaluation evidence

Challenge 6 asks for a GenAI assistant that helps families and communities through severe winter smog. It must suggest low-emission daily routines, indoor air-quality actions, and sustainable alternatives tailored to location and lifestyle, and it must explain the direct impact of each choice. The full trace is in [EVALUATION.md](EVALUATION.md).

| Criterion | Weight | Evidence |
| --- | --- | --- |
| Problem alignment | High | Delhi, Kolkata, Bengaluru. Family and school community. Fixed 14:00 pickup stays. Flexible groceries move from 90 to 60 µg/m³ (30 lower) and the page says a lower hour is not safe. Zero-cost indoor action. 8 km to 5 km is 3 vehicle-km. Gemini reorders only those actions. [build-plan.ts](src/domain/build-plan.ts) |
| Code quality | High | Strict TypeScript, ESLint, 250-line module cap, domain logic separated from network and UI. [eslint.config.mjs](eslint.config.mjs) |
| Security | Medium | JSON-only body, 16,384 byte cap, Zod strict objects, 30 requests per minute, generic 500, keys only on the server, model output checked against known IDs. [input.ts](src/server/input.ts) · [limit.ts](src/server/limit.ts) · [SECURITY.md](SECURITY.md) |
| Efficiency | Medium | Three-city cache, one shared fetch per city, 4.5 s provider timeout, model call only on plan request. [forecast.ts](src/server/forecast.ts) |
| Testing | Low | `npm test`: 52 passed, 11 files (Vitest 4.1.12, local). Playwright covers the locked errand, axe, 320 px, and keyboard. [ci.yml](.github/workflows/ci.yml) |
| Accessibility | Low | Skip link, names on controls, live status, text next to US AQI, visible focus, print view. [ACCESSIBILITY.md](ACCESSIBILITY.md) |

### Reproduce the checks

~~~sh
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
python scripts/check-size.py
~~~

Local verification recorded **52 passed** across **11** Vitest files. Playwright covers **8** browser tests in `tests/ui` and `tests/browser`. A separate local production request returned a fresh Delhi forecast and an AI-assisted plan through Redis and Gemini.

On Windows with Node 22.18.0, the sample plan took **275 ms** on the first request and **15–36 ms** over ten warm requests. Initial JavaScript transfer was **144,929 bytes** in one fresh Chromium load. These measurements describe the local production build. To reproduce them, start a fresh server with `npm run start -- --port 3100`, then run `node --experimental-strip-types scripts/measure.mjs`.

## Deploy to Vercel

Import this repository with the **Next.js** preset and **Node.js 22**. Use `npm ci` and `npm run build`. For local live AI, put the values in `.env.local`. On Vercel, configure separate Preview and Production values and redeploy.

| Server variable | Purpose |
| --- | --- |
| `GEMINI_API_KEY` | Key for the Gemini API |
| `GEMINI_MODEL` | Model ID supporting `generateContent` |
| `UPSTASH_REDIS_REST_URL` | HTTPS REST endpoint for the shared quota store |
| `UPSTASH_REDIS_REST_TOKEN` | Token with permission to reserve quota |
| `AI_DAILY_LIMIT` | Optional shared daily cap, default 40 reservations per UTC day |

[Environment template](.env.example) · [Vercel Next.js guide](https://vercel.com/docs/frameworks/full-stack/nextjs)

## PromptWars submission

Based on the Challenge 06 instructions supplied with the project, submit the public GitHub repository URL, keep the repository under **10 MB**, and make the demonstration video available through an unlisted YouTube link or an accessible Drive link. The challenge allows **three submission attempts**. Run the size check and verify repository and video access while signed out before submitting.

Verify the [Vercel deployment](https://bigchill-one.vercel.app/) against the submitted commit. The recording link is pending. The Delhi sample is reproducible from a clean checkout.

## Community

Maintained in [Bishu-21/bigchill](https://github.com/Bishu-21/bigchill). Use [GitHub Issues](https://github.com/Bishu-21/bigchill/issues) for general questions, bugs and feature requests. Follow the security policy for sensitive reports.

[Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security policy](SECURITY.md) · [Accessibility](ACCESSIBILITY.md) · [MIT license](LICENSE)
