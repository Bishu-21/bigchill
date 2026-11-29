import { afterEach, expect, it, vi } from "vitest";
import { POST } from "../app/api/plan/route";
import { delhiSampleInput } from "../src/fixtures/delhi-sample";
import { getForecast } from "../src/server/forecast";

vi.mock("../src/server/forecast", () => ({ getForecast: vi.fn() }));
afterEach(() => vi.clearAllMocks());
const request = (body: string) =>
  new Request("http://localhost/api/plan", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
it("rejects malformed JSON before contacting a provider", async () => {
  expect((await POST(request("{"))).status).toBe(400);
  expect(getForecast).not.toHaveBeenCalled();
});
it("hides provider failures and returns no internal detail", async () => {
  vi.mocked(getForecast).mockRejectedValue(new Error("token sk-secret"));
  const res = await POST(
    new Request("http://localhost/api/plan", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-forwarded-for": "203.0.113.21",
      },
      body: JSON.stringify({ input: delhiSampleInput, mode: "live" }),
    }),
  );
  expect(res.status).toBe(500);
  expect(await res.json()).toEqual({ error: "Plan unavailable" });
});
it("retains rules-based indoor guidance during an upstream outage", async () => {
  vi.stubEnv("GEMINI_API_KEY", "");
  try {
    vi.mocked(getForecast).mockResolvedValue({
      city: "delhi",
      provenance: "open-meteo",
      timezone: "Asia/Kolkata",
      freshness: "unavailable",
      retrievedAt: null,
      attribution: "Open-Meteo · CAMS",
      hours: [],
    });
    const res = await POST(
      request(JSON.stringify({ input: delhiSampleInput, mode: "live" })),
    );
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toMatchObject({
      generation: "rules",
      forecast: { freshness: "unavailable" },
    });
    expect(data.plan.actions).toEqual(
      expect.arrayContaining([expect.objectContaining({ category: "indoor" })]),
    );
  } finally {
    vi.unstubAllEnvs();
  }
});
