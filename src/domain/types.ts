export const cities = ["delhi", "kolkata", "bengaluru"] as const;
export type City = (typeof cities)[number];
/** Asia/Kolkata local wall-clock time, YYYY-MM-DDTHH:mm. Windows end exclusively. */
export type LocalTime = string;
export interface Routine {
  id: string;
  label: string;
  originalStart: LocalTime;
  windowStart: LocalTime;
  windowEnd: LocalTime;
  durationMinutes: number;
  fixed: boolean;
}
export interface PlanInput {
  city: City;
  audience: "family" | "school";
  routines: Routine[];
  budgetInr: number;
  equipment: ("purifier" | "exhaust-fan")[];
  transport: ("walk" | "cycle" | "car" | "bus" | "metro")[];
  baselineDrivingKm?: number;
  revisedDrivingKm?: number;
}
export interface ForecastHour {
  time: LocalTime;
  pm25: number | null;
  usAqi: number | null;
}
export interface Forecast {
  city: City;
  timezone: "Asia/Kolkata";
  provenance: "sample" | "open-meteo";
  freshness: "fresh" | "stale" | "unavailable";
  retrievedAt: string | null;
  attribution: string;
  hours: ForecastHour[];
}
export interface Action {
  id: string;
  category: "routine" | "indoor" | "swap";
  title: string;
  originalStart?: LocalTime;
  proposedStart?: LocalTime;
  impact: {
    description: string;
    value?: number;
    unit?: "µg/m³" | "vehicle-km";
  };
  reasons: { id: string; text: string }[];
  selectedReasonId: string;
  sources: { title: string; url: string }[];
}
export interface Plan {
  actions: Action[];
}
export interface PlanResponse {
  forecast: Forecast;
  plan: Plan;
  generation: "ai" | "rules";
}
