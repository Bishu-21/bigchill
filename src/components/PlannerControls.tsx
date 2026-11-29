"use client";

import React from "react";
import styles from "@/app/bigchill.module.css";
import { cities, type City, type PlanInput } from "@/src/domain/types";
import { formatCityName, formatTime } from "./aqi";
import { PlannerOptions } from "./PlannerOptions";

export type PlanMode = "live" | "sample";

interface PlannerControlsProps {
  input: PlanInput;
  mode: PlanMode;
  isGenerating: boolean;
  hasPlan: boolean;
  onCityChange: (city: City) => void;
  onAudienceChange: (audience: "family" | "school") => void;
  onModeChange: (mode: PlanMode) => void;
  onInputChange: (next: PlanInput) => void;
  onSubmit: () => void;
  onOpenPrintView: () => void;
}

export function PlannerControls({
  input,
  mode,
  isGenerating,
  hasPlan,
  onCityChange,
  onAudienceChange,
  onModeChange,
  onInputChange,
  onSubmit,
  onOpenPrintView,
}: PlannerControlsProps) {
  return (
    <section
      className={`${styles.card} ${styles.noPrint}`}
      aria-labelledby="planner-controls-heading"
    >
      <h2 id="planner-controls-heading" className={styles.sectionHeading}>
        Your day &amp; constraints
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
              City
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
              Preset
            </label>
            <select
              id="audience-select"
              className={styles.select}
              value={input.audience}
              onChange={(e) =>
                onAudienceChange(e.target.value as "family" | "school")
              }
            >
              <option value="family">Family</option>
              <option value="school">School coordinator</option>
            </select>
          </div>

          <div className={styles.field}>
            <label htmlFor="mode-select" className={styles.label}>
              Forecast source
            </label>
            <select
              id="mode-select"
              className={styles.select}
              value={mode}
              onChange={(e) => onModeChange(e.target.value as PlanMode)}
            >
              <option value="live">Live forecast (Open-Meteo)</option>
              <option value="sample">Sample day (Delhi fixture)</option>
            </select>
          </div>
        </div>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Daily commitments</legend>
          <div className={styles.routineList}>
            {input.routines.map((routine) => {
              const lockId = `lock-${routine.id}`;
              return (
                <div key={routine.id} className={styles.routineRow}>
                  <div className={styles.routineInfo}>
                    <span className={styles.routineName}>{routine.label}</span>
                    <span className={styles.routineMeta}>
                      Original: {formatTime(routine.originalStart)} · Window:{" "}
                      {formatTime(routine.windowStart)}–
                      {formatTime(routine.windowEnd)} ({routine.durationMinutes}{" "}
                      min)
                    </span>
                  </div>
                  <label htmlFor={lockId} className={styles.checkboxLabel}>
                    <input
                      id={lockId}
                      type="checkbox"
                      checked={routine.fixed}
                      onChange={(e) =>
                        onInputChange({
                          ...input,
                          routines: input.routines.map((item) =>
                            item.id === routine.id
                              ? { ...item, fixed: e.target.checked }
                              : item,
                          ),
                        })
                      }
                    />
                    <span>
                      {routine.fixed
                        ? `Locked at ${formatTime(routine.originalStart)}`
                        : `Lock ${routine.label.toLowerCase()} at ${formatTime(routine.originalStart)}`}
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </fieldset>

        <PlannerOptions input={input} onInputChange={onInputChange} />

        <div className={styles.actionsBar}>
          <button
            type="submit"
            className={styles.buttonPrimary}
            disabled={isGenerating}
          >
            {isGenerating
              ? "Generating plan..."
              : hasPlan
                ? "Regenerate plan"
                : "Generate plan"}
          </button>

          <button
            type="button"
            className={styles.buttonSecondary}
            onClick={onOpenPrintView}
          >
            School advisory print view
          </button>
        </div>
      </form>
    </section>
  );
}
