import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

// Nur für Tests: `buecher.js?mock` lädt den Datenservice im Mock-Modus.
const mockModus = {
  name: 'mock-modus',
  enforce: 'pre',
  transform(code, id) {
    if (!process.env.VITEST || !id.endsWith('/api/buecher.js?mock')) return null
    return code.replace('export const USE_MOCK = false', 'export const USE_MOCK = true')
  },
}

export default defineConfig({
  plugins: [vue(), mockModus],
  server: {
    port: 5173,
    // Für die spätere Datenbindung: /api an den Flask-Server weiterleiten.
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
  // Tests (npm test): jsdom stellt den Browser nach, ein Backend ist nicht nötig.
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.js'],
    setupFiles: ['tests/setup.js'],
  },
})
