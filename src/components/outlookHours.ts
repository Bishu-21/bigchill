import type { Forecast, ForecastHour, Plan } from "@/src/domain/types";

function hourAt(forecast: Forecast, stamp?: string): ForecastHour | undefined {
  if (!stamp) return undefined;
  const key = stamp.slice(0, 13);
  return forecast.hours.find((hour) => hour.time.slice(0, 13) === key);
}

export function outlookHours(forecast: Forecast, plan: Plan | null) {
  const move = plan?.actions.find(
    (action) =>
      action.category === "routine" &&
      action.originalStart &&
      action.proposedStart &&
      action.originalStart !== action.proposedStart,
  );
  return {
    current: hourAt(forecast, move?.originalStart) ?? forecast.hours[0],
    proposed: hourAt(forecast, move?.proposedStart),
  };
}
