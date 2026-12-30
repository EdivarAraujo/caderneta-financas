import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    env: {
      NODE_ENV: 'test',
      JWT_SECRET: 'segredo-de-teste-com-mais-de-16-chars',
    },
    testTimeout: 20000,
  },
});
