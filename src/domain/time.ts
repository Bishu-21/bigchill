import { DECISION_TABLE } from "./decision-table";

/** Local civil arithmetic. Implements the local-midnight rule without a clock or host zone. */
export const LOCAL_MIDNIGHT = DECISION_TABLE["local-midnight"];

const LOCAL = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

export interface Block {
  start: number;
  end: number;
}

/** Minutes since 1970-01-01T00:00 in the labeled civil calendar. */
export function parseLocalMinutes(value: string): number | null {
  const match = LOCAL.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  if (month < 1 || month > 12 || hour > 23 || minute > 59) return null;
  if (day < 1 || day > daysInMonth(year, month)) return null;
  return civilToUnixDays(year, month, day) * 1440 + hour * 60 + minute;
}

export function formatLocalMinutes(absolute: number): string {
  const days = Math.floor(absolute / 1440);
  const minuteOfDay = absolute - days * 1440;
  const { year, month, day } = unixDaysToCivil(days);
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}T${pad(Math.floor(minuteOfDay / 60))}:${pad(minuteOfDay % 60)}`;
}

export function clockTime(local: string): string {
  return local.slice(11, 16);
}

export function overlaps(
  start: number,
  duration: number,
  blocks: readonly Block[],
): boolean {
  const end = start + duration;
  return blocks.some((block) => start < block.end && block.start < end);
}

/** Hour boundaries from start through latest, inclusive. Windows use an exclusive end. */
export function hourStartsBetween(start: number, latest: number): number[] {
  if (latest < start) return [];
  const starts: number[] = [];
  for (let cursor = Math.ceil(start / 60) * 60; cursor <= latest; cursor += 60)
    starts.push(cursor);
  return starts;
}

export function hoursTouched(start: number, duration: number): number[] {
  const hours = new Set<number>();
  for (let offset = 0; offset < duration; offset += 1) {
    hours.add(Math.floor((start + offset) / 60) * 60);
  }
  return [...hours].sort((left, right) => left - right);
}

function pad(value: number, width = 2): string {
  return String(value).padStart(width, "0");
}

function daysInMonth(year: number, month: number): number {
  const next =
    month === 12
      ? civilToUnixDays(year + 1, 1, 1)
      : civilToUnixDays(year, month + 1, 1);
  return next - civilToUnixDays(year, month, 1);
}

/** Howard Hinnant civil calendar, days since 1970-01-01. */
function civilToUnixDays(year: number, month: number, day: number): number {
  const y = year - (month <= 2 ? 1 : 0);
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const monthShift = month > 2 ? month - 3 : month + 9;
  const doy = Math.floor((153 * monthShift + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

function unixDaysToCivil(days: number): {
  year: number;
  month: number;
  day: number;
} {
  const z = days + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor(
    (doe -
      Math.floor(doe / 1460) +
      Math.floor(doe / 36524) -
      Math.floor(doe / 146096)) /
      365,
  );
  const y = yoe + era * 400;
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const day = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const month = mp + (mp < 10 ? 3 : -9);
  return { year: y + (month <= 2 ? 1 : 0), month, day };
}
