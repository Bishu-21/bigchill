import { activeTravelAllowed } from "./aqi";
import type { Action, PlanInput } from "./types";
import { WHAT_YOU_CAN_DO } from "./sources";

const APPLIES =
  "Combine driving only when car is listed and both distances are numbers whose difference is positive. Zero is a real distance and an omitted distance is not zero. Bus or metro is recommended only when that mode is listed. Walking or cycling is recommended only when that mode is listed, the forecast is fresh, and every feasible hour has US AQI below 100. The vehicle-km figure is the difference of the entered distances. It is not a measured change in indoor air or citywide AQI.";

export function vehicleKmAvoided(
  baseline: number | undefined,
  revised: number | undefined,
): number | null {
  if (typeof baseline !== "number" || typeof revised !== "number") return null;
  if (
    !Number.isFinite(baseline) ||
    !Number.isFinite(revised) ||
    baseline < 0 ||
    revised < 0
  )
    return null;
  return Math.round((baseline - revised) * 1000) / 1000;
}

export function selectTrip(
  input: PlanInput,
  air: {
    usable: boolean;
    feasibleHours: readonly number[];
    usAqi: ReadonlyMap<number, number | null>;
  },
): Action | null {
  const avoided = vehicleKmAvoided(
    input.baselineDrivingKm,
    input.revisedDrivingKm,
  );
  if (input.transport.includes("car") && avoided !== null && avoided > 0) {
    return combineDriving(
      input.baselineDrivingKm ?? 0,
      input.revisedDrivingKm ?? 0,
      avoided,
    );
  }
  const transit = input.transport.find(
    (mode) => mode === "metro" || mode === "bus",
  );
  if (transit)
    return modeSwap(
      transit,
      `${transit === "metro" ? "Metro" : "Bus"} is one of the listed options. ${APPLIES}`,
    );
  const active = input.transport.find(
    (mode) => mode === "walk" || mode === "cycle",
  );
  if (active && activeTravelAllowed(air.usable, air.feasibleHours, air.usAqi)) {
    const label = active === "walk" ? "Walk" : "Cycle";
    return modeSwap(
      active,
      `${label} this short trip. AirNow describes walking or cycling when the US AQI is below 100. ${APPLIES}`,
    );
  }
  return null;
}

function combineDriving(
  baseline: number,
  revised: number,
  avoided: number,
): Action {
  return {
    id: "swap-combine-driving",
    category: "swap",
    title: "Combine the drive",
    impact: {
      description: `Avoids ${formatKm(avoided)} vehicle-km. The baseline drive is ${formatKm(baseline)} km and the revised drive is ${formatKm(revised)} km. This is not a measured change in indoor air or citywide AQI.`,
      value: avoided,
      unit: "vehicle-km",
    },
    reasons: [
      {
        id: "vehicle-km",
        text: `The entered baseline drive is ${formatKm(baseline)} km and the revised drive is ${formatKm(revised)} km, so the combined trip avoids ${formatKm(avoided)} vehicle-km. ${APPLIES}`,
      },
    ],
    selectedReasonId: "vehicle-km",
    sources: [WHAT_YOU_CAN_DO],
  };
}

function modeSwap(
  mode: "walk" | "cycle" | "bus" | "metro",
  text: string,
): Action {
  const title =
    mode === "walk"
      ? "Walk this short trip"
      : mode === "cycle"
        ? "Cycle this short trip"
        : mode === "bus"
          ? "Take the bus"
          : "Take the metro";
  return {
    id: `swap-${mode}`,
    category: "swap",
    title,
    impact: {
      description: `${title}. This matches a transport option you listed. It is not a measured change in indoor air, and this plan does not invent vehicle-kilometres for it.`,
    },
    reasons: [
      {
        id:
          mode === "walk" || mode === "cycle"
            ? "active-travel"
            : "transit-mode",
        text,
      },
    ],
    selectedReasonId:
      mode === "walk" || mode === "cycle" ? "active-travel" : "transit-mode",
    sources: [WHAT_YOU_CAN_DO],
  };
}

function formatKm(value: number): string {
  const rounded = Math.round(value * 1000) / 1000;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}
