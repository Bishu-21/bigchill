import { useState } from "react";
import styles from "@/app/bigchill.module.css";
import type { Forecast, Plan, PlanInput } from "@/src/domain/types";
import { ActionCard } from "./ActionCard";
import { formatCityName, formatRetrievedAt, formatTime } from "./aqi";
import { useLocale } from "./locale";
import {
  forecastStatusLabel,
  freshnessLabel,
  generationLabel,
  groupShareText,
} from "./planShare";

interface PlanComparisonProps {
  forecast: Forecast | null;
  plan: Plan | null;
  generation: "ai" | "rules" | null;
  lastGeneratedInput: PlanInput | null;
  isDirty: boolean;
  isGenerating: boolean;
  onRegenerate: () => void;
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
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);
  if (!plan || !forecast) {
    return (
      <section
        className={styles.planPreview}
        aria-labelledby="plan-results-heading"
      >
        <header>
          <h2 id="plan-results-heading">{t("planStarts")}</h2>
          <p>{t("planStartsBody")}</p>
        </header>
        <ol className={styles.previewSteps}>
          <li>
            <strong>{t("pillarRoutine").replace(/^1\. /, "")}</strong>
            <span>
              Compare outdoor PM2.5 for feasible times while keeping locked
              commitments.
            </span>
          </li>
          <li>
            <strong>{t("pillarIndoor").replace(/^2\. /, "")}</strong>
            <span>
              Actions that fit the equipment you have and the budget you set,
              including a zero-cost option.
            </span>
          </li>
          <li>
            <strong>{t("pillarSwap").replace(/^3\. /, "")}</strong>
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
  const missingFixedRoutines = (lastGeneratedInput?.routines ?? []).filter(
    (routine) =>
      routine.fixed &&
      !routineActions.some(
        (action) =>
          action.id.includes(routine.id) ||
          action.title.toLowerCase().includes(routine.label.toLowerCase()),
      ),
  );
  const cityName = formatCityName(forecast.city);

  return (
    <section className={styles.card} aria-labelledby="plan-results-heading">
      <h2 id="plan-results-heading" className={styles.sectionHeading}>
        {t("directImpactHeading")}
      </h2>

      {isDirty && (
        <div className={`${styles.banner} ${styles.bannerWarn}`} role="status">
          <span>
            <strong>{t("outOfDate")}</strong> {t("outOfDateBody")}
          </span>
          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={onRegenerate}
            disabled={isGenerating}
          >
            {isGenerating ? t("regenerating") : t("regenerateNow")}
          </button>
        </div>
      )}

      <div className={styles.statusRow} aria-label={t("statusAria")}>
        <span className={styles.statusPill}>
          {t("forecastPill")} {forecastStatusLabel(forecast, cityName)} ·{" "}
          {freshnessLabel(forecast.freshness)}
        </span>
        <span className={styles.statusPill}>
          {t("planPill")} {generationLabel(generation)}
        </span>
        <span className={styles.statusPill}>
          {lastGeneratedInput?.routines[0]?.originalStart.slice(0, 10)} ·{" "}
          {forecast.timezone}
        </span>
        <span className={styles.statusPill}>
          {t("retrieved")} {formatRetrievedAt(forecast.retrievedAt)}
        </span>
        <span className={styles.statusPill}>
          {t("source")} {forecast.attribution}
        </span>
      </div>

      <p className={styles.reasonText}>
        {generation === "ai" ? t("aiNote") : t("rulesNote")}
      </p>
      <div className={styles.actionsBar}>
        <button
          type="button"
          className={styles.buttonSecondary}
          onClick={() => {
            const text = groupShareText(
              forecast,
              plan,
              cityName,
              t("cityFact"),
            );
            void navigator.clipboard.writeText(text).then(
              () => setCopied(true),
              () => setCopied(false),
            );
          }}
        >
          {copied ? t("copied") : t("copyGroup")}
        </button>
        <span className={styles.liveOnly} role="status">
          {copied ? t("copied") : ""}
        </span>
      </div>

      {forecast.freshness === "stale" && (
        <div className={`${styles.banner} ${styles.bannerWarn}`} role="status">
          <span>
            <strong>{t("staleBanner")}</strong> {t("retrieved")}{" "}
            {formatRetrievedAt(forecast.retrievedAt)}. {t("staleBannerBody")}
          </span>
        </div>
      )}

      {forecast.freshness === "unavailable" && (
        <div className={`${styles.banner} ${styles.bannerWarn}`} role="status">
          <span>
            <strong>{t("unavailableBanner")}</strong>{" "}
            {t("unavailableBannerBody")}
          </span>
        </div>
      )}

      <div className={styles.comparisonGrid}>
        <div className={styles.pillarColumn}>
          <h3 className={styles.pillarTitle}>{t("pillarRoutine")}</h3>
          {routineActions.map((action) => (
            <ActionCard key={action.id} action={action} />
          ))}
          {missingFixedRoutines.map((r) => (
            <article key={`fixed-${r.id}`} className={styles.actionCard}>
              <h4 className={styles.actionTitle}>
                {r.label} {t("fixedTag")}
              </h4>
              <div className={styles.timeShift}>
                <span>
                  {t("originalAt")} {formatTime(r.originalStart)}
                </span>
                <span aria-hidden="true">→</span>
                <span>
                  {t("staysAt")} {formatTime(r.originalStart)}
                </span>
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
          <h3 className={styles.pillarTitle}>{t("pillarIndoor")}</h3>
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
          <h3 className={styles.pillarTitle}>{t("pillarSwap")}</h3>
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
