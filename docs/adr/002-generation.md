# Restrict generation to eligible actions and reasons

The deterministic engine supplies all candidate actions, units, sources and reason text. Gemini receives an audience, action IDs, categories, impacts and allowable reason IDs. It returns a complete ordered permutation and one reason ID per action. Validation rejects unknown, duplicate, missing or incompatible selections. This keeps model-generated claims out of public-health guidance.

Reserve each paid call atomically in Redis before generation. Quota outages disable paid calls. Reserving before a provider timeout consumes budget but bounds actual calls across instances. Missing credentials, timeout or invalid output return the original rules plan. Household requests and raw model output are never logged by these adapters.
