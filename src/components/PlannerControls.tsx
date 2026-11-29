import React from "react";
import styles from "@/app/bigchill.module.css";
import {
  cities,
  type City,
  type PlanInput,
  type Routine,
} from "@/src/domain/types";
import { formatCityName, formatTime } from "./aqi";
import { useLocale } from "./locale";
import { patchRoutine } from "./routineEdit";
import { PlannerOptions } from "./PlannerOptions";

interface PlannerControlsProps {
  input: PlanInput;
  isGenerating: boolean;
  hasPlan: boolean;
  onCityChange: (city: City) => void;
  onAudienceChange: (audience: "family" | "school") => void;
  onInputChange: (next: PlanInput) => void;
  onSubmit: () => void;
  onOpenPrintView: () => void;
}

export function PlannerControls({
  input,
  isGenerating,
  hasPlan,
  onCityChange,
  onAudienceChange,
  onInputChange,
  onSubmit,
  onOpenPrintView,
}: PlannerControlsProps) {
  const { t } = useLocale();
  const updateRoutine = (id: string, patch: Partial<Routine>) => {
    onInputChange(patchRoutine(input, id, patch));
  };

  return (
    <section
      className={`${styles.card} ${styles.noPrint}`}
      aria-labelledby="planner-controls-heading"
    >
      <h2 id="planner-controls-heading" className={styles.sectionHeading}>
        {t("locationHeading")}
      </h2>

      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <div className={styles.primaryControls}>
          <div className={styles.field}>
            <label htmlFor="city-select" className={styles.label}>
              {t("cityLabel")}
            </label>
            <select
              id="city-select"
              className={styles.select}
              value={input.city}
              onChange={(e) => onCityChange(e.target.value as City)}
            >
              {cities.map((c) => (
                <option key={c} value={c}>
                  {formatCityName(c)}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="audience-select" className={styles.label}>
              {t("whoLabel")}
            </label>
            <select
              id="audience-select"
              className={styles.select}
              value={input.audience}
              onChange={(e) =>
                onAudienceChange(e.target.value as "family" | "school")
              }
            >
              <option value="family">{t("family")}</option>
              <option value="school">{t("school")}</option>
            </select>
          </div>
        </div>

        <div className={styles.actionsBar}>
          <button
            type="submit"
            className={styles.buttonPrimary}
            disabled={isGenerating}
          >
            {isGenerating
              ? t("generating")
              : hasPlan
                ? t("regenerate")
                : t("generate")}
          </button>

          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={onOpenPrintView}
          >
            {t("printView")}
          </button>
        </div>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>{t("commitments")}</legend>
          <div className={styles.routineList}>
            {input.routines.map((routine) => {
              const lockId = `lock-${routine.id}`;
              return (
                <div key={routine.id} className={styles.routineRow}>
                  <div className={styles.routineInfo}>
                    <span className={styles.routineName}>{routine.label}</span>
                    <span className={styles.routineMeta}>
                      {t("originalAt")} {formatTime(routine.originalStart)} ·{" "}
                      {t("windowAt")} {formatTime(routine.windowStart)}–
                      {formatTime(routine.windowEnd)} ({routine.durationMinutes}{" "}
                      {t("minutes")})
                    </span>
                  </div>
                  <label htmlFor={lockId} className={styles.checkboxLabel}>
                    <input
                      id={lockId}
                      type="checkbox"
                      checked={routine.fixed}
                      onChange={(e) =>
                        updateRoutine(routine.id, { fixed: e.target.checked })
                      }
                    />
                    <span>
                      {routine.fixed
                        ? `${t("lockedAt")} ${formatTime(routine.originalStart)}`
                        : `${t("lockAt")} ${routine.label.toLowerCase()} at ${formatTime(routine.originalStart)}`}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>

        <PlannerOptions input={input} onInputChange={onInputChange} />
      </form>
    </section>
  );
}
