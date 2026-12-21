import { defineConfig, devices } from "@playwright/test";

const PORTA = Number(process.env.SEBO_PLAYWRIGHT_PORT ?? process.env.PLAYWRIGHT_PORT ?? 4700);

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
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      SEBO_EQUIPE_LOGIN_EMAIL: "equipe@teste.local",
      SEBO_EQUIPE_LOGIN_SENHA: "credencial-de-equipe-e2e",
      SEBO_EQUIPE_SESSAO_SEGREDO: "sebo-equipe-teste-segredo-local-com-mais-de-32-bytes",
      SEBO_EQUIPE_LOGIN_NOME: "Equipe E2E",
      SEBO_EQUIPE_MODERADOR_EMAIL: "moderador@teste.local",
      SEBO_EQUIPE_MODERADOR_SENHA: "credencial-moderador-e2e",
      SEBO_EQUIPE_MODERADOR_NOME: "Moderador E2E",
      SEBO_EQUIPE_SUPORTE_EMAIL: "suporte@teste.local",
      SEBO_EQUIPE_SUPORTE_SENHA: "credencial-suporte-e2e",
      SEBO_EQUIPE_SUPORTE_NOME: "Suporte E2E",
    },
  },
});
