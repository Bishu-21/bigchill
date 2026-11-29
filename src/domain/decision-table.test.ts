import { describe, expect, it } from "vitest";
import { DECISION_TABLE, rule } from "./decision-table";

const REQUIRED = [
  "fixed-stays",
  "tie-keeps-original",
  "incomplete-comparison",
  "equal-duration",
  "lower-hour-not-safe",
  "all-hours-poor",
  "overlap-blocked",
  "local-midnight",
  "partial-hour",
  "zero-cost-indoor",
  "qualitative-indoor",
  "absent-equipment",
  "positive-budget",
  "vehicle-km",
  "omitted-distance",
  "zero-distance",
  "unavailable-transport",
  "active-travel-aqi",
  "forecast-stale",
  "forecast-unavailable",
  "duration-weighted-pm25",
  "postpone-or-indoor",
] as const;

describe("decision table", () => {
  it("names every required rule once", () => {
    const ids = Object.keys(DECISION_TABLE);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of REQUIRED) {
      expect(DECISION_TABLE[id].when.length).toBeGreaterThan(0);
      expect(DECISION_TABLE[id].decision.length).toBeGreaterThan(0);
      expect(rule(id).id).toBe(id);
    }
  });
});
