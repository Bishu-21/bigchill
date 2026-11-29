import { expect, it } from "vitest";
import { delhiSampleInput } from "../fixtures/delhi-sample";
import { dateLiveRoutines } from "./livePlanningDate";

it("uses the current date in India while preserving the routine times", () => {
  const result = dateLiveRoutines(
    delhiSampleInput,
    new Date("2026-12-01T22:00:00Z"),
  );
  expect(result.routines[0]?.originalStart).toBe("2026-12-02T14:00");
  expect(result.routines[1]?.windowEnd).toBe("2026-12-02T13:20");
  expect(delhiSampleInput.routines[0]?.originalStart).toBe("2026-11-29T14:00");
});

it("uses the next day when the first commitment has passed", () => {
  const result = dateLiveRoutines(
    delhiSampleInput,
    new Date("2026-12-02T06:00:00Z"),
  );
  expect(result.routines[1]?.originalStart).toBe("2026-12-03T10:00");
});
