import type { RuleId } from "./decision-table";
import type { SourceLink } from "./sources";
import {
  AIR_CLEANERS,
  CLEAN_ROOM,
  INDOOR_PM,
  SCHOOL_ACTIVITY,
} from "./sources";

export interface CatalogEntry {
  id: string;
  title: string;
  appliesWhen: string;
  impact: string;
  reasonId: RuleId;
  minimumBudgetInr: number;
  requires: readonly ("purifier" | "exhaust-fan")[];
  /** No household measurement is attached. Indoor effects stay qualitative. */
  measurement: null;
  sources: readonly SourceLink[];
}

export const INDOOR_CATALOG: readonly CatalogEntry[] = [
  {
    id: "indoor-use-purifier",
    title: "Run the purifier you already have",
    appliesWhen:
      "A purifier is already listed. Run it in the room people use, with doors and windows closed, and do not use an ozone-generating cleaner. No new spending is required. If the closed room becomes too hot, this step does not apply.",
    impact:
      "Running the purifier you already have can lower particles in one room. This plan has no measurement for your rooms, so it does not state an indoor concentration.",
    reasonId: "owned-purifier",
    minimumBudgetInr: 0,
    requires: ["purifier"],
    measurement: null,
    sources: [AIR_CLEANERS, CLEAN_ROOM],
  },
  {
    id: "indoor-use-exhaust",
    title: "Use the exhaust fan while cooking",
    appliesWhen:
      "An exhaust fan is listed and a purifier is not. Use a fan vented outdoors while cooking or frying, and keep windows closed when outdoor particle pollution is high. This does not state an indoor concentration.",
    impact:
      "Venting cooking fumes outdoors can keep extra particles from building up indoors. This plan does not state an indoor concentration.",
    reasonId: "owned-exhaust",
    minimumBudgetInr: 0,
    requires: ["exhaust-fan"],
    measurement: null,
    sources: [INDOOR_PM],
  },
  {
    id: "indoor-close-windows",
    title: "Keep windows closed and avoid adding indoor smoke",
    appliesWhen:
      "No purifier or exhaust fan is listed. This zero-cost step needs no purchase. It still applies when the hourly forecast is missing or stale. If the room becomes too hot with the windows closed, this step does not apply.",
    impact:
      "Keeping outdoor air out and avoiding candles, incense, frying, and smoking can lower indoor particles. This plan has no measurement for your rooms, so it does not state an indoor concentration.",
    reasonId: "zero-cost-indoor",
    minimumBudgetInr: 0,
    requires: [],
    measurement: null,
    sources: [INDOOR_PM, CLEAN_ROOM],
  },
  {
    id: "indoor-school-indoors",
    title: "Keep an indoor room ready for the school",
    appliesWhen:
      "The audience is a school and no purifier is listed. This zero-cost step needs no purchase. Keep one indoor room closed to outdoor air so a flexible activity can move inside or wait. Fixed commitments stay at their original times. If every feasible hour is Unhealthy for Sensitive Groups or worse, use that room or postpone the flexible activity.",
    impact:
      "The school can keep one indoor room closed to outdoor air. Fixed commitments stay at their original times. This plan does not state an indoor concentration.",
    reasonId: "zero-cost-indoor",
    minimumBudgetInr: 0,
    requires: [],
    measurement: null,
    sources: [SCHOOL_ACTIVITY, INDOOR_PM],
  },
  {
    id: "indoor-avoid-smoke",
    title: "Skip candles, incense, frying, and smoking indoors",
    appliesWhen:
      "This zero-cost step needs no equipment and no purchase. It still applies when the hourly forecast is missing or stale. Do not burn candles or incense, smoke, or fry in a closed room while outdoor particle pollution is high.",
    impact:
      "Skipping indoor smoke and frying removes a source the household controls. This plan has no measurement for your rooms, so it does not state an indoor concentration.",
    reasonId: "zero-cost-indoor",
    minimumBudgetInr: 0,
    requires: [],
    measurement: null,
    sources: [INDOOR_PM],
  },
  {
    id: "indoor-consider-purifier",
    title: "Consider a portable air cleaner if the price fits",
    appliesWhen:
      "No purifier is listed and the equipment budget is above zero. This plan does not estimate a price or an indoor result. Skip it when the budget is zero.",
    impact:
      "A portable air cleaner is a possible purchase. This plan does not estimate the price or an indoor concentration.",
    reasonId: "consider-purifier",
    minimumBudgetInr: 1,
    requires: [],
    measurement: null,
    sources: [AIR_CLEANERS],
  },
];

export function catalogEntry(id: string): CatalogEntry {
  const entry = INDOOR_CATALOG.find((item) => item.id === id);
  if (!entry) throw new Error(`Unknown indoor action ${id}`);
  return entry;
}
