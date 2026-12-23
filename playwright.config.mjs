import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:5173';

export default defineConfig({
  testDir: './test',
  use: { baseURL, viewport: { width: 800, height: 600 } },
  webServer: {
    command: 'vite --host 127.0.0.1 --port 5173 --strictPort',
    url: baseURL + '/test/fixture.html'
  }
});
