import React from "react";
import styles from "@/app/bigchill.module.css";
import type { Forecast, Plan } from "@/src/domain/types";
import {
  formatCityName,
  formatRetrievedAt,
  formatTime,
  getUsAqiCategory,
} from "./aqi";

interface SchoolAdvisoryPrintProps {
  forecast: Forecast | null;
  plan: Plan | null;
  onClose: () => void;
}

export function SchoolAdvisoryPrint({
  forecast,
  plan,
  onClose,
}: SchoolAdvisoryPrintProps) {
  const validHours = (forecast?.hours ?? []).filter((h) => h.pm25 !== null);
  const lowestHour =
    validHours.length > 0
      ? validHours.reduce((best, cur) =>
          (cur.pm25 ?? Infinity) < (best.pm25 ?? Infinity) ? cur : best,
        )
      : null;
  const peakHour =
    validHours.length > 0
      ? validHours.reduce((worst, cur) =>
          (cur.pm25 ?? -1) > (worst.pm25 ?? -1) ? cur : worst,
        )
      : null;

  const indoorActions = (plan?.actions ?? []).filter(
    (a) => a.category === "indoor",
  );

  return (
    <section className={styles.card} aria-labelledby="school-advisory-heading">
      <div
        className={`${styles.actionsBar} ${styles.noPrint} ${styles.gapAfterLoose}`}
      >
        <button
          type="button"
          className={styles.buttonPrimary}
          onClick={() => window.print()}
        >
          Print advisory
        </button>
        <button
          type="button"
          className={styles.buttonSecondary}
          onClick={onClose}
        >
          Back to planner
        </button>
      </div>

      <h2 id="school-advisory-heading" className={styles.sectionHeading}>
        School Air Quality Advisory ·{" "}
        {forecast ? formatCityName(forecast.city) : "City"}
      </h2>

      <p className={`${styles.subtitle} ${styles.gapAfter}`}>
        Community &amp; school notice (household details excluded). Timezone:{" "}
        {forecast?.timezone ?? "Asia/Kolkata"} · Source:{" "}
        {forecast?.attribution ?? "Not available"} · Retrieved:{" "}
        {formatRetrievedAt(forecast?.retrievedAt ?? null)}.
      </p>

      <div className={styles.routineList}>
        <div className={styles.actionCard}>
          <h3 className={styles.actionTitle}>
            Outdoor activity &amp; dismissal guidance
          </h3>
          <p className={styles.reasonText}>
            Keep scheduled school dismissal times intact so families can plan
            pickup reliably.
            {lowestHour && peakHour
              ? ` Within the available forecast window, lowest modeled PM2.5 is at ${formatTime(lowestHour.time)} (${lowestHour.pm25} µg/m³, ${lowestHour.usAqi ?? "—"} US AQI — ${getUsAqiCategory(lowestHour.usAqi)}), while peak modeled PM2.5 is at ${formatTime(peakHour.time)} (${peakHour.pm25} µg/m³). Prefer indoor alternatives when all available hours are elevated.`
              : " Forecast data is currently unavailable; prefer indoor assemblies and physical education until updated readings are available."}
          </p>
        </div>

        <div className={styles.actionCard}>
          <h3 className={styles.actionTitle}>Recommended indoor precautions</h3>
          {indoorActions.length > 0 ? (
            <ul className={styles.sourceList}>
              {indoorActions.map((action) => (
                <li key={action.id}>
                  <strong>{action.title}:</strong> {action.impact.description}
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.reasonText}>
              Keep classroom windows closed during peak outdoor PM2.5 hours, use
              wet mopping instead of dry sweeping, and avoid strenuous outdoor
              exertion.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
