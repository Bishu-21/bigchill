import { expect, test } from "@playwright/test";
import { delhiSampleInput } from "../../src/fixtures/delhi-sample";
import type { PlanResponse } from "../../src/domain/types";

test("Delhi sample constraints reach the production route", async ({
  request,
}) => {
  const input = structuredClone(delhiSampleInput);
  const generate = async () => {
    const res = await request.post("/api/plan", {
      data: { input, mode: "sample" },
    });
    expect(res.ok()).toBeTruthy();
    expect(res.headers()["cache-control"]).toContain("no-store");
    return (await res.json()) as PlanResponse;
  };
  const first = await generate();
  expect(first.generation).toBe("rules");
  expect(
    first.plan.actions.some(
      (a) => a.impact.value === 30 && a.impact.unit === "µg/m³",
    ),
  ).toBe(true);
  expect(
    first.plan.actions.some(
      (a) => a.impact.value === 3 && a.impact.unit === "vehicle-km",
    ),
  ).toBe(true);
  input.routines[1].fixed = true;
  const locked = await generate();
  expect(
    locked.plan.actions.some(
      (a) => a.impact.unit === "µg/m³" && (a.impact.value ?? 0) > 0,
    ),
  ).toBe(false);
  input.audience = "school";
  expect((await generate()).plan.actions.length).toBeGreaterThan(0);
});

test("home exposes an accessible main landmark", async ({ page }) => {
  await page.route("**/api/forecast?*", (route) =>
    route.fulfill({ status: 503, body: "Unavailable" }),
  );
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("main")).toBeVisible();
});
