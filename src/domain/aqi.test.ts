import { describe, expect, it } from "vitest";
import {
  activeTravelAllowed,
  allFeasibleHoursPoor,
  declaresOutdoorSafe,
  usAqiCategory,
} from "./aqi";

describe("US AQI categories", () => {
  it("uses the documented category boundaries and treats zero as real", () => {
    expect(usAqiCategory(0)).toBe("Good");
    expect(usAqiCategory(50)).toBe("Good");
    expect(usAqiCategory(51)).toBe("Moderate");
    expect(usAqiCategory(100)).toBe("Moderate");
    expect(usAqiCategory(101)).toBe("Unhealthy for Sensitive Groups");
    expect(usAqiCategory(150)).toBe("Unhealthy for Sensitive Groups");
    expect(usAqiCategory(151)).toBe("Unhealthy");
    expect(usAqiCategory(201)).toBe("Very Unhealthy");
    expect(usAqiCategory(301)).toBe("Hazardous");
  });

  it("flags poor hours only when every feasible hour is 101 or higher", () => {
    const poor = new Map<number, number | null>([
      [0, 145],
      [60, 160],
    ]);
    expect(allFeasibleHoursPoor(true, [0, 60], poor)).toBe(true);
    expect(
      allFeasibleHoursPoor(
        true,
        [0, 60],
        new Map([
          [0, 145],
          [60, 100],
        ]),
      ),
    ).toBe(false);
    expect(
      allFeasibleHoursPoor(
        true,
        [0, 60],
        new Map([
          [0, 500],
          [60, null],
        ]),
      ),
    ).toBe(false);
    expect(allFeasibleHoursPoor(true, [0], new Map([[0, 0]]))).toBe(false);
    expect(allFeasibleHoursPoor(false, [0], poor)).toBe(false);
    expect(allFeasibleHoursPoor(true, [], poor)).toBe(false);
  });

  it("allows active travel only below US AQI 100", () => {
    expect(activeTravelAllowed(true, [0], new Map([[0, 99]]))).toBe(true);
    expect(activeTravelAllowed(true, [0], new Map([[0, 100]]))).toBe(false);
    expect(activeTravelAllowed(true, [0], new Map([[0, 0]]))).toBe(true);
    expect(
      activeTravelAllowed(
        true,
        [0, 60],
        new Map([
          [0, 40],
          [60, null],
        ]),
      ),
    ).toBe(false);
  });

  it("does not treat a negated caution as a safety claim", () => {
    expect(
      declaresOutdoorSafe(
        "A lower forecast hour is not a statement that outdoor activity is safe.",
      ),
    ).toBe(false);
    expect(declaresOutdoorSafe("It is safe to play outside.")).toBe(true);
  });
});
