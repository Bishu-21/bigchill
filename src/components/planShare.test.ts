import { describe, expect, it } from "vitest";
import { buildPlan } from "../domain/build-plan";
import {
  delhiSampleForecast,
  delhiSampleInput,
} from "../fixtures/delhi-sample";
import {
  forecastStatusLabel,
  freshnessLabel,
  generationLabel,
  groupShareText,
} from "./planShare";
import { outlookHours } from "./outlookHours";

describe("plan presentation", () => {
  const plan = buildPlan(delhiSampleInput, delhiSampleForecast);

  it("names the sample forecast and a rules plan", () => {
    expect(forecastStatusLabel(delhiSampleForecast, "Delhi")).toBe(
      "Sample day (Delhi fixture)",
    );
    expect(freshnessLabel("stale")).toBe("Stale");
    expect(generationLabel("rules")).toBe("Rules-based plan");
    expect(generationLabel("ai")).toBe("AI-assisted plan");
  });

  it("copies each action impact once", () => {
    const text = groupShareText(
      delhiSampleForecast,
      plan,
      "Delhi",
      "Regional hourly forecast.",
    );
    expect(text).toContain("Delhi · Illustrative Delhi sample day");
    expect(text).toContain("30 µg/m³");
    expect(text).toContain("3 vehicle-km");
    expect(text.split("30 µg/m³").length - 1).toBe(1);
  });

  it("pairs the original grocery hour with the proposed hour", () => {
    const hours = outlookHours(delhiSampleForecast, plan);
    expect(hours.current?.time).toBe("2026-11-29T10:00");
    expect(hours.current?.pm25).toBe(90);
    expect(hours.proposed?.time).toBe("2026-11-29T13:00");
    expect(hours.proposed?.pm25).toBe(60);
  });
});
