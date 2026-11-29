import { allFeasibleHoursPoor } from "./aqi";
import type { RuleId } from "./decision-table";
import { lowerBy, samePm, weightedPm25, type HourIndex } from "./exposure";
import {
  fixedAction,
  keepText,
  moveAction,
  postponeAction,
  relocateAction,
  stayAction,
  unusableText,
} from "./routine-copy";
import {
  clockTime,
  hourStartsBetween,
  hoursTouched,
  overlaps,
  parseLocalMinutes,
  type Block,
} from "./time";
import type { Action, Forecast, PlanInput, Routine } from "./types";

type Use = "fresh" | "stale" | "unavailable" | "city-mismatch";

export function forecastUse(input: PlanInput, forecast: Forecast): Use {
  if (forecast.freshness === "unavailable") return "unavailable";
  if (forecast.freshness === "stale") return "stale";
  if (forecast.city !== input.city) return "city-mismatch";
  return "fresh";
}

export function planRoutines(
  input: PlanInput,
  forecast: Forecast,
  hours: HourIndex,
): { actions: Action[]; feasibleHours: number[] } {
  const use = forecastUse(input, forecast);
  const occupied: Block[] = [];
  for (const routine of input.routines) {
    if (!routine.fixed) continue;
    const block = blockFor(routine);
    if (block) occupied.push(block);
  }
  const actions: Action[] = [];
  const feasibleHours: number[] = [];
  for (const routine of input.routines) {
    if (routine.fixed) {
      actions.push(fixedAction(routine));
      continue;
    }
    const planned = planFlexible(
      routine,
      use,
      forecast.provenance === "sample",
      hours,
      occupied,
    );
    actions.push(planned.action);
    feasibleHours.push(...planned.feasibleHours);
    if (planned.occupy) occupied.push(planned.occupy);
  }
  return { actions, feasibleHours };
}

function planFlexible(
  routine: Routine,
  use: Use,
  sample: boolean,
  hours: HourIndex,
  occupied: readonly Block[],
): { action: Action; feasibleHours: number[]; occupy: Block | null } {
  const duration = routine.durationMinutes;
  const original = parseLocalMinutes(routine.originalStart);
  const window = readWindow(routine);
  const valid =
    Number.isInteger(duration) &&
    duration > 0 &&
    original !== null &&
    window !== null;
  if (!valid || original === null || window === null) {
    return {
      action: stayAction(
        routine,
        "incomplete-comparison",
        "This activity does not have a usable local window, so it stays at its original time.",
      ),
      feasibleHours: [],
      occupy: null,
    };
  }
  if (use !== "fresh") {
    const fits =
      original >= window.start &&
      original + duration <= window.end &&
      !overlaps(original, duration, occupied);
    const reason =
      use === "stale"
        ? "forecast-stale"
        : use === "unavailable"
          ? "forecast-unavailable"
          : "city-mismatch";
    if (!fits)
      return {
        action: postponeAction(routine),
        feasibleHours: [],
        occupy: null,
      };
    return {
      action: stayAction(routine, reason, unusableText(routine, reason)),
      feasibleHours: [],
      occupy: { start: original, end: original + duration },
    };
  }
  const starts = feasibleStarts(routine, duration, window, occupied);
  const poor = allFeasibleHoursPoor(
    true,
    starts.flatMap((start) => hoursTouched(start, duration)),
    hours.usAqi,
  );
  const originalFeasible = starts.includes(original);
  const originalPm = originalFeasible
    ? weightedPm25(original, duration, hours.pm25)
    : null;
  if (!originalFeasible) {
    const best = bestComplete(starts, duration, hours);
    if (!best)
      return {
        action: postponeAction(routine),
        feasibleHours: hoursOf(starts, duration),
        occupy: null,
      };
    return {
      action: relocateAction(routine, best.start, poor),
      feasibleHours: hoursOf(starts, duration),
      occupy: { start: best.start, end: best.start + duration },
    };
  }
  if (originalPm === null) {
    return {
      action: stayAction(
        routine,
        "incomplete-comparison",
        `${routine.label} stays at ${clockTime(routine.originalStart)}. The plan cannot compare forecast PM2.5 because at least one window is missing data.`,
      ),
      feasibleHours: hoursOf(starts, duration),
      occupy: { start: original, end: original + duration },
    };
  }
  const choice = rank(original, originalPm, starts, duration, hours);
  if (choice.kind === "move") {
    return {
      action: moveAction(routine, choice.start, choice.lower, poor, sample),
      feasibleHours: hoursOf(starts, duration),
      occupy: { start: choice.start, end: choice.start + duration },
    };
  }
  return {
    action: stayAction(
      routine,
      choice.reason,
      keepText(routine, choice.reason),
    ),
    feasibleHours: hoursOf(starts, duration),
    occupy: { start: original, end: original + duration },
  };
}

function rank(
  original: number,
  originalPm: number,
  starts: readonly number[],
  duration: number,
  hours: HourIndex,
):
  | { kind: "move"; start: number; lower: number }
  | { kind: "keep"; reason: RuleId } {
  let chosen = original;
  let chosenPm = originalPm;
  let sawComplete = false;
  let sawTie = false;
  for (const start of starts) {
    if (start === original) continue;
    const pm = weightedPm25(start, duration, hours.pm25);
    if (pm === null) continue;
    sawComplete = true;
    if (samePm(pm, chosenPm)) {
      if (chosen === original) sawTie = true;
      continue;
    }
    if (lowerBy(chosenPm, pm) > 0) {
      chosen = start;
      chosenPm = pm;
    }
  }
  if (chosen !== original)
    return {
      kind: "move",
      start: chosen,
      lower: lowerBy(originalPm, chosenPm),
    };
  if (sawTie) return { kind: "keep", reason: "tie-keeps-original" };
  if (sawComplete) return { kind: "keep", reason: "already-lowest" };
  if (starts.some((start) => start !== original))
    return { kind: "keep", reason: "incomplete-comparison" };
  return { kind: "keep", reason: "already-lowest" };
}

function bestComplete(
  starts: readonly number[],
  duration: number,
  hours: HourIndex,
): { start: number; pm: number } | null {
  let best: { start: number; pm: number } | null = null;
  for (const start of starts) {
    const pm = weightedPm25(start, duration, hours.pm25);
    if (pm === null) continue;
    if (!best || lowerBy(best.pm, pm) > 0) best = { start, pm };
  }
  return best;
}

function feasibleStarts(
  routine: Routine,
  duration: number,
  window: Block,
  occupied: readonly Block[],
): number[] {
  const latest = window.end - duration;
  const starts = new Set(hourStartsBetween(window.start, latest));
  const original = parseLocalMinutes(routine.originalStart);
  if (original !== null && original >= window.start && original <= latest)
    starts.add(original);
  return [...starts]
    .filter((start) => !overlaps(start, duration, occupied))
    .sort((left, right) => left - right);
}

function hoursOf(starts: readonly number[], duration: number): number[] {
  return starts.flatMap((start) => hoursTouched(start, duration));
}

function readWindow(routine: Routine): Block | null {
  const start = parseLocalMinutes(routine.windowStart);
  const end = parseLocalMinutes(routine.windowEnd);
  if (start === null || end === null || end <= start) return null;
  return { start, end };
}

function blockFor(routine: Routine): Block | null {
  const start = parseLocalMinutes(routine.originalStart);
  if (
    start === null ||
    !Number.isInteger(routine.durationMinutes) ||
    routine.durationMinutes <= 0
  )
    return null;
  return { start, end: start + routine.durationMinutes };
}
