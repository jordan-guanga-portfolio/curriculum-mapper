import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.itest.ts'],
    setupFiles: ['src/test/load-env.ts'],
    fileParallelism: false,
  },
})
