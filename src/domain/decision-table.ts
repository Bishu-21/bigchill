/** Inspectable rules. Reason ids on actions use these keys. */
export const DECISION_TABLE = {
  "fixed-stays": {
    when: "A commitment is fixed.",
    decision:
      "Keep its original start. Do not move it to a lower forecast hour.",
  },
  "lower-forecast-pm25": {
    when: "A flexible activity has a feasible, non-overlapping start with a lower duration-weighted forecast PM2.5.",
    decision:
      "Move it to that start and report the difference. Keep the original start when values tie.",
  },
  "duration-weighted-pm25": {
    when: "An activity covers part of an hour or more than one hour.",
    decision:
      "Weight each hour's forecast PM2.5 by the minutes the activity spends in that hour.",
  },
  "partial-hour": {
    when: "A placement covers part of an hour, or one of the hours it covers has no PM2.5.",
    decision:
      "Weight covered minutes. If either compared window is missing PM2.5, suppress the numerical comparison.",
  },
  "equal-duration": {
    when: "A routine comparison quotes a PM2.5 difference.",
    decision: "State that both windows use the activity's same duration.",
  },
  "tie-keeps-original": {
    when: "The best duration-weighted forecast PM2.5 ties the original start.",
    decision: "Keep the original start.",
  },
  "already-lowest": {
    when: "No other complete feasible window has a lower duration-weighted forecast PM2.5.",
    decision: "Keep the original start and do not quote a reduction.",
  },
  "incomplete-comparison": {
    when: "The original window or the only alternatives are missing PM2.5.",
    decision: "Keep the original start and suppress the numerical comparison.",
  },
  "lower-hour-not-safe": {
    when: "A feasible hour has a lower forecast PM2.5 than another hour.",
    decision: "Do not describe that hour as safe for outdoor activity.",
  },
  "all-hours-poor": {
    when: "Every feasible hour has a provider US AQI of 101 or higher.",
    decision:
      "Flag Unhealthy for Sensitive Groups or worse. Offer an indoor alternative or postponement. Do not drop fixed commitments.",
  },
  "postpone-or-indoor": {
    when: "A flexible activity has no non-overlapping outdoor slot, or every feasible hour is poor.",
    decision:
      "Keep fixed commitments and offer an indoor alternative or postponement for the flexible activity.",
  },
  "overlap-blocked": {
    when: "A candidate overlaps a fixed commitment or an already placed activity.",
    decision:
      "Reject that candidate. Keep every fixed commitment at its original start.",
  },
  "local-midnight": {
    when: "A window or activity crosses local midnight.",
    decision:
      "Compare local civil times on their own calendar dates. Do not read the host clock or shift by a timezone offset.",
  },
  "forecast-stale": {
    when: "The forecast freshness is stale.",
    decision:
      "Do not give hour-specific outdoor guidance or a concentration difference.",
  },
  "forecast-unavailable": {
    when: "The forecast freshness is unavailable.",
    decision:
      "Do not give hour-specific outdoor guidance. General indoor actions can still apply.",
  },
  "city-mismatch": {
    when: "The forecast city is not the plan city.",
    decision: "Do not compare that forecast's hours.",
  },
  "zero-cost-indoor": {
    when: "No owned purifier or exhaust fan matches, including when the equipment budget is zero.",
    decision: "Recommend a zero-cost indoor step. Do not suggest a purchase.",
  },
  "owned-purifier": {
    when: "The equipment list includes a purifier.",
    decision: "Recommend using that purifier. Do not require leftover budget.",
  },
  "owned-exhaust": {
    when: "The equipment list includes an exhaust fan and no purifier.",
    decision: "Recommend using the exhaust fan while cooking.",
  },
  "absent-equipment": {
    when: "A listed indoor step requires equipment the user did not select.",
    decision: "Do not recommend that step.",
  },
  "consider-purifier": {
    when: "No purifier is listed and the equipment budget is above zero.",
    decision:
      "Mention a portable air cleaner as a purchase the budget might allow, without a price or an indoor measurement.",
  },
  "positive-budget": {
    when: "The equipment budget is a number above zero.",
    decision:
      "A positive budget can unlock a purchase suggestion. Zero does not.",
  },
  "qualitative-indoor": {
    when: "An indoor step has no measurement for this household or school.",
    decision:
      "Describe the indoor effect qualitatively and do not state an indoor concentration.",
  },
  "vehicle-km": {
    when: "The user can drive and entered both a baseline and a revised driving distance.",
    decision:
      "Report vehicle-kilometres avoided as baseline minus revised when that difference is positive.",
  },
  "omitted-distance": {
    when: "Either driving distance is omitted.",
    decision:
      "Suppress the vehicle-kilometres figure. Omitted distance is not zero.",
  },
  "zero-distance": {
    when: "A driving distance is zero.",
    decision:
      "Treat zero as a real distance. Do not describe a zero difference as kilometres avoided.",
  },
  "unavailable-transport": {
    when: "A mode is not in the user's transport list.",
    decision: "Do not recommend that mode.",
  },
  "transit-mode": {
    when: "Bus or metro is listed and a quantified driving reduction is not available.",
    decision:
      "Recommend the listed transit mode without inventing vehicle-kilometres.",
  },
  "active-travel": {
    when: "Walking or cycling is listed, the forecast is fresh, and every feasible hour has US AQI below 100.",
    decision:
      "Recommend that mode. Do not recommend it when the index is 100 or higher or the forecast cannot be used.",
  },
  "active-travel-aqi": {
    when: "Walking or cycling would be the trip swap.",
    decision:
      "Allow it only when AirNow's below-100 US AQI condition holds for every feasible hour.",
  },
} as const;

export type RuleId = keyof typeof DECISION_TABLE;

export function rule(id: RuleId): { id: RuleId; text: string } {
  return { id, text: DECISION_TABLE[id].decision };
}
