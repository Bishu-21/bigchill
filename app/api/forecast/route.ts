import { cities, type City } from "../../../src/domain/types";
import { getForecast } from "../../../src/server/forecast";
export async function GET(request: Request) {
  const city = new URL(request.url).searchParams.get("city") as City;
  if (!cities.includes(city))
    return Response.json({ error: "Unknown city" }, { status: 400 });
  const forecast = await getForecast(city);
  return Response.json(forecast, {
    headers: {
      "Cache-Control":
        forecast.freshness === "fresh" ? "public, s-maxage=60" : "no-store",
    },
  });
}
