import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  // La 3D logicielle de la machine de test est lente quand plusieurs essais tournent ensemble.
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:1420',
    locale: 'fr-FR',
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
    launchOptions: {
      args: [
        '--use-gl=angle',
        '--use-angle=swiftshader',
        '--enable-unsafe-swiftshader',
        '--ignore-gpu-blocklist',
      ],
    },
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 1420 --strictPort',
    url: 'http://127.0.0.1:1420',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
