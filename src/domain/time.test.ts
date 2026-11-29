import { describe, expect, it } from "vitest";
import {
  LOCAL_MIDNIGHT,
  formatLocalMinutes,
  hourStartsBetween,
  overlaps,
  parseLocalMinutes,
} from "./time";

describe("local civil time", () => {
  it("crosses local midnight without a timezone shift", () => {
    const start = parseLocalMinutes("2026-11-29T23:40");
    const midnight = parseLocalMinutes("2026-11-30T00:00");
    expect(start).not.toBeNull();
    expect(midnight).not.toBeNull();
    expect(midnight! - start!).toBe(20);
    expect(formatLocalMinutes(start! + 40)).toBe("2026-11-30T00:20");
    expect(LOCAL_MIDNIGHT.when).toMatch(/midnight/i);
  });

  it("round-trips a leap day and rejects a non-leap day", () => {
    expect(formatLocalMinutes(parseLocalMinutes("2024-02-29T23:59")! + 1)).toBe(
      "2024-03-01T00:00",
    );
    expect(parseLocalMinutes("2026-02-29T00:00")).toBeNull();
    expect(formatLocalMinutes(parseLocalMinutes("2026-11-29T14:00")!)).toBe(
      "2026-11-29T14:00",
    );
  });

  it("treats the window end as exclusive when searching hour starts", () => {
    const start = parseLocalMinutes("2026-11-29T10:00")!;
    const latest = parseLocalMinutes("2026-11-29T13:00")!;
    expect(hourStartsBetween(start, latest).map(formatLocalMinutes)).toEqual([
      "2026-11-29T10:00",
      "2026-11-29T11:00",
      "2026-11-29T12:00",
      "2026-11-29T13:00",
    ]);
    expect(
      hourStartsBetween(start, parseLocalMinutes("2026-11-29T12:59")!).map(
        formatLocalMinutes,
      ),
    ).not.toContain("2026-11-29T13:00");
  });

  it("detects overlapping commitments", () => {
    const pickup = parseLocalMinutes("2026-11-29T13:00")!;
    expect(overlaps(pickup, 20, [{ start: pickup, end: pickup + 20 }])).toBe(
      true,
    );
    expect(
      overlaps(parseLocalMinutes("2026-11-29T12:40")!, 20, [
        { start: pickup, end: pickup + 20 },
      ]),
    ).toBe(false);
  });
});
