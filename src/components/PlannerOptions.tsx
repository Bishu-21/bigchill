import styles from "@/app/bigchill.module.css";
import type { PlanInput, Routine } from "@/src/domain/types";
import { formatTime } from "./aqi";

const EQUIPMENT_OPTIONS: { id: "purifier" | "exhaust-fan"; label: string }[] = [
  { id: "purifier", label: "HEPA air purifier" },
  { id: "exhaust-fan", label: "Kitchen/bath exhaust fan" },
];

const TRANSPORT_OPTIONS: {
  id: "walk" | "cycle" | "car" | "bus" | "metro";
  label: string;
}[] = [
  { id: "walk", label: "Walk" },
  { id: "cycle", label: "Cycle" },
  { id: "car", label: "Car" },
  { id: "bus", label: "Bus" },
  { id: "metro", label: "Metro" },
];

export function PlannerOptions({
  input,
  onInputChange,
}: {
  input: PlanInput;
  onInputChange: (next: PlanInput) => void;
}) {
  const updateRoutine = (id: string, patch: Partial<Routine>) => {
    onInputChange({
      ...input,
      routines: input.routines.map((r) =>
        r.id === id ? { ...r, ...patch } : r,
      ),
    });
  };

  const toggleEquipment = (item: "purifier" | "exhaust-fan") => {
    const exists = input.equipment.includes(item);
    onInputChange({
      ...input,
      equipment: exists
        ? input.equipment.filter((e) => e !== item)
        : [...input.equipment, item],
    });
  };

  const toggleTransport = (
    item: "walk" | "cycle" | "car" | "bus" | "metro",
  ) => {
    const exists = input.transport.includes(item);
    onInputChange({
      ...input,
      transport: exists
        ? input.transport.filter((t) => t !== item)
        : [...input.transport, item],
    });
  };

  const updateTimeOnly = (current: string, hhmm: string): string => {
    const datePrefix = current.includes("T")
      ? current.slice(0, 11)
      : "2026-11-29T";
    return `${datePrefix}${hhmm}`;
  };

  return (
    <details className={styles.details} open>
      <summary className={styles.summary}>
        Household lifestyle (budget, equipment, transport, distances, custom
        windows)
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
                baselineDrivingKm:
                  e.target.value === ""
                    ? undefined
                    : Math.max(0, Number(e.target.value)),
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
                revisedDrivingKm:
                  e.target.value === ""
                    ? undefined
                    : Math.max(0, Number(e.target.value)),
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
                    originalStart: updateTimeOnly(
                      routine.originalStart,
                      e.target.value,
                    ),
                  })
                }
              />
              <label
                htmlFor={`win-start-${routine.id}`}
                className={styles.label}
              >
                Earliest start
              </label>
              <input
                id={`win-start-${routine.id}`}
                type="time"
                className={styles.input}
                value={formatTime(routine.windowStart)}
                onChange={(e) =>
                  updateRoutine(routine.id, {
                    windowStart: updateTimeOnly(
                      routine.windowStart,
                      e.target.value,
                    ),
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
                    windowEnd: updateTimeOnly(
                      routine.windowEnd,
                      e.target.value,
                    ),
                  })
                }
              />
            </div>
          </fieldset>
        ))}
      </div>
    </details>
  );
}
