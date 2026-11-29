import type { RuleId } from "./decision-table";
import { formatNumber } from "./exposure";
import { AQI_BASICS, OPEN_METEO, SCHOOL_ACTIVITY, USING_AQI } from "./sources";
import { clockTime, formatLocalMinutes } from "./time";
import type { Action, Routine } from "./types";

export function fixedAction(routine: Routine): Action {
  const clock = clockTime(routine.originalStart);
  return base(
    routine,
    routine.originalStart,
    {
      description: `${routine.label} stays at ${clock}. Fixed commitments are not moved to a lower forecast hour.`,
    },
    "fixed-stays",
    `${routine.label} stays at ${clock}. Fixed commitments keep their original time.`,
    false,
  );
}

export function moveAction(
  routine: Routine,
  start: number,
  lower: number,
  poor: boolean,
  sample: boolean,
): Action {
  const proposed = formatLocalMinutes(start);
  const amount = formatNumber(lower);
  const poorText = poor
    ? " Every feasible hour is in the US AQI category Unhealthy for Sensitive Groups or worse (101 or above)."
    : "";
  const sampleText = sample
    ? " These concentrations come from the labeled sample day, not a live retrieval."
    : "";
  const caution =
    " A lower forecast hour is not a statement that outdoor activity is safe.";
  return {
    id: `routine-${routine.id}`,
    category: "routine",
    title: routine.label,
    originalStart: routine.originalStart,
    proposedStart: proposed,
    impact: {
      description: `${amount} µg/m³ lower forecast concentration during this ${routine.durationMinutes}-minute activity, assuming equal duration.${poorText}${caution}${sampleText}`,
      value: lower,
      unit: "µg/m³",
    },
    reasons: [
      {
        id: "lower-forecast-pm25",
        text: `${routine.label} moves from ${clockTime(routine.originalStart)} to ${clockTime(proposed)}. The duration-weighted forecast PM2.5 is ${amount} µg/m³ lower, assuming equal duration.${poorText}${caution}`,
      },
      {
        id: "equal-duration",
        text: `The comparison uses the same ${routine.durationMinutes}-minute duration in both windows.`,
      },
      {
        id: "lower-hour-not-safe",
        text: "A lower forecast hour is not a statement that outdoor activity is safe.",
      },
      ...(poor
        ? [
            {
              id: "all-hours-poor" as const,
              text: "Every feasible hour is in the US AQI category Unhealthy for Sensitive Groups or worse. Flexible time can move indoors or be postponed. Fixed commitments stay put.",
            },
          ]
        : []),
    ],
    selectedReasonId: "lower-forecast-pm25",
    sources: [OPEN_METEO, USING_AQI, AQI_BASICS],
  };
}

export function relocateAction(
  routine: Routine,
  start: number,
  poor: boolean,
): Action {
  const proposed = formatLocalMinutes(start);
  const poorText = poor
    ? " Every feasible hour is in the US AQI category Unhealthy for Sensitive Groups or worse."
    : "";
  return base(
    routine,
    proposed,
    {
      description: `${routine.label} cannot stay at ${clockTime(routine.originalStart)} because that time overlaps a fixed commitment. The feasible start with the lowest duration-weighted forecast PM2.5 is ${clockTime(proposed)}. The plan does not quote a concentration difference against the blocked time. A lower forecast hour is not a statement that outdoor activity is safe.`,
    },
    "overlap-blocked",
    `${routine.label} moves off a fixed commitment to ${clockTime(proposed)}.${poorText} A lower forecast hour is not a statement that outdoor activity is safe.`,
    true,
  );
}

export function stayAction(
  routine: Routine,
  reason: RuleId,
  text: string,
): Action {
  return base(
    routine,
    routine.originalStart,
    { description: text },
    reason,
    text,
    false,
  );
}

export function postponeAction(routine: Routine): Action {
  const text = `${routine.label} has no outdoor time that avoids a fixed commitment. Do it indoors or postpone it. Fixed commitments stay at their original times.`;
  return {
    id: `routine-${routine.id}`,
    category: "routine",
    title: `Postpone ${routine.label}`,
    originalStart: routine.originalStart,
    impact: { description: text },
    reasons: [{ id: "postpone-or-indoor", text }],
    selectedReasonId: "postpone-or-indoor",
    sources: [SCHOOL_ACTIVITY, USING_AQI],
  };
}

export function keepText(routine: Routine, reason: RuleId): string {
  const clock = clockTime(routine.originalStart);
  if (reason === "tie-keeps-original") {
    return `${routine.label} stays at ${clock}. Other feasible times have the same duration-weighted forecast PM2.5, so the original start stays.`;
  }
  if (reason === "incomplete-comparison") {
    return `${routine.label} stays at ${clock}. The plan cannot compare forecast PM2.5 because at least one window is missing data.`;
  }
  return `${routine.label} stays at ${clock}. No other feasible time has a lower duration-weighted forecast PM2.5, so the original start stays.`;
}

export function unusableText(routine: Routine, reason: RuleId): string {
  const clock = clockTime(routine.originalStart);
  if (reason === "forecast-stale") {
    return `${routine.label} stays at ${clock}. The forecast is stale, so this plan does not compare hours or quote a concentration difference.`;
  }
  if (reason === "city-mismatch") {
    return `${routine.label} stays at ${clock}. The forecast is for a different city, so this plan does not compare its hours.`;
  }
  return `${routine.label} stays at ${clock}. No hourly forecast is available, so this plan does not compare hours.`;
}

function base(
  routine: Routine,
  proposed: string,
  impact: Action["impact"],
  reason: RuleId,
  text: string,
  usedForecast: boolean,
): Action {
  return {
    id: `routine-${routine.id}`,
    category: "routine",
    title: routine.label,
    originalStart: routine.originalStart,
    proposedStart: proposed,
    impact,
    reasons: [{ id: reason, text }],
    selectedReasonId: reason,
    sources: usedForecast
      ? [OPEN_METEO, USING_AQI]
      : [USING_AQI, SCHOOL_ACTIVITY],
  };
}
