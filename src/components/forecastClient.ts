import { z } from "zod";
import {
  cities,
  type City,
  type Forecast,
  type PlanResponse,
} from "@/src/domain/types";

const forecastSchema = z.object({
  city: z.enum(cities),
  timezone: z.literal("Asia/Kolkata"),
  provenance: z.enum(["sample", "open-meteo"]),
  freshness: z.enum(["fresh", "stale", "unavailable"]),
  retrievedAt: z.string().nullable(),
  attribution: z.string(),
  hours: z.array(
    z.object({
      time: z.string(),
      pm25: z.number().nullable(),
      usAqi: z.number().nullable(),
    }),
  ),
});

const planResponseSchema = z.object({
  generation: z.enum(["ai", "rules"]),
  forecast: forecastSchema,
  plan: z.object({
    actions: z.array(
      z.object({
        id: z.string(),
        category: z.enum(["routine", "indoor", "swap"]),
        title: z.string(),
        originalStart: z.string().optional(),
        proposedStart: z.string().optional(),
        impact: z.object({
          description: z.string(),
          value: z.number().optional(),
          unit: z.enum(["µg/m³", "vehicle-km"]).optional(),
        }),
        reasons: z.array(z.object({ id: z.string(), text: z.string() })),
        selectedReasonId: z.string(),
        sources: z.array(z.object({ title: z.string(), url: z.string() })),
      }),
    ),
  }),
});

export function parsePlanResponse(value: unknown): PlanResponse {
  return planResponseSchema.parse(value);
}

export function unavailableForecast(city: City): Forecast {
  return {
    city,
    timezone: "Asia/Kolkata",
    provenance: "open-meteo",
    freshness: "unavailable",
    retrievedAt: null,
    attribution: "Open-Meteo Air Quality API",
    hours: [],
  };
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export async function fetchCityForecast(
  city: City,
  signal: AbortSignal,
): Promise<Forecast> {
  const response = await fetch(
    `/api/forecast?city=${encodeURIComponent(city)}`,
    { signal },
  );
  if (!response.ok) {
    throw new Error(`Forecast request failed (${response.status}).`);
  }
  return forecastSchema.parse(await response.json());
}
