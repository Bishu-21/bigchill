# Use regional modeled forecasts with explicit age

Open-Meteo exposes hourly PM2.5 and US AQI. Request three days of local hours from fixed city coordinates. Display Asia/Kolkata timestamps and provider attribution. Regional outdoor averages support time comparisons. They cannot establish street-level or indoor concentrations.

Reuse city data for 15 minutes per warm instance and coalesce concurrent reads. On refresh failure a previous result under one hour old is stale. Older data yields unavailable with empty hours. A cold instance has no previous result. The sample fixture is separately labeled and never substitutes for a failed live request.

[Provider documentation and CAMS attribution](https://open-meteo.com/en/docs/air-quality-api)
