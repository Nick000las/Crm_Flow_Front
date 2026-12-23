import process from 'node:process';

import { defineConfig } from '@playwright/test';

if (!process.env.E2E_APP_URL) {
  throw new Error('Use `pnpm test:e2e:real`: ele sobe o back, semeia e chama o Playwright.');
}

export default defineConfig({
  testDir: '.',
  outputDir: '../test-results/e2e-real',
  // Um banco só para todos os testes.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never', outputFolder: '../playwright-report' }]]
    : 'list',
  use: {
    baseURL: process.env.E2E_APP_URL,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    // O service worker esconderia as respostas do Playwright.
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    viewport: { width: 1440, height: 900 },
    // Outro Chromium, sem baixar o do Playwright.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH || undefined },
  },
});
