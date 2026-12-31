import { defineConfig } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  fullyParallel: true,
  // Rendering runs on the CPU here, so more workers would only starve each other.
  workers: 3,
  use: {
    baseURL: `http://localhost:${PORT}`,
    // Most tests look for the Finnish texts; the language test sets its own locale.
    locale: 'fi-FI',
    viewport: { width: 960, height: 540 },
    launchOptions: { args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] },
  },
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    port: PORT,
  },
});
