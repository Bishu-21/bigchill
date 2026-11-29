import { buildPlan } from "../../../src/domain/build-plan";
import { getForecast } from "../../../src/server/forecast";
import { prioritize } from "../../../src/server/generation";
import { readInput } from "../../../src/server/input";
import { allowClient, tooMany } from "../../../src/server/limit";

const headers = { "Cache-Control": "private, no-store" };
export async function POST(request: Request) {
  if (!allowClient(request)) return tooMany(headers);
  let payload;
  try {
    payload = await readInput(request);
  } catch {
    return Response.json(
      { error: "Invalid plan request" },
      { status: 400, headers },
    );
  }
  try {
    const { input } = payload;
    const forecast = await getForecast(input.city);
    const plan = buildPlan(input, forecast);
    const result = await prioritize(plan, input);
    return Response.json({ forecast, ...result }, { headers });
  } catch {
    return Response.json(
      { error: "Plan unavailable" },
      { status: 500, headers },
    );
  }
}
