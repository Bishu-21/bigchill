import { buildPlan } from "../../../src/domain/build-plan";
import { delhiSampleForecast } from "../../../src/fixtures/delhi-sample";
import { getForecast } from "../../../src/server/forecast";
import { prioritize } from "../../../src/server/generation";
import { readInput } from "../../../src/server/input";

const headers = { "Cache-Control": "private, no-store" };
export async function POST(request: Request) {
  let payload;
  try {
    payload = await readInput(request);
  } catch {
    return Response.json(
      { error: "Invalid plan request" },
      { status: 400, headers },
    );
  }
  const { input, mode } = payload;
  const forecast =
    mode === "sample" ? delhiSampleForecast : await getForecast(input.city);
  const plan = buildPlan(input, forecast);
  const result =
    mode === "sample"
      ? { plan, generation: "rules" }
      : await prioritize(plan, input);
  return Response.json({ forecast, ...result }, { headers });
}
