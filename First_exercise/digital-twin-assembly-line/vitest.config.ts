import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    exclude: ['node_modules/**', 'dist/**', 'code/backend/dist-server/**', 'testing/tests/e2e/**'],
  },
})
