import type { City, LocalTime, PlanInput } from "@/src/domain/types";
import { delhiSampleInput } from "@/src/fixtures/delhi-sample";

export type AqiSeverity =
  | "good"
  | "moderate"
  | "sensitive"
  | "unhealthy"
  | "veryUnhealthy"
  | "hazardous"
  | "unavailable";

export function getUsAqiCategory(aqi: number | null): string {
  if (aqi === null || Number.isNaN(aqi)) return "Unavailable";
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive Groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}

export function getUsAqiSeverity(aqi: number | null): AqiSeverity {
  if (aqi === null || Number.isNaN(aqi)) return "unavailable";
  if (aqi <= 50) return "good";
  if (aqi <= 100) return "moderate";
  if (aqi <= 150) return "sensitive";
  if (aqi <= 200) return "unhealthy";
  if (aqi <= 300) return "veryUnhealthy";
  return "hazardous";
}

export function formatTime(time?: LocalTime): string {
  if (!time) return "—";
  const idx = time.indexOf("T");
  return idx >= 0 ? time.slice(idx + 1, idx + 6) : time;
}

export function formatCityName(city: City): string {
  if (city === "delhi") return "Delhi";
  if (city === "kolkata") return "Kolkata";
  return "Bengaluru";
}

export function formatRetrievedAt(retrievedAt: string | null): string {
  if (!retrievedAt) return "Not retrieved";
  const date = new Date(retrievedAt);
  if (Number.isNaN(date.getTime())) return retrievedAt;
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function cloneInput(input: PlanInput): PlanInput {
  return {
    ...input,
    equipment: [...input.equipment],
    transport: [...input.transport],
    routines: input.routines.map((r) => ({ ...r })),
  };
}

export function buildPresetInput(
  city: City,
  audience: "family" | "school",
): PlanInput {
  if (audience === "school") {
    return {
      city,
      audience: "school",
      budgetInr: 0,
      equipment: [],
      transport: ["bus", "walk"],
      routines: [
        {
          id: "dismissal",
          label: "School dismissal",
          originalStart: "2026-11-29T14:00",
          windowStart: "2026-11-29T14:00",
          windowEnd: "2026-11-29T14:20",
          durationMinutes: 20,
          fixed: true,
        },
        {
          id: "outdoor-activity",
          label: "Outdoor PE / assembly",
          originalStart: "2026-11-29T10:00",
          windowStart: "2026-11-29T10:00",
          windowEnd: "2026-11-29T13:20",
          durationMinutes: 20,
          fixed: false,
        },
      ],
    };
  }

  const base = cloneInput(delhiSampleInput);
  base.city = city;
  return base;
}
