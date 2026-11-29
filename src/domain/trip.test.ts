import { describe, expect, it } from "vitest";
import { selectTrip, vehicleKmAvoided } from "./trip";
import type { PlanInput } from "./types";

const none = {
  usable: false,
  feasibleHours: [] as number[],
  usAqi: new Map<number, number | null>(),
};
const clean = {
  usable: true,
  feasibleHours: [0],
  usAqi: new Map<number, number | null>([[0, 40]]),
};
const poor = {
  usable: true,
  feasibleHours: [0],
  usAqi: new Map<number, number | null>([[0, 145]]),
};

function input(patch: Partial<PlanInput> = {}): PlanInput {
  return {
    city: "kolkata",
    audience: "family",
    budgetInr: 0,
    equipment: [],
    transport: ["car"],
    routines: [],
    ...patch,
  };
}

describe("trip swaps", () => {
  it("distinguishes omitted distance from zero and reports a positive saving", () => {
    expect(vehicleKmAvoided(undefined, 5)).toBeNull();
    expect(vehicleKmAvoided(8, undefined)).toBeNull();
    expect(vehicleKmAvoided(0, 0)).toBe(0);
    expect(vehicleKmAvoided(8, 5)).toBe(3);
    expect(vehicleKmAvoided(8, 0)).toBe(8);
  });

  it("uses entered driving distances only when a car is available", () => {
    const saved = selectTrip(
      input({ baselineDrivingKm: 8, revisedDrivingKm: 5 }),
      poor,
    );
    expect(saved?.impact).toMatchObject({ value: 3, unit: "vehicle-km" });
    expect(saved?.impact.description).not.toMatch(/µg/);
    expect(
      selectTrip(
        input({
          transport: ["metro"],
          baselineDrivingKm: 8,
          revisedDrivingKm: 5,
        }),
        poor,
      )?.id,
    ).toBe("swap-metro");
    expect(
      selectTrip(
        input({
          transport: ["metro"],
          baselineDrivingKm: 8,
          revisedDrivingKm: 5,
        }),
        poor,
      )?.impact.value,
    ).toBeUndefined();
    expect(
      selectTrip(input({ baselineDrivingKm: 0, revisedDrivingKm: 0 }), poor),
    ).toBeNull();
    expect(selectTrip(input({ transport: [] }), none)).toBeNull();
  });

  it("does not recommend walking in poor air or when the forecast cannot be used", () => {
    expect(selectTrip(input({ transport: ["walk"] }), poor)).toBeNull();
    expect(selectTrip(input({ transport: ["walk"] }), none)).toBeNull();
    expect(selectTrip(input({ transport: ["cycle"] }), clean)?.id).toBe(
      "swap-cycle",
    );
    expect(selectTrip(input({ transport: ["bus", "metro"] }), none)?.id).toBe(
      "swap-bus",
    );
  });
});
