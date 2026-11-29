const WINDOW_MS = 60_000;
const LIMIT = 30;
const MAX_KEYS = 2000;

export function clientKey(
  request: Request,
  trustForwarded = process.env.VERCEL === "1" || process.env.VITEST === "true",
): string {
  if (!trustForwarded) return "local";
  const first =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  if (!/^[0-9a-fA-F:.]+$/.test(first) || first.length > 64) return "local";
  return first;
}

export function createLimiter(now: () => number = Date.now) {
  const hits = new Map<string, { start: number; count: number }>();
  return function allow(key: string): boolean {
    const time = now();
    const row = hits.get(key);
    if (!row || time - row.start >= WINDOW_MS) {
      if (!row && hits.size >= MAX_KEYS) {
        const oldest = hits.keys().next().value;
        if (oldest) hits.delete(oldest);
      }
      hits.set(key, { start: time, count: 1 });
      return true;
    }
    if (row.count >= LIMIT) return false;
    row.count += 1;
    return true;
  };
}

const allow = createLimiter();

export function allowClient(request: Request): boolean {
  return allow(clientKey(request));
}

export function tooMany(headers: Record<string, string> = {}) {
  return Response.json(
    { error: "Too many requests" },
    { status: 429, headers: { ...headers, "Retry-After": "60" } },
  );
}
