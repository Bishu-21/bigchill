import type { Forecast, ForecastHour } from "./types";
import { DECISION_TABLE } from "./decision-table";

/** Minute-weighted hourly PM2.5. A missing hour rejects the whole window. */
export const PARTIAL_HOUR = DECISION_TABLE["partial-hour"];

export interface HourIndex {
  pm25: Map<number, number>;
  usAqi: Map<number, number | null>;
}

export function indexHours(
  hours: readonly ForecastHour[],
  parse: (time: string) => number | null,
): HourIndex {
  const pm25 = new Map<number, number>();
  const usAqi = new Map<number, number | null>();
  for (const hour of hours) {
    const absolute = parse(hour.time);
    if (
      absolute === null ||
      absolute % 60 !== 0 ||
      pm25.has(absolute) ||
      usAqi.has(absolute)
    )
      continue;
    const pm = nonNegative(hour.pm25);
    if (pm !== null) pm25.set(absolute, pm);
    usAqi.set(absolute, nonNegative(hour.usAqi));
  }
  return { pm25, usAqi };
}

export function weightedPm25(
  start: number,
  durationMinutes: number,
  pm25: ReadonlyMap<number, number>,
): number | null {
  if (!Number.isInteger(durationMinutes) || durationMinutes <= 0) return null;
  let total = 0;
  for (let offset = 0; offset < durationMinutes; offset += 1) {
    const value = pm25.get(Math.floor((start + offset) / 60) * 60);
    if (value === undefined) return null;
    total += value;
  }
  return total / durationMinutes;
}

export function lowerBy(original: number, proposed: number): number {
  return Math.round((original - proposed) * 10) / 10;
}

export function samePm(left: number, right: number): boolean {
  return Math.round(left * 10) === Math.round(right * 10);
}

export function formatNumber(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function forecastCityHours(
  forecast: Forecast,
  parse: (time: string) => number | null,
): HourIndex {
  return indexHours(forecast.hours, parse);
}

function nonNegative(value: number | null): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
    return null;
  return value;
}
