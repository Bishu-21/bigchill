import styles from "@/app/bigchill.module.css";
import type { Action } from "@/src/domain/types";
import { formatTime } from "./aqi";

function repeatsImpact(impact: string, reason: string): boolean {
  const lead = reason.slice(0, 40);
  return (
    lead.length > 0 &&
    (impact.includes(lead) || reason.includes(impact.slice(0, 40)))
  );
}

function getReasonText(action: Action): string {
  const match = action.reasons.find((r) => r.id === action.selectedReasonId);
  return (
    match?.text ??
    action.reasons[0]?.text ??
    "Selected based on your current constraints."
  );
}

export function ActionCard({ action }: { action: Action }) {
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
      {!repeatsImpact(action.impact.description, getReasonText(action)) && (
        <p className={styles.reasonText}>{getReasonText(action)}</p>
      )}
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
