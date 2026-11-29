"use client";

import React from "react";
import styles from "@/app/bigchill.module.css";
import { cities, type City, type PlanInput, type Routine } from "@/src/domain/types";
import { formatCityName, formatTime } from "./aqi";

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

const EQUIPMENT_OPTIONS: { id: "purifier" | "exhaust-fan"; label: string }[] = [
  { id: "purifier", label: "HEPA air purifier" },
  { id: "exhaust-fan", label: "Kitchen/bath exhaust fan" },
];

const TRANSPORT_OPTIONS: { id: "walk" | "cycle" | "car" | "bus" | "metro"; label: string }[] = [
  { id: "walk", label: "Walk" },
  { id: "cycle", label: "Cycle" },
  { id: "car", label: "Car" },
  { id: "bus", label: "Bus" },
  { id: "metro", label: "Metro" },
];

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
  const updateRoutine = (id: string, patch: Partial<Routine>) => {
    onInputChange({
      ...input,
      routines: input.routines.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    });
  };

  const toggleEquipment = (item: "purifier" | "exhaust-fan") => {
    const exists = input.equipment.includes(item);
    onInputChange({
      ...input,
      equipment: exists ? input.equipment.filter((e) => e !== item) : [...input.equipment, item],
    });
  };

  const toggleTransport = (item: "walk" | "cycle" | "car" | "bus" | "metro") => {
    const exists = input.transport.includes(item);
    onInputChange({
      ...input,
      transport: exists ? input.transport.filter((t) => t !== item) : [...input.transport, item],
    });
  };

  const updateTimeOnly = (current: string, hhmm: string): string => {
    const datePrefix = current.includes("T") ? current.slice(0, 11) : "2026-11-29T";
    return `${datePrefix}${hhmm}`;
  };

  return (
    <section className={`${styles.card} ${styles.noPrint}`} aria-labelledby="planner-controls-heading">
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
              onChange={(e) => onAudienceChange(e.target.value as "family" | "school")}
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
                      {formatTime(routine.windowStart)}–{formatTime(routine.windowEnd)} ({routine.durationMinutes} min)
                    </span>
                  </div>
                  <label htmlFor={lockId} className={styles.checkboxLabel}>
                    <input
                      id={lockId}
                      type="checkbox"
                      checked={routine.fixed}
                      onChange={(e) => updateRoutine(routine.id, { fixed: e.target.checked })}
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

        <details className={styles.details}>
          <summary className={styles.summary}>
            Optional household details (budget, equipment, transport, custom windows)
          </summary>

          <div className={styles.optionalGrid}>
            <div className={styles.field}>
              <label htmlFor="budget-input" className={styles.label}>
                Budget for changes (INR)
              </label>
              <input
                id="budget-input"
                type="number"
                min={0}
                step={100}
                className={styles.input}
                value={input.budgetInr}
                onChange={(e) =>
                  onInputChange({
                    ...input,
                    budgetInr: Math.max(0, Number(e.target.value) || 0),
                  })
                }
              />
            </div>

            <fieldset className={styles.fieldset}>
              <legend className={styles.legend}>Available equipment</legend>
              <div className={styles.checkboxGroup}>
                {EQUIPMENT_OPTIONS.map((item) => (
                  <label key={item.id} className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={input.equipment.includes(item.id)}
                      onChange={() => toggleEquipment(item.id)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className={styles.fieldset}>
              <legend className={styles.legend}>Available transport</legend>
              <div className={styles.checkboxGroup}>
                {TRANSPORT_OPTIONS.map((item) => (
                  <label key={item.id} className={styles.checkboxLabel}>
                    <input
                      type="checkbox"
                      checked={input.transport.includes(item.id)}
                      onChange={() => toggleTransport(item.id)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <div className={styles.field}>
              <label htmlFor="baseline-km" className={styles.label}>
                Baseline driving (km)
              </label>
              <input
                id="baseline-km"
                type="number"
                min={0}
                step={0.5}
                className={styles.input}
                value={input.baselineDrivingKm ?? ""}
                onChange={(e) =>
                  onInputChange({
                    ...input,
                    baselineDrivingKm: e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)),
                  })
                }
              />
              <label htmlFor="revised-km" className={styles.label}>
                Combined-trip driving (km)
              </label>
              <input
                id="revised-km"
                type="number"
                min={0}
                step={0.5}
                className={styles.input}
                value={input.revisedDrivingKm ?? ""}
                onChange={(e) =>
                  onInputChange({
                    ...input,
                    revisedDrivingKm: e.target.value === "" ? undefined : Math.max(0, Number(e.target.value)),
                  })
                }
              />
            </div>

            {input.routines.map((routine) => (
              <fieldset key={`edit-${routine.id}`} className={styles.fieldset}>
                <legend className={styles.legend}>{routine.label} times</legend>
                <div className={styles.field}>
                  <label htmlFor={`orig-${routine.id}`} className={styles.label}>
                    Original start
                  </label>
                  <input
                    id={`orig-${routine.id}`}
                    type="time"
                    className={styles.input}
                    value={formatTime(routine.originalStart)}
                    onChange={(e) =>
                      updateRoutine(routine.id, {
                        originalStart: updateTimeOnly(routine.originalStart, e.target.value),
                      })
                    }
                  />
                  <label htmlFor={`win-start-${routine.id}`} className={styles.label}>
                    Earliest start
                  </label>
                  <input
                    id={`win-start-${routine.id}`}
                    type="time"
                    className={styles.input}
                    value={formatTime(routine.windowStart)}
                    onChange={(e) =>
                      updateRoutine(routine.id, {
                        windowStart: updateTimeOnly(routine.windowStart, e.target.value),
                      })
                    }
                  />
                  <label htmlFor={`win-end-${routine.id}`} className={styles.label}>
                    Latest end
                  </label>
                  <input
                    id={`win-end-${routine.id}`}
                    type="time"
                    className={styles.input}
                    value={formatTime(routine.windowEnd)}
                    onChange={(e) =>
                      updateRoutine(routine.id, {
                        windowEnd: updateTimeOnly(routine.windowEnd, e.target.value),
                      })
                    }
                  />
                </div>
              </fieldset>
            ))}
          </div>
        </details>

        <div className={styles.actionsBar}>
          <button type="submit" className={styles.buttonPrimary} disabled={isGenerating}>
            {isGenerating ? "Generating plan..." : hasPlan ? "Regenerate plan" : "Generate plan"}
          </button>

          <button type="button" className={styles.buttonSecondary} onClick={onOpenPrintView}>
            School advisory print view
          </button>
        </div>
      </form>
    </section>
  );
}

