import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Forecast, PlanResponse } from "../../src/domain/types";
import { delhiSampleForecast } from "../../src/fixtures/delhi-sample";

test.describe("bigchill UI", () => {
  test("acceptance demo: Delhi sample, 14:00 fixed pickup, 10:00->13:00 groceries, lock & regenerate", async ({
    page,
  }) => {
    await page.route("**/api/forecast**", async (route) => {
      await route.fulfill({ json: delhiSampleForecast });
    });

    await page.route("**/api/plan", async (route) => {
      const body = route.request().postDataJSON() as {
        input: { routines: { id: string; fixed: boolean }[] };
      };
      const groceries = body.input.routines.find((r) => r.id === "groceries");
      const locked = groceries?.fixed ?? false;

      const response: PlanResponse = {
        forecast: delhiSampleForecast,
        generation: "rules",
        plan: {
          actions: [
            {
              id: "routine-pickup",
              category: "routine",
              title: "School pickup (Fixed)",
              originalStart: "2026-11-29T14:00",
              proposedStart: "2026-11-29T14:00",
              impact: {
                description:
                  "Fixed at 14:00 (88 µg/m³ forecast PM2.5); cannot be moved.",
              },
              reasons: [
                { id: "fixed", text: "Fixed commitment stays at 14:00." },
              ],
              selectedReasonId: "fixed",
              sources: [
                {
                  title: "Open-Meteo",
                  url: "https://open-meteo.com/en/docs/air-quality-api",
                },
              ],
            },
            locked
              ? {
                  id: "routine-groceries",
                  category: "routine",
                  title: "Groceries (Fixed)",
                  originalStart: "2026-11-29T10:00",
                  proposedStart: "2026-11-29T10:00",
                  impact: {
                    description:
                      "Locked at 10:00; rescheduling benefit removed (0 µg/m³ change).",
                    value: 0,
                    unit: "µg/m³",
                  },
                  reasons: [{ id: "locked", text: "Locked by user at 10:00." }],
                  selectedReasonId: "locked",
                  sources: [
                    {
                      title: "Open-Meteo",
                      url: "https://open-meteo.com/en/docs/air-quality-api",
                    },
                  ],
                }
              : {
                  id: "routine-groceries",
                  category: "routine",
                  title: "Groceries",
                  originalStart: "2026-11-29T10:00",
                  proposedStart: "2026-11-29T13:00",
                  impact: {
                    description:
                      "30 µg/m³ lower forecast concentration during this 20-minute trip (equal-duration assumption).",
                    value: 30,
                    unit: "µg/m³",
                  },
                  reasons: [
                    {
                      id: "lower",
                      text: "Forecast PM2.5 drops from 90 µg/m³ at 10:00 to 60 µg/m³ at 13:00.",
                    },
                  ],
                  selectedReasonId: "lower",
                  sources: [
                    {
                      title: "Open-Meteo",
                      url: "https://open-meteo.com/en/docs/air-quality-api",
                    },
                  ],
                },
            {
              id: "indoor-1",
              category: "indoor",
              title:
                "Close windows during peak outdoor hours and damp-mop floors",
              impact: {
                description:
                  "Qualitative indoor exposure reduction without new equipment.",
              },
              reasons: [
                {
                  id: "budget",
                  text: "Fits ₹0 budget and no-purifier household.",
                },
              ],
              selectedReasonId: "budget",
              sources: [{ title: "WHO", url: "https://www.who.int" }],
            },
            {
              id: "swap-1",
              category: "swap",
              title: "Combine errands into one trip",
              impact: {
                description: "Avoids 3 vehicle-km.",
                value: 3,
                unit: "vehicle-km",
              },
              reasons: [
                {
                  id: "car",
                  text: "Reduces driving distance from 8 km to 5 km.",
                },
              ],
              selectedReasonId: "car",
              sources: [{ title: "UNEP", url: "https://www.unep.org" }],
            },
          ],
        },
      };
      await route.fulfill({ json: response });
    });

    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: "How can this family navigate today’s smog?",
      }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Generate plan" }).click();

    await expect(page.getByText("School pickup (Fixed)")).toBeVisible();
    await expect(
      page.getByText("Stays at 14:00", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Proposed: 13:00")).toBeVisible();
    await expect(
      page.getByText(/30 µg\/m³ lower forecast concentration/),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "2. Indoor air quality" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "3. Sustainable alternatives" }),
    ).toBeVisible();

    // Lock groceries at 10:00
    await page.getByLabel(/Lock groceries at 10:00/).check();
    await expect(page.getByText(/Out of date:/)).toBeVisible();

    // Regenerate and verify rescheduling benefit disappears
    await page.getByRole("button", { name: "Regenerate plan" }).click();
    await expect(
      page.getByText("Stays at 10:00", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(/30 µg\/m³ lower forecast concentration/),
    ).toHaveCount(0);

    // Run axe accessibility check on results view
    const axeResults = await new AxeBuilder({ page }).analyze();
    expect(axeResults.violations).toEqual([]);
  });

  test("handles partial data, stale forecast, unavailable forecast + retry, and AI fallback", async ({
    page,
  }) => {
    let forecastCalls = 0;
    const partialStaleForecast: Forecast = {
      city: "delhi",
      timezone: "Asia/Kolkata",
      provenance: "open-meteo",
      freshness: "stale",
      retrievedAt: "2026-11-28T03:30:00Z",
      attribution: "Open-Meteo Air Quality API",
      hours: [
        { time: "2026-11-29T10:00", pm25: 90, usAqi: 145 },
        { time: "2026-11-29T11:00", pm25: null, usAqi: null },
      ],
    };

    await page.route("**/api/forecast**", async (route) => {
      forecastCalls += 1;
      if (forecastCalls === 1) {
        await route.fulfill({
          status: 500,
          json: { error: "Upstream timeout" },
        });
        return;
      }
      await route.fulfill({ json: partialStaleForecast });
    });

    await page.route("**/api/plan", async (route) => {
      const response: PlanResponse = {
        forecast: partialStaleForecast,
        generation: "rules",
        plan: {
          actions: [
            {
              id: "indoor-1",
              category: "indoor",
              title: "Keep windows closed during peak hours",
              impact: { description: "Qualitative indoor exposure reduction." },
              reasons: [{ id: "r1", text: "Low-cost indoor action." }],
              selectedReasonId: "r1",
              sources: [],
            },
          ],
        },
      };
      await route.fulfill({ json: response });
    });

    await page.goto("/");
    await expect(page.getByText(/Forecast error:/)).toBeVisible();

    await page.getByRole("button", { name: "Retry forecast" }).click();
    await expect(page.getByText("Unavailable").first()).toBeVisible();
    await expect(
      page.getByRole("table").getByText("Unhealthy for Sensitive Groups"),
    ).toBeVisible();

    await page.getByRole("button", { name: "Generate plan" }).click();
    await expect(
      page.getByText("Forecast: Live Open-Meteo (Delhi) · Stale"),
    ).toBeVisible();
    await expect(page.getByText("Plan: Rules-based plan")).toBeVisible();
    await expect(page.getByText(/Stale forecast:/)).toBeVisible();
  });

  test("prevents late response from overwriting a newer plan", async ({
    page,
  }) => {
    await page.route("**/api/forecast**", async (route) => {
      await route.fulfill({ json: delhiSampleForecast });
    });

    let planCall = 0;
    await page.route("**/api/plan", async (route) => {
      planCall += 1;
      const callNum = planCall;
      if (callNum === 1) {
        await new Promise((r) => setTimeout(r, 350));
      }
      await route.fulfill({
        json: {
          forecast: delhiSampleForecast,
          generation: callNum === 1 ? "ai" : "rules",
          plan: {
            actions: [
              {
                id: `action-${callNum}`,
                category: "indoor",
                title:
                  callNum === 1
                    ? "STALE_FIRST_RESPONSE"
                    : "FRESH_SECOND_RESPONSE",
                impact: { description: "Impact description" },
                reasons: [{ id: "r", text: "Reason" }],
                selectedReasonId: "r",
                sources: [],
              },
            ],
          },
        } satisfies PlanResponse,
      });
    });

    await page.goto("/");
    await page.getByRole("button", { name: "Generate plan" }).click();
    // Immediately trigger a second plan generation before the first resolves
    await page.getByLabel(/Lock groceries at 10:00/).check();
    await page.getByRole("button", { name: "Generate plan" }).click();

    await expect(page.getByText("FRESH_SECOND_RESPONSE")).toBeVisible();
    await page.waitForTimeout(450);
    await expect(page.getByText("FRESH_SECOND_RESPONSE")).toBeVisible();
    await expect(page.getByText("STALE_FIRST_RESPONSE")).toHaveCount(0);
  });

  test("school advisory print view excludes household inputs and supports 320px reflow", async ({
    page,
  }) => {
    await page.route("**/api/forecast**", async (route) => {
      await route.fulfill({ json: delhiSampleForecast });
    });

    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto("/");

    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);

    await page
      .getByRole("button", { name: "School advisory print view" })
      .click();
    await expect(
      page.getByRole("heading", { name: /School Air Quality Advisory/ }),
    ).toBeVisible();
    await expect(page.getByText("Budget for changes (INR)")).toHaveCount(0);
    await expect(page.getByText("HEPA air purifier")).toHaveCount(0);
  });

  test("keyboard completion and 200% zoom reflow without horizontal overflow", async ({
    page,
  }) => {
    await page.route("**/api/forecast**", async (route) => {
      await route.fulfill({ json: delhiSampleForecast });
    });

    await page.route("**/api/plan", async (route) => {
      const body = route.request().postDataJSON() as {
        input: {
          routines: { id: string; fixed: boolean; originalStart: string }[];
        };
      };
      const groceries = body.input.routines.find(
        (routine) => routine.id === "groceries",
      );
      const start = groceries?.originalStart ?? "2026-11-29T10:00";
      const locked = groceries?.fixed ?? false;
      await route.fulfill({
        json: {
          forecast: {
            ...delhiSampleForecast,
            provenance: "open-meteo",
            attribution: "Open-Meteo Air Quality API",
          },
          generation: "rules",
          plan: {
            actions: [
              {
                id: "routine-groceries",
                category: "routine",
                title: "Groceries",
                originalStart: start,
                proposedStart: locked ? start : `${start.slice(0, 11)}13:00`,
                impact: {
                  description: locked
                    ? "Stays at the original hour."
                    : "Moved to a lower hour.",
                },
                reasons: [
                  { id: "reason", text: "Checked against the forecast." },
                ],
                selectedReasonId: "reason",
                sources: [],
              },
            ],
          },
        },
      });
    });

    await page.setViewportSize({ width: 640, height: 800 });
    await page.goto("/");

    // Simulate 200% zoom via root font-size / CSS zoom on body and verify no horizontal overflow
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "200%";
    });
    const overflowAt200 = await page.evaluate(
      () =>
        document.documentElement.scrollWidth >
        document.documentElement.clientWidth,
    );
    expect(overflowAt200).toBe(false);

    // Complete sample journey via keyboard focus & activation
    const generateBtn = page.getByRole("button", { name: "Generate plan" });
    await generateBtn.focus();
    await expect(generateBtn).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.getByText("Proposed: 13:00")).toBeVisible();

    const lockCheckbox = page.locator("#lock-groceries");
    await lockCheckbox.focus();
    await expect(lockCheckbox).toBeFocused();
    await page.keyboard.press("Space");
    await expect(lockCheckbox).toBeChecked();

    const regenBtn = page.getByRole("button", { name: "Regenerate plan" });
    await regenBtn.focus();
    await expect(regenBtn).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(
      page.getByText("Stays at 10:00", { exact: true }),
    ).toBeVisible();
  });
});
