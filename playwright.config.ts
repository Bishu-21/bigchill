import { defineConfig } from "@playwright/test";
const port = Number(process.env.BIGCHILL_TEST_PORT ?? 3100);
const baseURL = `http://127.0.0.1:${port}`;
const command = process.env.BIGCHILL_TEST_DEV ? "dev" : "start";
export default defineConfig({
  testMatch: ["**/tests/ui/**/*.spec.ts", "**/tests/browser/**/*.spec.ts"],
  use: { baseURL, channel: process.env.BIGCHILL_BROWSER_CHANNEL },
  webServer: {
    command: `npm run ${command} -- --port ${port}`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120000,
  },
});
