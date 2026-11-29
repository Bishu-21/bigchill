import { describe, expect, it } from "vitest";
import { clientKey, createLimiter } from "./limit";

describe("request limit", () => {
  it("allows thirty calls in a window and the next one after the window", () => {
    let now = 1_000;
    const allow = createLimiter(() => now);
    for (let i = 0; i < 30; i += 1) expect(allow("203.0.113.8")).toBe(true);
    expect(allow("203.0.113.8")).toBe(false);
    expect(allow("203.0.113.9")).toBe(true);
    now += 60_000;
    expect(allow("203.0.113.8")).toBe(true);
  });

  it("ignores a spoofed or oversized forwarding header", () => {
    const spoofed = new Request("https://test/", {
      headers: { "x-forwarded-for": "not an address, 203.0.113.1" },
    });
    const client = new Request("https://test/", {
      headers: { "x-forwarded-for": "203.0.113.5, 10.0.0.1" },
    });
    expect(clientKey(client, false)).toBe("local");
    expect(clientKey(spoofed, true)).toBe("local");
    expect(clientKey(client, true)).toBe("203.0.113.5");
  });
});
