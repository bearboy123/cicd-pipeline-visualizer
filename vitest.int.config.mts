import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Integration tests need Docker (Testcontainers). Run with: npm run test:int
export default defineConfig({
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.int.test.ts'],
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
