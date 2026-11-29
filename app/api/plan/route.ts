import { buildPlan } from "../../../src/domain/build-plan";
import { delhiSampleForecast } from "../../../src/fixtures/delhi-sample";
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
    const { input, mode } = payload;
    const forecast =
      mode === "sample" ? delhiSampleForecast : await getForecast(input.city);
    const plan = buildPlan(input, forecast);
    const result =
      mode === "sample"
        ? { plan, generation: "rules" as const }
        : await prioritize(plan, input);
    return Response.json({ forecast, ...result }, { headers });
  } catch {
    return Response.json(
      { error: "Plan unavailable" },
      { status: 500, headers },
    );
  }
}
