import { allFeasibleHoursPoor } from "./aqi";
import { forecastCityHours } from "./exposure";
import { selectIndoorActions } from "./indoor";
import { forecastUse, planRoutines } from "./routine";
import { AQI_BASICS, SCHOOL_ACTIVITY } from "./sources";
import { parseLocalMinutes } from "./time";
import { selectTrip } from "./trip";
import type { Action, Forecast, Plan, PlanInput } from "./types";

const POOR_TEXT =
  "Every feasible hour is in the US AQI category Unhealthy for Sensitive Groups or worse. That category starts at 101. Children are a sensitive group. A lower PM2.5 hour is not a statement that outdoor activity is safe. Flexible activities can move indoors or be postponed. Fixed commitments stay at their original times. This flag uses the provider US AQI and does not convert hourly PM2.5 into an index.";

/** Deterministic day plan. It does not read the clock, the network, or an AI key. */
export function buildPlan(input: PlanInput, forecast: Forecast): Plan {
  const hours = forecastCityHours(forecast, parseLocalMinutes);
  const usable = forecastUse(input, forecast) === "fresh";
  const routines = planRoutines(input, forecast, hours);
  const actions: Action[] = [...routines.actions];
  if (allFeasibleHoursPoor(usable, routines.feasibleHours, hours.usAqi))
    actions.push(poorFlag(input.audience));
  actions.push(...selectIndoorActions(input));
  const trip = selectTrip(input, {
    usable,
    feasibleHours: routines.feasibleHours,
    usAqi: hours.usAqi,
  });
  if (trip) actions.push(trip);
  return { actions };
}

function poorFlag(audience: PlanInput["audience"]): Action {
  return {
    id: "flag-all-feasible-hours-poor",
    category: "routine",
    title: "Every feasible hour is Unhealthy for Sensitive Groups or worse",
    impact: { description: POOR_TEXT },
    reasons: [{ id: "all-hours-poor", text: POOR_TEXT }],
    selectedReasonId: "all-hours-poor",
    sources:
      audience === "school" ? [AQI_BASICS, SCHOOL_ACTIVITY] : [AQI_BASICS],
  };
}
