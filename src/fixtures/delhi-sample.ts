import type { Forecast, PlanInput } from "../domain/types";

const at = (hour: number) =>
  "2026-11-29T" + String(hour).padStart(2, "0") + ":00";
export const delhiSampleInput: PlanInput = {
  city: "delhi",
  audience: "family",
  budgetInr: 0,
  equipment: [],
  transport: ["car"],
  baselineDrivingKm: 8,
  revisedDrivingKm: 5,
  routines: [
    {
      id: "pickup",
      label: "School pickup",
      originalStart: at(14),
      windowStart: at(14),
      windowEnd: "2026-11-29T14:20",
      durationMinutes: 20,
      fixed: true,
    },
    {
      id: "groceries",
      label: "Groceries",
      originalStart: at(10),
      windowStart: at(10),
      windowEnd: "2026-11-29T13:20",
      durationMinutes: 20,
      fixed: false,
    },
  ],
};
export const delhiSampleForecast: Forecast = {
  city: "delhi",
  timezone: "Asia/Kolkata",
  provenance: "sample",
  freshness: "fresh",
  retrievedAt: "2026-11-29T03:30:00Z",
  attribution: "Illustrative Delhi sample day",
  hours: [90, 85, 78, 60, 88].map((pm25, i) => ({
    time: at(10 + i),
    pm25,
    usAqi: 145,
  })),
};
