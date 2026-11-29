import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { declaresOutdoorSafe } from "./aqi";
import { buildPlan } from "./build-plan";
import { DECISION_TABLE } from "./decision-table";
import {
  delhiSampleForecast,
  delhiSampleInput,
} from "../fixtures/delhi-sample";
import type { Forecast, ForecastHour, Plan, PlanInput, Routine } from "./types";

function hours(
  rows: Array<[string, number | null, number | null]>,
): ForecastHour[] {
  return rows.map(([time, pm25, usAqi]) => ({ time, pm25, usAqi }));
}

function forecast(
  rows: Array<[string, number | null, number | null]>,
  patch: Partial<Forecast> = {},
): Forecast {
  return {
    city: "delhi",
    timezone: "Asia/Kolkata",
    provenance: "open-meteo",
    freshness: "fresh",
    retrievedAt: "2026-11-29T03:30:00Z",
    attribution: "Open-Meteo · CAMS",
    hours: hours(rows),
    ...patch,
  };
}

function routine(
  patch: Partial<Routine> & Pick<Routine, "id" | "fixed">,
): Routine {
  return {
    label: patch.id,
    originalStart: "2026-11-29T10:00",
    windowStart: "2026-11-29T08:00",
    windowEnd: "2026-11-29T16:00",
    durationMinutes: 20,
    ...patch,
  };
}

function family(
  routines: Routine[],
  patch: Partial<PlanInput> = {},
): PlanInput {
  return {
    city: "delhi",
    audience: "family",
    budgetInr: 0,
    equipment: [],
    transport: [],
    routines,
    ...patch,
  };
}

function day(
  pmAt: (hour: number) => number | null,
  aqiAt: (hour: number) => number | null = () => 80,
): Forecast {
  return forecast(
    Array.from({ length: 24 }, (_, hour) => [
      `2026-11-29T${String(hour).padStart(2, "0")}:00`,
      pmAt(hour),
      aqiAt(hour),
    ]),
  );
}

function texts(plan: Plan): string {
  return plan.actions
    .flatMap((action) => [
      action.title,
      action.impact.description,
      ...action.reasons.map((reason) => reason.text),
    ])
    .join("\n");
}

describe("Delhi parent fixture", () => {
  it("keeps the pickup, moves groceries by 30 µg/m³, and saves 3 vehicle-km", () => {
    const plan = buildPlan(delhiSampleInput, delhiSampleForecast);
    const pickup = plan.actions.find(
      (action) => action.id === "routine-pickup",
    );
    const groceries = plan.actions.find(
      (action) => action.id === "routine-groceries",
    );
    const trip = plan.actions.find((action) => action.category === "swap");
    const indoor = plan.actions.find((action) => action.category === "indoor");

    expect(pickup?.originalStart).toBe("2026-11-29T14:00");
    expect(pickup?.proposedStart).toBe("2026-11-29T14:00");
    expect(pickup?.impact.value).toBeUndefined();
    expect(groceries?.proposedStart).toBe("2026-11-29T13:00");
    expect(groceries?.impact).toMatchObject({ value: 30, unit: "µg/m³" });
    expect(groceries?.impact.description).toMatch(
      /30 µg\/m³ lower forecast concentration/,
    );
    expect(groceries?.impact.description).toMatch(/assuming equal duration/i);
    expect(groceries?.impact.description).toMatch(
      /not a statement that outdoor activity is safe/i,
    );
    expect(trip?.impact).toMatchObject({ value: 3, unit: "vehicle-km" });
    expect(indoor?.id).toBe("indoor-close-windows");
    expect(indoor?.impact.unit).toBeUndefined();
    expect(
      plan.actions.some(
        (action) => action.id === "flag-all-feasible-hours-poor",
      ),
    ).toBe(true);
    expect(declaresOutdoorSafe(texts(plan))).toBe(false);
  });

  it("drops the rescheduling benefit when the errand is locked at 10:00", () => {
    const input = structuredClone(delhiSampleInput);
    const groceries = input.routines[1];
    if (!groceries) throw new Error("missing groceries");
    groceries.fixed = true;
    const plan = buildPlan(input, delhiSampleForecast);
    expect(
      plan.actions.find((action) => action.id === "routine-groceries")
        ?.proposedStart,
    ).toBe("2026-11-29T10:00");
    expect(
      plan.actions.find((action) => action.id === "routine-pickup")
        ?.proposedStart,
    ).toBe("2026-11-29T14:00");
    expect(
      plan.actions.some(
        (action) =>
          action.impact.unit === "µg/m³" && (action.impact.value ?? 0) > 0,
      ),
    ).toBe(false);
    expect(
      plan.actions.some(
        (action) => action.id === "flag-all-feasible-hours-poor",
      ),
    ).toBe(false);
    expect(
      plan.actions.find((action) => action.category === "swap")?.impact.value,
    ).toBe(3);
  });
});

describe("boundary plans", () => {
  const grocery = routine({
    id: "groceries",
    label: "Groceries",
    fixed: false,
    originalStart: "2026-11-29T10:00",
    windowStart: "2026-11-29T08:00",
    windowEnd: "2026-11-29T14:00",
  });

  it("keeps the original start when the weighted forecast ties", () => {
    const plan = buildPlan(
      family([grocery]),
      day(() => 90),
    );
    const action = plan.actions.find((item) => item.id === "routine-groceries");
    expect(action?.proposedStart).toBe("2026-11-29T10:00");
    expect(action?.reasons[0]?.id).toBe("tie-keeps-original");
    expect(action?.impact.value).toBeUndefined();
  });

  it("chooses the earlier hour when two better hours tie with each other", () => {
    const plan = buildPlan(
      family([grocery]),
      day((hour) => (hour === 11 || hour === 13 ? 60 : 90)),
    );
    const action = plan.actions.find((item) => item.id === "routine-groceries");
    expect(action?.proposedStart).toBe("2026-11-29T11:00");
    expect(action?.impact.value).toBe(30);
  });

  it("uses a zero concentration and suppresses a null hour", () => {
    const zero = buildPlan(
      family([grocery]),
      day((hour) => (hour === 13 ? 0 : hour === 10 ? 40 : 80)),
    );
    expect(
      zero.actions.find((action) => action.id === "routine-groceries")?.impact
        .value,
    ).toBe(40);

    const missing = buildPlan(
      family([grocery]),
      day((hour) => (hour === 13 ? null : 90)),
    );
    const action = missing.actions.find(
      (item) => item.id === "routine-groceries",
    );
    expect(action?.proposedStart).toBe("2026-11-29T10:00");
    expect(action?.impact.value).toBeUndefined();
    expect(action?.impact.description).not.toMatch(/\d+(\.\d+)?\s*µg/);
    expect(
      missing.actions.some(
        (item) => item.id === "flag-all-feasible-hours-poor",
      ),
    ).toBe(false);
  });

  it("suppresses the comparison when the original partial hour is missing", () => {
    const partial = routine({
      id: "groceries",
      label: "Groceries",
      fixed: false,
      originalStart: "2026-11-29T10:50",
      windowStart: "2026-11-29T10:00",
      windowEnd: "2026-11-29T14:00",
      durationMinutes: 30,
    });
    const complete = buildPlan(
      family([partial]),
      forecast([
        ["2026-11-29T10:00", 100, 80],
        ["2026-11-29T11:00", 40, 80],
        ["2026-11-29T12:00", 90, 80],
        ["2026-11-29T13:00", 30, 80],
      ]),
    );
    expect(
      complete.actions.find((action) => action.id === "routine-groceries"),
    ).toMatchObject({
      proposedStart: "2026-11-29T13:00",
      impact: { value: 30, unit: "µg/m³" },
    });

    const gap = buildPlan(
      family([partial]),
      forecast([
        ["2026-11-29T10:00", 100, 80],
        ["2026-11-29T11:00", null, 80],
        ["2026-11-29T13:00", 30, 80],
      ]),
    );
    const action = gap.actions.find((item) => item.id === "routine-groceries");
    expect(action?.proposedStart).toBe("2026-11-29T10:50");
    expect(action?.reasons[0]?.id).toBe("incomplete-comparison");
    expect(action?.impact.value).toBeUndefined();
    expect(action?.impact.description).not.toMatch(/\d+(\.\d+)?\s*µg/);
  });

  it("does not place a flexible errand on top of a fixed commitment", () => {
    const pickup = routine({
      id: "pickup",
      label: "School pickup",
      fixed: true,
      originalStart: "2026-11-29T13:00",
      windowStart: "2026-11-29T13:00",
      windowEnd: "2026-11-29T13:20",
    });
    const plan = buildPlan(
      family([pickup, grocery]),
      day(
        (hour) => (hour === 13 ? 10 : hour === 12 ? 78 : 90),
        () => 80,
      ),
    );
    expect(
      plan.actions.find((action) => action.id === "routine-pickup")
        ?.proposedStart,
    ).toBe("2026-11-29T13:00");
    expect(
      plan.actions.find((action) => action.id === "routine-groceries")
        ?.proposedStart,
    ).toBe("2026-11-29T12:00");
    expect(
      plan.actions.find((action) => action.id === "routine-groceries")?.impact
        .value,
    ).toBe(12);
  });

  it("keeps both fixed commitments when they overlap", () => {
    const plan = buildPlan(
      family([
        routine({
          id: "clinic",
          label: "Clinic",
          fixed: true,
          originalStart: "2026-11-29T14:00",
          windowStart: "2026-11-29T14:00",
          windowEnd: "2026-11-29T14:40",
          durationMinutes: 40,
        }),
        routine({
          id: "pickup",
          label: "School pickup",
          fixed: true,
          originalStart: "2026-11-29T14:20",
          windowStart: "2026-11-29T14:20",
          windowEnd: "2026-11-29T15:00",
          durationMinutes: 40,
        }),
      ]),
      day(() => 40),
    );
    expect(
      plan.actions.find((action) => action.id === "routine-clinic")
        ?.proposedStart,
    ).toBe("2026-11-29T14:00");
    expect(
      plan.actions.find((action) => action.id === "routine-pickup")
        ?.proposedStart,
    ).toBe("2026-11-29T14:20");
  });

  it("compares a window that crosses local midnight", () => {
    const late = routine({
      id: "late",
      label: "Late errand",
      fixed: false,
      originalStart: "2026-11-29T23:40",
      windowStart: "2026-11-29T23:00",
      windowEnd: "2026-11-30T01:20",
      durationMinutes: 40,
    });
    const plan = buildPlan(
      family([late]),
      forecast([
        ["2026-11-29T23:00", 80, 80],
        ["2026-11-30T00:00", 20, 80],
        ["2026-11-30T01:00", 100, 80],
      ]),
    );
    const action = plan.actions.find((item) => item.id === "routine-late");
    expect(action?.proposedStart).toBe("2026-11-30T00:00");
    expect(action?.impact.value).toBe(30);
  });

  it("withholds hour-specific guidance for a stale, unavailable, or mismatched forecast", () => {
    const input = family([grocery], {
      transport: ["car"],
      baselineDrivingKm: 8,
      revisedDrivingKm: 5,
    });
    const rows: Array<[string, number | null, number | null]> = [
      ["2026-11-29T10:00", 90, 160],
      ["2026-11-29T13:00", 60, 160],
    ];
    for (const patch of [
      { freshness: "stale" as const },
      { freshness: "unavailable" as const, hours: [] },
      { city: "kolkata" as const },
    ]) {
      const plan = buildPlan(input, forecast(rows, patch));
      expect(
        plan.actions.some(
          (action) =>
            action.impact.unit === "µg/m³" && (action.impact.value ?? 0) > 0,
        ),
      ).toBe(false);
      expect(
        plan.actions.some(
          (action) => action.id === "flag-all-feasible-hours-poor",
        ),
      ).toBe(false);
      expect(plan.actions.some((action) => action.category === "indoor")).toBe(
        true,
      );
    }
    const stale = buildPlan(input, forecast(rows, { freshness: "stale" }));
    expect(
      stale.actions.find((action) => action.category === "swap")?.impact.value,
    ).toBe(3);
    expect(
      stale.actions.find((action) => action.id === "routine-groceries")
        ?.reasons[0]?.id,
    ).toBe("forecast-stale");
  });

  it("does not invent an AQI category from high hourly PM2.5 alone", () => {
    const plan = buildPlan(
      family([grocery]),
      day(
        (hour) => 400,
        () => null,
      ),
    );
    expect(
      plan.actions.some(
        (action) => action.id === "flag-all-feasible-hours-poor",
      ),
    ).toBe(false);
    expect(
      plan.actions.find((action) => action.id === "routine-groceries")?.impact
        .unit,
    ).toBeUndefined();
  });

  it("offers postponement when the original time is blocked and no open hour has data", () => {
    const pickup = routine({
      id: "pickup",
      label: "School pickup",
      fixed: true,
      originalStart: "2026-11-29T10:00",
      windowStart: "2026-11-29T10:00",
      windowEnd: "2026-11-29T10:20",
    });
    const blocked = routine({
      id: "groceries",
      label: "Groceries",
      fixed: false,
      originalStart: "2026-11-29T10:00",
      windowStart: "2026-11-29T10:00",
      windowEnd: "2026-11-29T10:20",
    });
    const plan = buildPlan(
      family([pickup, blocked]),
      day(
        () => null,
        () => 180,
      ),
    );
    const action = plan.actions.find((item) => item.id === "routine-groceries");
    expect(action?.proposedStart).toBeUndefined();
    expect(action?.reasons[0]?.id).toBe("postpone-or-indoor");
    expect(
      plan.actions.find((item) => item.id === "routine-pickup")?.proposedStart,
    ).toBe("2026-11-29T10:00");
  });

  it("does not recommend a transport mode the user does not have", () => {
    const plan = buildPlan(
      family([grocery], {
        transport: ["walk"],
        baselineDrivingKm: 8,
        revisedDrivingKm: 5,
      }),
      day(
        () => 40,
        () => 145,
      ),
    );
    expect(plan.actions.some((action) => action.category === "swap")).toBe(
      false,
    );
    expect(
      plan.actions.some((action) => action.id === "indoor-use-purifier"),
    ).toBe(false);
  });

  it("returns the same plan for the same input", () => {
    const first = buildPlan(delhiSampleInput, delhiSampleForecast);
    const second = buildPlan(delhiSampleInput, delhiSampleForecast);
    expect(second).toEqual(first);
  });

  it("gives every action a stable id, a known reason, and a source link", () => {
    const plan = buildPlan(delhiSampleInput, delhiSampleForecast);
    const ids = plan.actions.map((action) => action.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const action of plan.actions) {
      expect(
        action.reasons.some((reason) => reason.id === action.selectedReasonId),
      ).toBe(true);
      for (const reason of action.reasons)
        expect(reason.id in DECISION_TABLE).toBe(true);
      expect(
        action.sources.every((source) => source.url.startsWith("https://")),
      ).toBe(true);
    }
  });
});

describe("domain purity", () => {
  it("does not read the clock, the network, or an API key", () => {
    const dir = join(process.cwd(), "src", "domain");
    const source = readdirSync(dir)
      .filter(
        (name) =>
          name.endsWith(".ts") &&
          !name.endsWith(".test.ts") &&
          name !== "types.ts",
      )
      .map((name) => readFileSync(join(dir, name), "utf8"))
      .join("\n");
    expect(source).not.toMatch(
      /\bDate\b|fetch\(|Math\.random|process\.env|localStorage/,
    );
  });
});
