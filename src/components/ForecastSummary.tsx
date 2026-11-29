import styles from "@/app/bigchill.module.css";
import type { Forecast, Plan } from "@/src/domain/types";
import { formatCityName, formatTime, getUsAqiCategory } from "./aqi";
import { useLocale } from "./locale";

function hourAt(forecast: Forecast, stamp?: string) {
  if (!stamp) return undefined;
  const key = stamp.slice(0, 13);
  return forecast.hours.find((hour) => hour.time.slice(0, 13) === key);
}

export function ForecastSummary({
  forecast,
  plan,
}: {
  forecast: Forecast | null;
  plan: Plan | null;
}) {
  const { t } = useLocale();
  if (!forecast) return null;

  const move = plan?.actions.find(
    (action) =>
      action.category === "routine" &&
      action.originalStart &&
      action.proposedStart &&
      action.originalStart !== action.proposedStart,
  );
  const current = hourAt(forecast, move?.originalStart) ?? forecast.hours[0];
  const proposed = hourAt(forecast, move?.proposedStart);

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
          {current
            ? `${t("nowHour")} · ${current.time.slice(0, 10)} · ${formatTime(current.time)} IST`
            : forecast.timezone}
        </p>
        <p>{forecast.attribution}</p>
        <p>{t("cityFact")}</p>
      </div>
      <dl className={styles.forecastMetrics}>
        <div>
          <dt>Outdoor PM2.5</dt>
          <dd>
            {current?.pm25 ?? "Unavailable"}
            {current?.pm25 != null && <small> µg/m³</small>}
          </dd>
        </div>
        <div>
          <dt>US AQI</dt>
          <dd>{current?.usAqi ?? "Unavailable"}</dd>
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
              {proposed.pm25 ?? "Unavailable"}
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
