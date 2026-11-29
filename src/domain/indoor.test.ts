import { describe, expect, it } from "vitest";
import { selectIndoorActions } from "./indoor";
import type { PlanInput } from "./types";

function input(patch: Partial<PlanInput> = {}): PlanInput {
  return {
    city: "delhi",
    audience: "family",
    budgetInr: 0,
    equipment: [],
    transport: [],
    routines: [],
    ...patch,
  };
}

describe("indoor selection", () => {
  it("uses the zero-cost step when the budget is zero and equipment is absent", () => {
    const actions = selectIndoorActions(input());
    expect(actions.map((action) => action.id)).toEqual([
      "indoor-close-windows",
      "indoor-avoid-smoke",
    ]);
    expect(actions[0]?.impact.unit).toBeUndefined();
    expect(actions[0]?.impact.description).not.toMatch(/\d+(\.\d+)?\s*µg/);
    expect(actions[0]?.reasons[0]?.text).toMatch(/0 INR/);
  });

  it("does not treat a positive budget as zero and still keeps a zero-cost step", () => {
    const actions = selectIndoorActions(input({ budgetInr: 2500 }));
    expect(actions.map((action) => action.id)).toEqual([
      "indoor-close-windows",
      "indoor-avoid-smoke",
      "indoor-consider-purifier",
    ]);
    expect(actions[0]?.reasons[0]?.text).not.toMatch(/budget is 0 INR/);
  });

  it("matches a purifier the household already has even when the budget is zero", () => {
    const actions = selectIndoorActions(
      input({ equipment: ["purifier"], budgetInr: 0 }),
    );
    expect(actions.map((action) => action.id)).toEqual([
      "indoor-use-purifier",
      "indoor-avoid-smoke",
    ]);
  });

  it("uses an exhaust fan only when it is listed and a purifier is not", () => {
    expect(
      selectIndoorActions(input({ equipment: ["exhaust-fan"] }))[0]?.id,
    ).toBe("indoor-use-exhaust");
    expect(
      selectIndoorActions(input({ equipment: ["purifier", "exhaust-fan"] }))[0]
        ?.id,
    ).toBe("indoor-use-purifier");
  });

  it("gives a school a zero-cost indoor step without household equipment", () => {
    const action = selectIndoorActions(input({ audience: "school" }))[0];
    expect(action?.id).toBe("indoor-school-indoors");
    expect(
      action?.sources.some((source) => source.url.startsWith("https://")),
    ).toBe(true);
  });
});
