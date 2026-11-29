import { describe, expect, it } from "vitest";
import { PARTIAL_HOUR } from "./exposure";
import { lowerBy, samePm, weightedPm25 } from "./exposure";
import { parseLocalMinutes } from "./time";

describe("duration-weighted PM2.5", () => {
  const at = (time: string) => parseLocalMinutes(time)!;

  it("weights partial hours and keeps a zero concentration", () => {
    const pm = new Map<number, number>([
      [at("2026-11-29T10:00"), 100],
      [at("2026-11-29T11:00"), 40],
      [at("2026-11-29T13:00"), 0],
    ]);
    expect(weightedPm25(at("2026-11-29T10:50"), 30, pm)).toBe(60);
    expect(weightedPm25(at("2026-11-29T13:00"), 20, pm)).toBe(0);
    expect(lowerBy(90, 60)).toBe(30);
    expect(samePm(60, 60.04)).toBe(true);
    expect(PARTIAL_HOUR.decision).toMatch(/missing/i);
  });

  it("returns null when any covered hour is missing and does not treat zero as missing", () => {
    const pm = new Map<number, number>([[at("2026-11-29T10:00"), 0]]);
    expect(weightedPm25(at("2026-11-29T10:00"), 20, pm)).toBe(0);
    expect(weightedPm25(at("2026-11-29T10:50"), 30, pm)).toBeNull();
  });
});
