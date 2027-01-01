import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  base: process.env.GH_PAGES === 'true' ? '/ghar-saathi/' : '/',
  plugins: [react(), tailwindcss()],
  preview: { headers: { Vary: 'Origin' } },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    exclude: [...configDefaults.exclude, 'e2e/**'],
    restoreMocks: true,
    clearMocks: true,
  },
})
