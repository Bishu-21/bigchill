import { describe, expect, it } from "vitest";
import { INDOOR_CATALOG } from "./action-catalog";

describe("indoor action catalog", () => {
  it("keeps a public source, the conditions, and no invented measurement", () => {
    const zeroCost = INDOOR_CATALOG.filter(
      (entry) => entry.minimumBudgetInr === 0 && entry.requires.length === 0,
    );
    expect(zeroCost.map((entry) => entry.id)).toEqual([
      "indoor-close-windows",
      "indoor-school-indoors",
      "indoor-avoid-smoke",
    ]);
    for (const entry of INDOOR_CATALOG) {
      expect(entry.appliesWhen.length).toBeGreaterThan(0);
      expect(entry.measurement).toBeNull();
      expect(entry.sources.length).toBeGreaterThan(0);
      for (const source of entry.sources) {
        expect(source.url.startsWith("https://")).toBe(true);
        expect(source.title.length).toBeGreaterThan(0);
      }
    }
  });

  it("does not enable a purifier step without that equipment", () => {
    const purifier = INDOOR_CATALOG.find(
      (entry) => entry.id === "indoor-use-purifier",
    );
    expect(purifier?.requires).toEqual(["purifier"]);
    expect(
      INDOOR_CATALOG.find((entry) => entry.id === "indoor-consider-purifier")
        ?.minimumBudgetInr,
    ).toBeGreaterThan(0);
  });
});
