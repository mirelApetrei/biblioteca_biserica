// Worker tests run in plain Node (Hono is tested through app.request()).
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { environment: 'node', include: ['{src,test}/**/*.test.ts'] },
});
