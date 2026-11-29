import type {
  Action,
  Forecast,
  ForecastHour,
  LocalTime,
  PlanInput,
  PlanResponse,
  Routine,
} from "@/src/domain/types";
import { delhiSampleForecast } from "@/src/fixtures/delhi-sample";

import { formatTime } from "./aqi";

function toMinutes(time: LocalTime): number {
  const hhmm = formatTime(time);
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function findHourPm25(hours: ForecastHour[], start: LocalTime): number | null {
  const prefix = start.slice(0, 13);
  const match = hours.find((h) => h.time.slice(0, 13) === prefix);
  return match?.pm25 ?? null;
}

function buildRoutineFallbackAction(
  routine: Routine,
  forecast: Forecast,
): Action {
  const origMin = toMinutes(routine.originalStart);
  const winStart = toMinutes(routine.windowStart);
  const winEnd = toMinutes(routine.windowEnd) - routine.durationMinutes;
  const origPm25 = findHourPm25(forecast.hours, routine.originalStart);

  if (routine.fixed) {
    return {
      id: `routine-${routine.id}`,
      category: "routine",
      title: `${routine.label} (Fixed)`,
      originalStart: routine.originalStart,
      proposedStart: routine.originalStart,
      impact: {
        description:
          origPm25 !== null
            ? `Fixed at ${formatTime(routine.originalStart)} (${origPm25} µg/m³ forecast PM2.5); cannot be moved.`
            : `Fixed at ${formatTime(routine.originalStart)}; cannot be moved.`,
      },
      reasons: [
        {
          id: "fixed",
          text: "Locked or fixed commitment stays at its scheduled time.",
        },
      ],
      selectedReasonId: "fixed",
      sources: [
        {
          title: "Open-Meteo Air Quality",
          url: "https://open-meteo.com/en/docs/air-quality-api",
        },
      ],
    };
  }

  let bestHour = routine.originalStart;
  let bestPm25 = origPm25;

  for (const h of forecast.hours) {
    const m = toMinutes(h.time);
    if (m >= winStart && m <= winEnd && h.pm25 !== null) {
      if (bestPm25 === null || h.pm25 < bestPm25) {
        bestPm25 = h.pm25;
        bestHour = h.time;
      }
    }
  }

  const delta =
    bestHour !== routine.originalStart && origPm25 !== null && bestPm25 !== null
      ? origPm25 - bestPm25
      : 0;
  const moved = delta > 0;

  return {
    id: `routine-${routine.id}`,
    category: "routine",
    title: routine.label,
    originalStart: routine.originalStart,
    proposedStart: bestHour,
    impact: moved
      ? {
          description: `${delta} µg/m³ lower forecast concentration during this ${routine.durationMinutes}-minute trip (equal-duration assumption).`,
          value: delta,
          unit: "µg/m³",
        }
      : {
          description:
            "No lower-PM2.5 hour available within this flexible window; keeping original time.",
          value: 0,
          unit: "µg/m³",
        },
    reasons: [
      {
        id: moved ? "lower-pm25" : "keep-original",
        text:
          moved && origPm25 !== null && bestPm25 !== null
            ? `Forecast PM2.5 drops from ${origPm25} µg/m³ at ${formatTime(routine.originalStart)} to ${bestPm25} µg/m³ at ${formatTime(bestHour)}.`
            : "Original hour already has the lowest or only available forecast PM2.5 in the window.",
      },
    ],
    selectedReasonId: moved ? "lower-pm25" : "keep-original",
    sources: [
      {
        title: "Open-Meteo Air Quality",
        url: "https://open-meteo.com/en/docs/air-quality-api",
      },
    ],
  };
}

export function buildSampleFallbackPlan(
  input: PlanInput,
  forecast: Forecast = delhiSampleForecast,
): PlanResponse {
  const routineActions = input.routines.map((r) =>
    buildRoutineFallbackAction(r, forecast),
  );

  const hasPurifier = input.equipment.includes("purifier");
  const indoorAction: Action = {
    id: "indoor-low-cost",
    category: "indoor",
    title: hasPurifier
      ? "Run air purifier in main room with doors and windows closed"
      : "Close outdoor-facing windows during high-PM2.5 hours and damp-mop floors",
    impact: {
      description:
        "Qualitative indoor exposure reduction without new equipment purchases; avoids resuspending settled dust.",
    },
    reasons: [
      {
        id: "indoor-guidance",
        text: hasPurifier
          ? "Uses existing purifier without additional budget."
          : "Fits ₹0 budget and no-purifier household constraints.",
      },
    ],
    selectedReasonId: "indoor-guidance",
    sources: [
      {
        title: "WHO Household Air Pollution & Indoor Guidance",
        url: "https://www.who.int/news-room/fact-sheets/detail/household-air-pollution-and-health",
      },
    ],
  };

  const savedKm =
    typeof input.baselineDrivingKm === "number" &&
    typeof input.revisedDrivingKm === "number" &&
    input.baselineDrivingKm > input.revisedDrivingKm
      ? Number((input.baselineDrivingKm - input.revisedDrivingKm).toFixed(1))
      : undefined;

  const swapAction: Action = {
    id: "swap-trip-combine",
    category: "swap",
    title:
      savedKm !== undefined
        ? "Combine errands into one trip"
        : "Shift short trips to walking or public transit when available",
    impact:
      savedKm !== undefined
        ? {
            description: `Avoids ${savedKm} vehicle-km based on your baseline and revised trip distances.`,
            value: savedKm,
            unit: "vehicle-km",
          }
        : {
            description:
              "Reduces tailpipe emissions when transit or walking is available.",
          },
    reasons: [
      {
        id: "swap-feasible",
        text: `Matches available transport (${input.transport.join(", ") || "none selected"}).`,
      },
    ],
    selectedReasonId: "swap-feasible",
    sources: [
      {
        title: "UNEP Sustainable Urban Mobility",
        url: "https://www.unep.org/explore-topics/transport",
      },
    ],
  };

  return {
    forecast,
    plan: {
      actions: [...routineActions, indoorAction, swapAction],
    },
    generation: "rules",
  };
}
