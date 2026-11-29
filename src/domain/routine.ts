import type { HourIndex } from "./exposure";
import { fixedAction } from "./routine-copy";
import { planFlexible } from "./routine-flexible";
import { parseLocalMinutes, type Block } from "./time";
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
