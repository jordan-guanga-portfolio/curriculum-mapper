import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  resolve: {
    alias: {
      // server-only's default export throws outside React server; point to
      // the no-op empty.js so integration tests can import server modules.
      'server-only': path.resolve(
        __dirname,
        'node_modules/server-only/empty.js',
      ),
      '@': path.resolve(__dirname, 'src'),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.itest.ts'],
    setupFiles: ['src/test/load-env.ts'],
    fileParallelism: false,
  },
})
