import { z } from "zod";
import type { Plan, PlanInput } from "../domain/types";

const selection = z
  .array(z.strictObject({ actionId: z.string(), reasonId: z.string() }))
  .max(80);
const quotaBody = z.object({ result: z.number() });
const geminiBody = z.object({
  candidates: z
    .array(
      z.object({
        content: z.object({
          parts: z.array(z.object({ text: z.string() })).min(1),
        }),
      }),
    )
    .min(1),
});
// One global budget per UTC day across all function instances. First use sets the TTL atomically.
const reserve =
  "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],172800) end; return n";

type Slot = "skip" | "over" | "reserved";

/** INCR the daily key. Over the limit does not refund. A later model failure does. */
async function reserveQuota(
  fetcher: typeof fetch,
  store: URL,
  token: string,
  quotaKey: string,
  limit: number,
): Promise<Slot> {
  const quota = await fetcher(store, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["EVAL", reserve, "1", quotaKey]),
    signal: AbortSignal.timeout(1500),
    cache: "no-store",
    redirect: "error",
  });
  if (!quota.ok) return "skip";
  const count = quotaBody.parse(await quota.json()).result;
  if (!Number.isSafeInteger(count) || count < 1) return "skip";
  if (count > limit) return "over";
  return "reserved";
}

async function callGemini(
  fetcher: typeof fetch,
  plan: Plan,
  input: PlanInput,
  key: string,
  model: string,
) {
  const constraints = {
    audience: input.audience,
    zeroBudget: input.budgetInr === 0,
    equipment: input.equipment,
    transport: input.transport,
    hasFixedCommitments: input.routines.some((routine) => routine.fixed),
  };
  const candidates = plan.actions.map((a) => ({
    actionId: a.id,
    category: a.category,
    impact: a.impact.value,
    unit: a.impact.unit,
    reasons: a.reasons.map((r) => r.id),
  }));
  const response = await fetcher(
    "https://generativelanguage.googleapis.com/v1beta/models/" +
      model +
      ":generateContent",
    {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(6500),
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: {
          parts: [
            {
              text: "Prioritize these feasible actions for the audience. Return a JSON array containing every action exactly once in priority order, each with actionId and one reasonId from its own reasons. Prefer feasible immediate benefits. Return no prose.",
            },
          ],
        },
        contents: [
          { parts: [{ text: JSON.stringify({ constraints, candidates }) }] },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          maxOutputTokens: 2048,
        },
      }),
    },
  );
  if (!response.ok) throw new Error("model");
  const data = geminiBody.parse(await response.json());
  const text = data.candidates[0]?.content.parts[0]?.text;
  if (!text) throw new Error("model");
  const chosen = selection.parse(JSON.parse(text));
  if (
    chosen.length !== plan.actions.length ||
    new Set(chosen.map((c) => c.actionId)).size !== chosen.length
  )
    throw new Error("selection");
  return chosen.map((c) => {
    const action = plan.actions.find((a) => a.id === c.actionId);
    if (!action?.reasons.some((r) => r.id === c.reasonId))
      throw new Error("selection");
    return { ...action, selectedReasonId: c.reasonId };
  });
}

export async function prioritize(
  plan: Plan,
  input: PlanInput,
  env = process.env,
  fetcher = fetch,
) {
  const fallback = { plan, generation: "rules" as const };
  const {
    GEMINI_API_KEY: key,
    GEMINI_MODEL: model,
    UPSTASH_REDIS_REST_URL: redis,
    UPSTASH_REDIS_REST_TOKEN: token,
  } = env;
  const limit = Number(env.AI_DAILY_LIMIT ?? 40);
  if (
    !plan.actions.length ||
    !key ||
    !model ||
    !/^[\w.-]+$/.test(model) ||
    !token ||
    !redis ||
    !Number.isSafeInteger(limit) ||
    limit < 1
  )
    return fallback;
  let store: URL | null = null;
  let quotaKey = "";
  let reserved = false;
  try {
    store = new URL(redis);
    if (store.protocol !== "https:" || !store.hostname.endsWith(".upstash.io"))
      return fallback;
    quotaKey = "bigchill:ai:" + new Date().toISOString().slice(0, 10);
    const slot = await reserveQuota(fetcher, store, token, quotaKey, limit);
    if (slot !== "reserved") return fallback;
    reserved = true;
    const actions = await callGemini(fetcher, plan, input, key, model);
    return { plan: { ...plan, actions }, generation: "ai" as const };
  } catch {
    if (reserved && store && token) {
      await releaseQuota(fetcher, store, token, quotaKey).catch(
        () => undefined,
      );
    }
    return fallback;
  }
}

async function releaseQuota(
  fetcher: typeof fetch,
  store: URL,
  token: string,
  key: string,
) {
  await fetcher(store, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(["DECR", key]),
    signal: AbortSignal.timeout(1500),
    cache: "no-store",
    redirect: "error",
  });
}
