# Security

Report supported-branch vulnerabilities privately through GitHub private vulnerability reporting once enabled. The owner must enable the reporting channel or supply a monitored private contact before publication. Do not post secrets or private household information in issues.

The app sends `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, and a Permissions-Policy that disables camera, microphone, and geolocation. `X-Powered-By` is off.

Keep Gemini and Redis credentials in server environment variables. Rotate exposed tokens and review provider usage. The live route caps request size, validates ranges and reserves quota before paid calls. Each address may send 30 plan or forecast requests per minute; the 31st receives HTTP 429 and `Retry-After: 60`. Unexpected provider failures return a fixed message and no internal detail. The public budget is shared across users, so one user can exhaust it. Rules-based plans remain available. Deployment owners should review provider quotas, platform logs and retention before opening public access.
