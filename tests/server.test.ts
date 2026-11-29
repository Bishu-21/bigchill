import { describe, expect, it, vi } from "vitest";
import { createForecastService } from "../src/server/forecast";
import { prioritize } from "../src/server/generation";
import { delhiSampleInput } from "../src/fixtures/delhi-sample";
import { readInput } from "../src/server/input";
import type { Plan } from "../src/domain/types";
import { GET } from "../app/api/forecast/route";

const inputRequest = (body: string) =>
  new Request("https://test/api/plan", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
describe("request boundary", () => {
  it("accepts golden input and rejects out-of-window and oversized requests", async () => {
    const payload = {
      input: structuredClone(delhiSampleInput),
      mode: "live",
    };
    expect(
      (await readInput(inputRequest(JSON.stringify(payload)))).input,
    ).toEqual(payload.input);
    const pickup = payload.input.routines[0];
    if (!pickup) throw new Error("missing pickup");
    pickup.durationMinutes = 60;
    await expect(
      readInput(inputRequest(JSON.stringify(payload))),
    ).rejects.toThrow();
    await expect(readInput(inputRequest(" ".repeat(17000)))).rejects.toThrow();
  });
  it("rejects unknown cities", async () =>
    expect(
      (await GET(new Request("https://test/api/forecast?city=x"))).status,
    ).toBe(400));
  it("stops a burst from one address", async () => {
    const call = () =>
      GET(
        new Request("https://test/api/forecast?city=nope", {
          headers: { "x-forwarded-for": "203.0.113.44" },
        }),
      );
    for (let i = 0; i < 30; i += 1) expect((await call()).status).toBe(400);
    const blocked = await call();
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).toBe("60");
    expect(await blocked.json()).toEqual({ error: "Too many requests" });
  });
});
it("coalesces reads, preserves zero and null, distinguishes stale from expired", async () => {
  let clock = 0;
  const transport = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(
      Response.json({
        hourly: {
          time: ["2026-11-29T10:00"],
          pm2_5: [0],
          us_aqi: [null],
        },
      }),
    )
    .mockRejectedValue(new Error("offline"));
  const get = createForecastService(transport, () => clock);
  const [a, b] = await Promise.all([get("delhi"), get("delhi")]);
  expect(a).toEqual(b);
  expect(a.hours[0]).toMatchObject({ pm25: 0, usAqi: null });
  await get("delhi");
  expect(transport).toHaveBeenCalledTimes(1);
  clock = 900001;
  expect((await get("delhi")).freshness).toBe("stale");
  clock = 3600000;
  expect((await get("delhi")).hours).toEqual([]);
});

const plan: Plan = {
  actions: [
    {
      id: "indoors",
      category: "indoor",
      title: "Indoor option",
      impact: { description: "Qualitative benefit" },
      reasons: [{ id: "budget", text: "Within budget" }],
      selectedReasonId: "budget",
      sources: [],
    },
  ],
};
const env = {
  ...process.env,
  GEMINI_API_KEY: "test",
  GEMINI_MODEL: "test",
  UPSTASH_REDIS_REST_URL: "https://test.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "test",
  AI_DAILY_LIMIT: "1",
};
it.each([
  ["indoors", "budget", "ai"],
  ["other", "budget", "rules"],
  ["indoors", "unverified", "rules"],
])(
  "validates model selection %s / %s",
  async (actionId, reasonId, expected) => {
    const transport = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(Response.json({ result: 1 }))
      .mockResolvedValueOnce(
        Response.json({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify([{ actionId, reasonId }]) }],
              },
            },
          ],
        }),
      );
    expect(
      (await prioritize(plan, delhiSampleInput, env, transport)).generation,
    ).toBe(expected);
  },
);
it("does not call the model when the quota store is not Upstash HTTPS", async () => {
  const transport = vi.fn<typeof fetch>();
  expect(
    (
      await prioritize(
        plan,
        delhiSampleInput,
        { ...env, UPSTASH_REDIS_REST_URL: "http://evil.example/redis" },
        transport,
      )
    ).generation,
  ).toBe("rules");
  expect(transport).not.toHaveBeenCalled();
});
it.each([2, null])("fails closed on quota failure %s", async (result) => {
  const transport = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ result }));
  expect(
    (await prioritize(plan, delhiSampleInput, env, transport)).generation,
  ).toBe("rules");
  expect(transport).toHaveBeenCalledTimes(1);
});
