import { defineConfig } from '@playwright/test'

const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const appBasePath = process.env.GH_PAGES === 'true' ? '/ghar-saathi/' : '/'
const previewUrl = `http://127.0.0.1:4174${appBasePath}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: previewUrl,
    browserName: 'chromium',
    headless: true,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `${npmCommand} run preview -- --host 127.0.0.1 --port 4174 --strictPort`,
    url: previewUrl,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
})
