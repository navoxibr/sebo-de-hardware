import { defineConfig, devices } from "@playwright/test";

const PORTA_MOCK = Number(process.env.SEBO_PLAYWRIGHT_PORT ?? 4700);
const PORTA_API = Number(process.env.SEBO_PLAYWRIGHT_API_PORT ?? 4701);
const URL_MOCK = `http://localhost:${PORTA_MOCK}`;
const URL_API = `http://localhost:${PORTA_API}`;

const apiEnv = {
  url: process.env.SEBO_API_URL?.trim(),
  chave: process.env.SEBO_API_PUBLISHABLE_KEY?.trim(),
  regiao: process.env.SEBO_API_REGION_ID?.trim(),
  seedId: process.env.SEBO_E2E_API_SEED_ID?.trim(),
};
const apiConfigurada = Object.values(apiEnv).every(Boolean);

const servidorMock = {
  command: `pnpm exec next start -p ${PORTA_MOCK}`,
  url: URL_MOCK,
  reuseExistingServer: false,
  timeout: 120_000,
  env: {
    SEBO_API_MODO: "mock",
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
};

const servidores = [
  servidorMock,
  ...(apiConfigurada
    ? [
        {
          command: `pnpm exec next start -p ${PORTA_API}`,
          url: URL_API,
          reuseExistingServer: false,
          timeout: 120_000,
          env: {
            SEBO_API_MODO: "http",
            SEBO_API_URL: apiEnv.url!,
            SEBO_API_PUBLISHABLE_KEY: apiEnv.chave!,
            SEBO_API_REGION_ID: apiEnv.regiao!,
            SEBO_E2E_API_SEED_ID: apiEnv.seedId!,
          },
        },
      ]
    : []),
];

/** A suíte padrão usa mocks. `pnpm test:e2e:api` seleciona os casos reais marcados. */
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: 3,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: {
    locale: "pt-BR",
    trace: "retain-on-failure",
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_PATH
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH }
      : {},
  },
  projects: [
    {
      name: "mock",
      testIgnore: "**/api/**",
      use: {
        ...devices["Desktop Chrome"],
        baseURL: URL_MOCK,
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "api",
      testDir: "./tests/e2e/api",
      use: {
        ...devices["Desktop Chrome"],
        baseURL: URL_API,
        viewport: { width: 1440, height: 900 },
      },
    },
  ],
  webServer: servidores,
});
