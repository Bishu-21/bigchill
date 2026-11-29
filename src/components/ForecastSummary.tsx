import styles from "@/app/bigchill.module.css";
import type { Forecast } from "@/src/domain/types";
import { formatCityName, formatTime, getUsAqiCategory } from "./aqi";

export function ForecastSummary({ forecast }: { forecast: Forecast | null }) {
  if (!forecast) return null;

  const hour = forecast.hours[0];
  const status =
    forecast.provenance === "sample"
      ? "Illustrative sample"
      : {
          fresh: "Fresh forecast",
          stale: "Stale forecast",
          unavailable: "Forecast unavailable",
        }[forecast.freshness];

  return (
    <section
      className={styles.forecastSummary}
      aria-labelledby="forecast-summary"
    >
      <div>
        <p className={styles.forecastStatus}>{status}</p>
        <h2 id="forecast-summary">{formatCityName(forecast.city)} outlook</h2>
        <p>
          {hour
            ? `First forecast hour · ${hour.time.slice(0, 10)} · ${formatTime(hour.time)} IST`
            : forecast.timezone}
        </p>
        <p>{forecast.attribution}</p>
      </div>
      <dl className={styles.forecastMetrics}>
        <div>
          <dt>Outdoor PM2.5</dt>
          <dd>
            {hour?.pm25 ?? "Unavailable"}
            {hour?.pm25 != null && <small> µg/m³</small>}
          </dd>
        </div>
        <div>
          <dt>US AQI</dt>
          <dd>{hour?.usAqi ?? "Unavailable"}</dd>
          {hour?.usAqi != null && (
            <dd className={styles.forecastCategory}>
              {getUsAqiCategory(hour.usAqi)}
            </dd>
          )}
        </div>
      </dl>
    </section>
  );
}
