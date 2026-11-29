import { catalogEntry } from "./action-catalog";
import type { Action, PlanInput } from "./types";

export function selectIndoorActions(input: PlanInput): Action[] {
  const budget = finiteBudget(input.budgetInr);
  const hasPurifier = input.equipment.includes("purifier");
  const hasExhaust = input.equipment.includes("exhaust-fan");
  const primary = hasPurifier
    ? "indoor-use-purifier"
    : hasExhaust
      ? "indoor-use-exhaust"
      : input.audience === "school"
        ? "indoor-school-indoors"
        : "indoor-close-windows";
  const actions = [
    toAction(primary, budgetSentence(budget, primary)),
    toAction(
      "indoor-avoid-smoke",
      budgetSentence(budget, "indoor-avoid-smoke"),
    ),
  ];
  const purchase = catalogEntry("indoor-consider-purifier");
  if (!hasPurifier && budget >= purchase.minimumBudgetInr) {
    actions.push(toAction(purchase.id, budgetSentence(budget, purchase.id)));
  }
  return actions;
}

function toAction(id: string, budgetSentence: string): Action {
  const entry = catalogEntry(id);
  return {
    id: entry.id,
    category: "indoor",
    title: entry.title,
    impact: { description: entry.impact },
    reasons: [
      { id: entry.reasonId, text: `${budgetSentence} ${entry.appliesWhen}` },
      {
        id: "qualitative-indoor",
        text: "This plan does not state an indoor concentration because it has no measurement for these rooms.",
      },
    ],
    selectedReasonId: entry.reasonId,
    sources: [...entry.sources],
  };
}

function budgetSentence(budget: number, id: string): string {
  if (id === "indoor-consider-purifier") {
    return `The equipment budget is ${budget} INR, which is above zero.`;
  }
  if (budget === 0)
    return "The equipment budget is 0 INR, so this plan does not suggest a purchase.";
  return "This step does not require a purchase.";
}

function finiteBudget(value: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0)
    return 0;
  return value;
}
