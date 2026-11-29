import type { PlanInput, Routine } from "@/src/domain/types";

export function patchRoutine(
  input: PlanInput,
  id: string,
  patch: Partial<Routine>,
): PlanInput {
  return {
    ...input,
    routines: input.routines.map((routine) =>
      routine.id === id ? { ...routine, ...patch } : routine,
    ),
  };
}

export function withClock(
  current: string,
  hhmm: string,
  today: string,
): string | null {
  if (!/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const date = /^\d{4}-\d{2}-\d{2}T/.test(current)
    ? current.slice(0, 11)
    : `${today}T`;
  return `${date}${hhmm}`;
}

export function finiteKm(value: string): number | undefined | null {
  if (value.trim() === "") return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1000) return null;
  return parsed;
}
