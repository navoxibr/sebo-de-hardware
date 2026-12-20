import { defineConfig, devices } from "@playwright/test";

const PORTA = Number(process.env.PLAYWRIGHT_PORT) || 4700;

/**
 * Suíte e2e sobre o build de produção. Rode `pnpm build` antes.
 * Se o Chromium do Playwright não estiver instalado, aponte um já existente:
 *   PLAYWRIGHT_CHROMIUM_PATH=/caminho/do/chrome pnpm test:e2e
 */
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: 3,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORTA}`,
    locale: "pt-BR",
    trace: "retain-on-failure",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH }
      : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `pnpm exec next start -p ${PORTA}`,
    url: `http://localhost:${PORTA}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
