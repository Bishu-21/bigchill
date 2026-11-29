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
import { useLocale } from "./locale";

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
  const { t } = useLocale();
  if (!forecast) return null;

  return (
    <section className={styles.card} aria-labelledby="forecast-heading">
      <h2 id="forecast-heading" className={styles.sectionHeading}>
        {t("forecastHeading")} · {formatCityName(forecast.city)}
      </h2>

      <p className={`${styles.subtitle} ${styles.gapAfter}`}>
        {forecast.timezone} · {t("source")} {forecast.attribution} ·{" "}
        {t("retrieved")} {formatRetrievedAt(forecast.retrievedAt)}.{" "}
        {t("forecastIntro")}
      </p>

      {forecast.hours.length === 0 ? (
        <p className={styles.reasonText}>{t("noHourlyRows")}</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">
                  {t("colTime")} ({forecast.timezone})
                </th>
                <th scope="col">{t("colPm")}</th>
                <th scope="col">{t("colAqi")}</th>
                <th scope="col">{t("colCategory")}</th>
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
                        : t("unavailable")}
                    </td>
                    <td>
                      {hour.usAqi !== null
                        ? `${hour.usAqi} US AQI`
                        : t("unavailable")}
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
