// Playwright settings. Tests run hidden (headless) in Chromium only,
// against a local copy of the site started by tests/serve.js.
const { defineConfig, devices } = require('@playwright/test');

const PORT = 4173;
const SHOP = `http://127.0.0.1:${PORT}/ga4-ecommerce-tracking-demo/shop/`;
const ON_CI = !!process.env.CI;   // GitHub Actions sets CI=true

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: true,
  // No retries anywhere: a test that fails once is reported as failed.
  retries: 0,
  // And if retries are ever turned on, a test that only passes on a second try still fails the run.
  failOnFlakyTests: true,
  // On GitHub Actions also write an HTML report (playwright-report/), kept when a test fails.
  reporter: ON_CI ? [['list'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: SHOP,
    headless: true,
    trace: 'retain-on-failure'
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } }
  ],
  webServer: {
    command: `node tests/serve.js`,
    url: SHOP + 'index.html',
    env: { PORT: String(PORT) },
    reuseExistingServer: false,
    timeout: 15000
  }
});
