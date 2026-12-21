import { defineConfig } from '@playwright/test';

if (!process.env.BRUNO_PACKAGED_EXECUTABLE) {
  throw new Error('Set BRUNO_PACKAGED_EXECUTABLE to the native packaged app executable');
}

export default defineConfig({
  testDir: './e2e/tests/platform',
  testMatch: 'packaged.spec.ts',
  workers: 1,
  timeout: 120000,
  retries: 0,
  forbidOnly: !!process.env.CI,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { trace: 'retain-on-failure' }
});
