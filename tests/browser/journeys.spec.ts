import { test, expect, type Page } from "@playwright/test";
import type { PlanResponse } from "../../src/domain/types";

async function resultAfter(page: Page, act: () => Promise<unknown>) {
  const [response] = await Promise.all([
    page.waitForResponse(
      (res) =>
        new URL(res.url()).pathname === "/api/plan" &&
        res.request().method() === "POST",
    ),
    act(),
  ]);
  expect(response.status()).toBe(200);
  return (await response.json()) as PlanResponse;
}
test("family changes a fixed constraint and school opens its advisory through the real planner", async ({
  page,
}) => {
  // Keep forecasts offline in CI. Every plan request goes to the actual Next route.
  await page.route("**/api/forecast?*", (route) =>
    route.fulfill({ status: 503, body: "Unavailable" }),
  );
  await page.goto("/");
  const first = await resultAfter(page, () =>
    page.locator("#mode-select").selectOption("sample"),
  );
  expect(
    first.plan.actions.some(
      (a) => a.impact.unit === "µg/m³" && a.impact.value === 30,
    ),
  ).toBe(true);
  await page.locator("#lock-groceries").check();
  const locked = await resultAfter(page, () =>
    page.getByRole("button", { name: /regenerate plan/i }).click(),
  );
  expect(
    locked.plan.actions.some(
      (a) => a.impact.unit === "µg/m³" && (a.impact.value ?? 0) > 0,
    ),
  ).toBe(false);
  await page.locator("#audience-select").selectOption("school");
  const school = await resultAfter(page, () =>
    page.getByRole("button", { name: /generate plan/i }).click(),
  );
  expect(school.plan.actions.some((a) => a.category === "indoor")).toBe(true);
  await page
    .getByRole("button", { name: /school advisory print view/i })
    .click();
  await expect(
    page.getByRole("heading", { name: /school.*advisory/i }).first(),
  ).toBeVisible();
});
