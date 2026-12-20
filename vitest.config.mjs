import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: [
      'test/**/*.test.mjs',
      'conformance/**/*.test.mjs',
      'harness/**/*.test.mjs',
      'kit/**/*.test.mjs',
      'tree/{l0,l1,l2,l3,l4,l5}/*/*.test.mjs',
    ],
  },
});
