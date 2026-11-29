import React from "react";
import styles from "@/app/bigchill.module.css";
import type { Forecast } from "@/src/domain/types";
import {
  formatCityName,
  formatRetrievedAt,
  formatTime,
  getUsAqiCategory,
  getUsAqiSeverity,
  type AqiSeverity,
} from "./aqi";

const SEVERITY_CLASS: Record<AqiSeverity, string> = {
  good: styles.aqiGood ?? "",
  moderate: styles.aqiModerate ?? "",
  sensitive: styles.aqiSensitive ?? "",
  unhealthy: styles.aqiUnhealthy ?? "",
  veryUnhealthy: styles.aqiVeryUnhealthy ?? "",
  hazardous: styles.aqiHazardous ?? "",
  unavailable: styles.aqiUnavailable ?? "",
};

export function ForecastTable({ forecast }: { forecast: Forecast | null }) {
  if (!forecast) return null;

  return (
    <section className={styles.card} aria-labelledby="forecast-heading">
      <h2 id="forecast-heading" className={styles.sectionHeading}>
        Hourly outdoor forecast · {formatCityName(forecast.city)}
      </h2>

      <p className={`${styles.subtitle} ${styles.gapAfter}`}>
        Timezone: {forecast.timezone} · Source: {forecast.attribution} ·
        Retrieved: {formatRetrievedAt(forecast.retrievedAt)}. Values are modeled
        regional outdoor conditions; US AQI is shown explicitly alongside PM2.5
        (µg/m³).
      </p>

      {forecast.hours.length === 0 ? (
        <p className={styles.reasonText}>
          No hourly forecast rows are currently available.
        </p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Time ({forecast.timezone})</th>
                <th scope="col">PM2.5 (µg/m³)</th>
                <th scope="col">US AQI</th>
                <th scope="col">US AQI Category</th>
              </tr>
            </thead>
            <tbody>
              {forecast.hours.map((hour) => {
                const severity = getUsAqiSeverity(hour.usAqi);
                const category = getUsAqiCategory(hour.usAqi);
                return (
                  <tr key={hour.time}>
                    <td>{formatTime(hour.time)}</td>
                    <td>
                      {hour.pm25 !== null
                        ? `${hour.pm25} µg/m³`
                        : "Unavailable"}
                    </td>
                    <td>
                      {hour.usAqi !== null
                        ? `${hour.usAqi} US AQI`
                        : "Unavailable"}
                    </td>
                    <td>
                      <span
                        className={`${styles.aqiBadge} ${SEVERITY_CLASS[severity]}`}
                      >
                        {category}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
