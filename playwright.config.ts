import { defineConfig, devices } from '@playwright/test';

const port = Number(process.env.PW_PORT ?? 4173);
// Firefox's content sandbox crashes when nested inside another sandbox.
const firefoxLaunch = { env: { ...process.env, MOZ_DISABLE_CONTENT_SANDBOX: '1' }, firefoxUserPrefs: { 'media.volume_scale': '0.0' } };
const chromiumLaunch = { args: ['--mute-audio'] };

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/e2e/global-setup.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  // Most tests start as a returning player who has already seen the first month-end explanation.
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    storageState: { cookies: [], origins: [{ origin: `http://127.0.0.1:${port}`, localStorage: [{ name: 'he.tallyExplained', value: '1' }] }] },
  },
  webServer: {
    command: `npm run build && npx vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
  },
  projects: [
    { name: 'chromium-phone', use: { ...devices['Desktop Chrome'], viewport: { width: 360, height: 640 }, hasTouch: true, launchOptions: chromiumLaunch } },
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, launchOptions: chromiumLaunch } },
    { name: 'webkit-phone', use: { ...devices['Desktop Safari'], viewport: { width: 360, height: 640 }, hasTouch: true } },
    { name: 'webkit-desktop', use: { ...devices['Desktop Safari'], viewport: { width: 1280, height: 800 } } },
    { name: 'firefox-phone', use: { ...devices['Desktop Firefox'], viewport: { width: 360, height: 640 }, launchOptions: firefoxLaunch } },
    { name: 'firefox-desktop', use: { ...devices['Desktop Firefox'], viewport: { width: 1280, height: 800 }, launchOptions: firefoxLaunch } },
  ],
});
