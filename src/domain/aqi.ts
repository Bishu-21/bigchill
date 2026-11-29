/**
 * US AQI categories from AirNow. 101 is Unhealthy for Sensitive Groups.
 * Hourly PM2.5 is not converted into this index. 0 is a real value. null is missing.
 */
export const SENSITIVE_US_AQI = 101;

export const POOR_CATEGORY = {
  index: "US AQI",
  category: "Unhealthy for Sensitive Groups",
  minUsAqi: SENSITIVE_US_AQI,
  sourceUrl: "https://www.airnow.gov/aqi/aqi-basics/",
} as const;

export function usAqiCategory(aqi: number): string | null {
  if (!Number.isFinite(aqi) || aqi < 0) return null;
  if (aqi <= 50) return "Good";
  if (aqi <= 100) return "Moderate";
  if (aqi <= 150) return "Unhealthy for Sensitive Groups";
  if (aqi <= 200) return "Unhealthy";
  if (aqi <= 300) return "Very Unhealthy";
  return "Hazardous";
}

export function allFeasibleHoursPoor(
  usable: boolean,
  hourStarts: readonly number[],
  usAqi: ReadonlyMap<number, number | null>,
): boolean {
  if (!usable || hourStarts.length === 0) return false;
  const unique = [...new Set(hourStarts)];
  return unique.every((hour) => {
    const aqi = usAqi.get(hour);
    return typeof aqi === "number" && aqi >= SENSITIVE_US_AQI;
  });
}

/** AirNow allows walking or cycling for short trips when the index is below 100. */
export function activeTravelAllowed(
  usable: boolean,
  hourStarts: readonly number[],
  usAqi: ReadonlyMap<number, number | null>,
): boolean {
  if (!usable || hourStarts.length === 0) return false;
  return [...new Set(hourStarts)].every((hour) => {
    const aqi = usAqi.get(hour);
    return typeof aqi === "number" && aqi < 100;
  });
}

export function declaresOutdoorSafe(text: string): boolean {
  const stripped = text.replace(
    /not a statement that outdoor activity is safe/gi,
    "",
  );
  return (
    /\bsafe to\b/i.test(stripped) ||
    /\bactivity is safe\b/i.test(stripped) ||
    /\bit is safe\b/i.test(stripped)
  );
}
