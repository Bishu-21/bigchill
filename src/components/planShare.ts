import type { Forecast, Plan } from "@/src/domain/types";

export function groupShareText(
  forecast: Forecast,
  plan: Plan,
  cityName: string,
  cityFact: string,
): string {
  return [
    `${cityName} · ${forecast.attribution}`,
    cityFact,
    ...plan.actions.map(
      (action) => `${action.title}. ${action.impact.description}`,
    ),
  ].join("\n");
}

export function forecastStatusLabel(
  forecast: Forecast,
  cityName: string,
): string {
  if (forecast.provenance === "sample") return "Sample day (Delhi fixture)";
  return `Live Open-Meteo (${cityName})`;
}

export function freshnessLabel(freshness: Forecast["freshness"]): string {
  if (freshness === "fresh") return "Fresh";
  if (freshness === "stale") return "Stale";
  return "Unavailable";
}

export function generationLabel(generation: "ai" | "rules" | null): string {
  return generation === "ai" ? "AI-assisted plan" : "Rules-based plan";
}
