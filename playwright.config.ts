import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

export const OUTBOX = path.resolve("test-results-outbox.jsonl");

/**
 * Testes ponta a ponta: `npm run test:e2e`
 * Precisam do banco (DATABASE_URL no .env) e do app rodando (sobe sozinho com `npm run start`).
 */
export default defineConfig({
  testDir: "./tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  use: { baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000", trace: "retain-on-failure" },
  projects: [
    { name: "computador", use: { ...devices["Desktop Chrome"], viewport: { width: 1500, height: 950 } } },
    { name: "celular", use: { ...devices["Pixel 7"] }, testMatch: /navegacao\.spec\.ts/ },
  ],
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run start",
        url: "http://localhost:3000/login",
        reuseExistingServer: true,
        timeout: 120_000,
        // E-mails (ex.: redefinir senha) vão para um arquivo em vez de serem enviados.
        env: { MAIL_OUTBOX_FILE: OUTBOX },
      },
});
