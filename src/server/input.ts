import { z } from "zod";
import { cities } from "../domain/types";

const local = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  .refine((value) => {
    const date = new Date(value + ":00Z");
    return Number.isFinite(+date) && date.toISOString().slice(0, 16) === value;
  });
const routine = z
  .strictObject({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,40}$/),
    label: z.string().trim().min(1).max(80),
    originalStart: local,
    windowStart: local,
    windowEnd: local,
    durationMinutes: z.int().min(1).max(720),
    fixed: z.boolean(),
  })
  .refine((r) => {
    const start = Date.parse(r.originalStart + "Z");
    const end = Date.parse(r.windowEnd + "Z");
    return (
      r.windowStart <= r.originalStart &&
      start + r.durationMinutes * 60000 <= end &&
      end - Date.parse(r.windowStart + "Z") <= 86400000
    );
  });
export const requestSchema = z
  .strictObject({
    mode: z.enum(["sample", "live"]),
    input: z.strictObject({
      city: z.enum(cities),
      audience: z.enum(["family", "school"]),
      routines: z
        .array(routine)
        .min(1)
        .max(12)
        .refine((rs) => new Set(rs.map((r) => r.id)).size === rs.length),
      budgetInr: z.number().min(0).max(1000000),
      equipment: z.array(z.enum(["purifier", "exhaust-fan"])).max(2),
      transport: z
        .array(z.enum(["walk", "cycle", "car", "bus", "metro"]))
        .max(5),
      baselineDrivingKm: z.number().min(0).max(1000).optional(),
      revisedDrivingKm: z.number().min(0).max(1000).optional(),
    }),
  })
  .refine(({ mode, input }) => mode === "live" || input.city === "delhi");

export async function readInput(request: Request) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    throw new Error("type");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("empty");
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let length = 0;
  let body = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > 16384) {
        await reader.cancel();
        throw new Error("size");
      }
      body += decoder.decode(value, { stream: true });
    }
    return requestSchema.parse(JSON.parse(body + decoder.decode()));
  } finally {
    reader.releaseLock();
  }
}
