import type { PlanInput } from "@/src/domain/types";

const localDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function indiaDate(now = new Date()): string {
  return localDate.format(now);
}

const localClock = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

export function dateLiveRoutines(
  input: PlanInput,
  now = new Date(),
): PlanInput {
  const [today, time] = localClock.format(now).split(" ");
  if (!today || !time) return input;
  const earliest = input.routines.reduce(
    (start, routine) =>
      routine.windowStart < start ? routine.windowStart : start,
    "9999",
  );
  if (earliest === "9999") return input;
  const planningDay = new Date(today + "T00:00:00Z");
  if (earliest.slice(11) < time)
    planningDay.setUTCDate(planningDay.getUTCDate() + 1);
  const offset =
    +planningDay - Date.parse(earliest.slice(0, 10) + "T00:00:00Z");
  const at = (timestamp: string) =>
    new Date(Date.parse(timestamp + "Z") + offset).toISOString().slice(0, 16);
  return {
    ...input,
    routines: input.routines.map((routine) => ({
      ...routine,
      originalStart: at(routine.originalStart),
      windowStart: at(routine.windowStart),
      windowEnd: at(routine.windowEnd),
    })),
  };
}
