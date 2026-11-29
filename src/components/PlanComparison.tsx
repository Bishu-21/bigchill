import React from "react";
import styles from "@/app/bigchill.module.css";
import type { Action, Forecast, Plan, PlanInput } from "@/src/domain/types";
import { formatCityName, formatRetrievedAt, formatTime } from "./aqi";

interface PlanComparisonProps {
  forecast: Forecast | null;
  plan: Plan | null;
  generation: "ai" | "rules" | null;
  lastGeneratedInput: PlanInput | null;
  isDirty: boolean;
  isGenerating: boolean;
  onRegenerate: () => void;
}

function getReasonText(action: Action): string {
  const match = action.reasons.find((r) => r.id === action.selectedReasonId);
  return (
    match?.text ??
    action.reasons[0]?.text ??
    "Selected based on your current constraints."
  );
}

function ActionCard({ action }: { action: Action }) {
  const hasTimes = Boolean(action.originalStart || action.proposedStart);
  const orig = formatTime(action.originalStart);
  const prop = formatTime(action.proposedStart);
  const unchanged = hasTimes && orig === prop;

  return (
    <article className={styles.actionCard}>
      <h4 className={styles.actionTitle}>{action.title}</h4>

      {hasTimes && (
        <div className={styles.timeShift} aria-label="Schedule comparison">
          <span>Original: {orig}</span>
          <span aria-hidden="true">→</span>
          <span>{unchanged ? `Stays at ${prop}` : `Proposed: ${prop}`}</span>
        </div>
      )}

      <div className={styles.impactBox}>
        Direct impact: {action.impact.description}
        {action.impact.value != null &&
        action.impact.unit &&
        !action.impact.description.includes(String(action.impact.value))
          ? ` (${action.impact.value} ${action.impact.unit})`
          : ""}
      </div>

      <p className={styles.reasonText}>{getReasonText(action)}</p>

      {action.sources.length > 0 && (
        <ul className={styles.sourceList}>
          {action.sources.map((src) => (
            <li key={src.url}>
              <a href={src.url} target="_blank" rel="noreferrer">
                {src.title}
              </a>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

export function PlanComparison({
  forecast,
  plan,
  generation,
  lastGeneratedInput,
  isDirty,
  isGenerating,
  onRegenerate,
}: PlanComparisonProps) {
  if (!plan || !forecast) {
    return (
      <section
        className={styles.planPreview}
        aria-labelledby="plan-results-heading"
      >
        <header>
          <h2 id="plan-results-heading">Your plan starts here</h2>
          <p>
            Set your city and commitments, then generate a plan for your day.
          </p>
        </header>
        <ol className={styles.previewSteps}>
          <li>
            <strong>Low-emission daily routines</strong>
            <span>
              Compare outdoor PM2.5 for feasible times while keeping locked
              commitments.
            </span>
          </li>
          <li>
            <strong>Indoor air quality</strong>
            <span>
              Actions that fit the equipment you have and the budget you set,
              including a zero-cost option.
            </span>
          </li>
          <li>
            <strong>Sustainable alternatives</strong>
            <span>
              A travel swap that uses the modes this household can actually
              take, with vehicle-km only when both distances are entered.
            </span>
          </li>
        </ol>
        {isGenerating && <p role="status">Preparing your plan…</p>}
      </section>
    );
  }

  const routineActions = plan.actions.filter((a) => a.category === "routine");
  const indoorActions = plan.actions.filter((a) => a.category === "indoor");
  const swapActions = plan.actions.filter((a) => a.category === "swap");

  // Ensure fixed commitments from the last generated input remain visible even if omitted by a plan response.
  const missingFixedRoutines = (lastGeneratedInput?.routines ?? []).filter(
    (r) =>
      r.fixed &&
      !routineActions.some(
        (a) =>
          a.id.includes(r.id) ||
          a.title.toLowerCase().includes(r.label.toLowerCase()),
      ),
  );

  const forecastLabel =
    forecast.provenance === "sample"
      ? "Sample day (Delhi fixture)"
      : `Live Open-Meteo (${formatCityName(forecast.city)})`;

  const freshnessLabel =
    forecast.freshness === "fresh"
      ? "Fresh"
      : forecast.freshness === "stale"
        ? "Stale"
        : "Unavailable";

  const generationLabel =
    generation === "ai" ? "AI-assisted plan" : "Rules-based plan";

  return (
    <section className={styles.card} aria-labelledby="plan-results-heading">
      <h2 id="plan-results-heading" className={styles.sectionHeading}>
        Direct impact of these choices
      </h2>

      {isDirty && (
        <div className={`${styles.banner} ${styles.bannerWarn}`} role="status">
          <span>
            <strong>Out of date:</strong> Your inputs changed. Regenerate to
            update this plan.
          </span>
          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={onRegenerate}
            disabled={isGenerating}
          >
            {isGenerating ? "Regenerating..." : "Regenerate now"}
          </button>
        </div>
      )}

      <div
        className={styles.statusRow}
        aria-label="Forecast and generation status"
      >
        <span className={styles.statusPill}>
          Forecast: {forecastLabel} · {freshnessLabel}
        </span>
        <span className={styles.statusPill}>Plan: {generationLabel}</span>
        <span className={styles.statusPill}>Timezone: {forecast.timezone}</span>
        <span className={styles.statusPill}>
          Retrieved: {formatRetrievedAt(forecast.retrievedAt)}
        </span>
        <span className={styles.statusPill}>
          Source: {forecast.attribution}
        </span>
      </div>

      {forecast.freshness === "stale" && (
        <div
          className={`${styles.banner} ${styles.bannerWarn}`}
          role="status"
          style={{ marginBottom: "0.75rem" }}
        >
          <span>
            <strong>Stale forecast:</strong> Retrieved at{" "}
            {formatRetrievedAt(forecast.retrievedAt)}. Hour-specific timing
            guidance may be outdated; check local conditions before acting.
          </span>
        </div>
      )}

      {forecast.freshness === "unavailable" && (
        <div
          className={`${styles.banner} ${styles.bannerWarn}`}
          role="status"
          style={{ marginBottom: "0.75rem" }}
        >
          <span>
            <strong>Forecast unavailable:</strong> Hourly air quality data could
            not be loaded. General indoor and transport actions are still shown
            below.
          </span>
        </div>
      )}

      <div className={styles.comparisonGrid}>
        <div className={styles.pillarColumn}>
          <h3 className={styles.pillarTitle}>1. Low-emission daily routines</h3>
          {routineActions.map((action) => (
            <ActionCard key={action.id} action={action} />
          ))}
          {missingFixedRoutines.map((r) => (
            <article key={`fixed-${r.id}`} className={styles.actionCard}>
              <h4 className={styles.actionTitle}>{r.label} (Fixed)</h4>
              <div className={styles.timeShift}>
                <span>Original: {formatTime(r.originalStart)}</span>
                <span aria-hidden="true">→</span>
                <span>Stays at {formatTime(r.originalStart)}</span>
              </div>
              <div className={styles.impactBox}>
                Fixed commitment; time cannot move.
              </div>
              <p className={styles.reasonText}>
                Preserved so your family schedule stays intact.
              </p>
            </article>
          ))}
          {routineActions.length === 0 && missingFixedRoutines.length === 0 && (
            <p className={styles.reasonText}>
              No routine timing actions in this plan.
            </p>
          )}
        </div>

        <div className={styles.pillarColumn}>
          <h3 className={styles.pillarTitle}>2. Indoor air quality</h3>
          {indoorActions.map((action) => (
            <ActionCard key={action.id} action={action} />
          ))}
          {indoorActions.length === 0 && (
            <p className={styles.reasonText}>
              No indoor actions returned for these constraints.
            </p>
          )}
        </div>

        <div className={styles.pillarColumn}>
          <h3 className={styles.pillarTitle}>3. Sustainable alternatives</h3>
          {swapActions.map((action) => (
            <ActionCard key={action.id} action={action} />
          ))}
          {swapActions.length === 0 && (
            <p className={styles.reasonText}>
              No transport or trip swaps returned for these constraints.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
