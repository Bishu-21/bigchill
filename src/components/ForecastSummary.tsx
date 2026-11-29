import styles from "@/app/bigchill.module.css";
import type { Forecast, Plan } from "@/src/domain/types";
import { formatCityName, formatTime, getUsAqiCategory } from "./aqi";
import { useLocale } from "./locale";
import { outlookHours } from "./outlookHours";

export function ForecastSummary({
  forecast,
  plan,
}: {
  forecast: Forecast | null;
  plan: Plan | null;
}) {
  const { t } = useLocale();
  if (!forecast) return null;

  const { current, proposed } = outlookHours(forecast, plan);

  const status = {
    fresh: t("freshStatus"),
    stale: t("staleStatus"),
    unavailable: t("unavailableStatus"),
  }[forecast.freshness];

  return (
    <section
      className={styles.forecastSummary}
      aria-labelledby="forecast-summary"
    >
      <div>
        <p className={styles.forecastStatus}>{status}</p>
        <h2 id="forecast-summary">
          {formatCityName(forecast.city)} {t("outlookWord")}
        </h2>
        <p>
          {current
            ? `${t("nowHour")} · ${current.time.slice(0, 10)} · ${formatTime(current.time)} IST`
            : forecast.timezone}
        </p>
        <p>{forecast.attribution}</p>
        <p>{t("cityFact")}</p>
      </div>
      <dl className={styles.forecastMetrics}>
        <div>
          <dt>{t("outdoorPm")}</dt>
          <dd>
            {current?.pm25 ?? t("unavailable")}
            {current?.pm25 != null && <small> µg/m³</small>}
          </dd>
        </div>
        <div>
          <dt>US AQI</dt>
          <dd>{current?.usAqi ?? t("unavailable")}</dd>
          {current?.usAqi != null && (
            <dd className={styles.forecastCategory}>
              {getUsAqiCategory(current.usAqi)}
            </dd>
          )}
        </div>
        {proposed && (
          <div>
            <dt>
              {t("proposedHour")} · {formatTime(proposed.time)}
            </dt>
            <dd>
              {proposed.pm25 ?? t("unavailable")}
              {proposed.pm25 != null && <small> µg/m³</small>}
            </dd>
            {proposed.usAqi != null && (
              <dd className={styles.forecastCategory}>
                US AQI {proposed.usAqi} · {getUsAqiCategory(proposed.usAqi)}
              </dd>
            )}
          </div>
        )}
      </dl>
    </section>
  );
}
