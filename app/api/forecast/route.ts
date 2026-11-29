import { cities, type City } from "../../../src/domain/types";
import { getForecast } from "../../../src/server/forecast";
import { allowClient, tooMany } from "../../../src/server/limit";
export async function GET(request: Request) {
  if (!allowClient(request)) return tooMany();
  const city = new URL(request.url).searchParams.get("city") as City;
  if (!cities.includes(city))
    return Response.json({ error: "Unknown city" }, { status: 400 });
  try {
    const forecast = await getForecast(city);
    return Response.json(forecast, {
      headers: {
        "Cache-Control":
          forecast.freshness === "fresh" ? "public, s-maxage=60" : "no-store",
      },
    });
  } catch {
    return Response.json(
      { error: "Forecast unavailable" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
