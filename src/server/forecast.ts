import { z } from "zod";
import type { City, Forecast } from "../domain/types";

const coordinates: Record<City, readonly [number, number]> = {
  delhi: [28.61, 77.21],
  kolkata: [22.57, 88.36],
  bengaluru: [12.97, 77.59],
};
const hourly = z
  .object({
    time: z
      .array(z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:00$/))
      .min(1)
      .max(72),
    pm2_5: z.array(z.number().nonnegative().nullable()).max(72),
    us_aqi: z.array(z.number().nonnegative().nullable()).max(72),
  })
  .refine(
    (h) =>
      h.time.length === h.pm2_5.length &&
      h.time.length === h.us_aqi.length &&
      h.time.every((t, i) => {
        const previous = h.time[i - 1];
        return i === 0 || (previous !== undefined && t > previous);
      }),
  );

export function createForecastService(fetcher = fetch, now = Date.now) {
  const cache = new Map<City, Forecast>();
  const pending = new Map<City, Promise<Forecast>>();
  async function refresh(city: City, previous?: Forecast): Promise<Forecast> {
    const base: Forecast = {
      city,
      timezone: "Asia/Kolkata",
      provenance: "open-meteo",
      freshness: "unavailable",
      retrievedAt: null,
      attribution: "Open-Meteo · CAMS",
      hours: [],
    };
    try {
      const [latitude, longitude] = coordinates[city];
      const url = new URL(
        "https://air-quality-api.open-meteo.com/v1/air-quality",
      );
      url.search = new URLSearchParams({
        latitude: String(latitude),
        longitude: String(longitude),
        hourly: "pm2_5,us_aqi",
        timezone: base.timezone,
        forecast_days: "3",
      }).toString();
      const response = await fetcher(url, {
        signal: AbortSignal.timeout(4500),
        cache: "no-store",
      });
      if (!response.ok) throw new Error("upstream");
      const body = z.object({ hourly }).parse(await response.json());
      const h = body.hourly;
      const result: Forecast = {
        ...base,
        freshness: "fresh",
        retrievedAt: new Date(now()).toISOString(),
        hours: h.time.map((time, i) => ({
          time,
          pm25: h.pm2_5[i] ?? null,
          usAqi: h.us_aqi[i] ?? null,
        })),
      };
      cache.set(city, result);
      return result;
    } catch {
      if (
        previous?.retrievedAt &&
        now() - Date.parse(previous.retrievedAt) < 3600000
      )
        return { ...previous, freshness: "stale" };
      return base;
    }
  }
  return async (city: City) => {
    const previous = cache.get(city);
    if (
      previous?.retrievedAt &&
      now() - Date.parse(previous.retrievedAt) < 900000
    )
      return previous;
    const active = pending.get(city);
    if (active) return active;
    const task = refresh(city, previous).finally(() => pending.delete(city));
    pending.set(city, task);
    return task;
  };
}
export const getForecast = createForecastService();
