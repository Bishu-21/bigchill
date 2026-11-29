// Run against a freshly started local production server with no previous plan request.
import { chromium } from "@playwright/test";
import { delhiSampleInput } from "../src/fixtures/delhi-sample.ts";

const base = `http://127.0.0.1:${Number(process.env.BIGCHILL_TEST_PORT ?? 3100)}`;
const samples = [];
for (let i = 0; i < 11; i++) {
  const start = performance.now();
  const res = await fetch(base + "/api/plan", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ mode: "sample", input: delhiSampleInput }),
  });
  if (!res.ok) throw new Error("Sample request failed: " + res.status);
  await res.json();
  samples.push(performance.now() - start);
}
const browser = await chromium.launch({
  channel: process.env.BIGCHILL_BROWSER_CHANNEL,
});
try {
  const page = await browser.newPage();
  await page.goto(base);
  await page.waitForLoadState("networkidle");
  const jsTransferBytes = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .filter((entry) => new URL(entry.name).pathname.endsWith(".js"))
      .reduce((total, entry) => total + entry.transferSize, 0),
  );
  console.log(
    JSON.stringify(
      {
        environment: process.platform,
        node: process.version,
        path: "production localhost /api/plan sample",
        firstRequestMs: samples[0],
        warmMs: samples.slice(1),
        initialJsTransferBytes: jsTransferBytes,
        browserLoads: 1,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
}
