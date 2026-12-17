import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['scripts/**/*.test.mjs', 'harness/**/*.test.mjs', 'kit/**/*.test.mjs', 'tree/{l0,l1}/*/*.test.mjs'] },
});
