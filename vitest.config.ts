import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@t4g/shared': path.resolve(__dirname, 'packages/shared/src/index.ts'),
      '@t4g/database': path.resolve(__dirname, 'packages/database/src/index.ts'),
      '@t4g/ai': path.resolve(__dirname, 'packages/ai/src/index.ts'),
      '@t4g/news-ingestion': path.resolve(__dirname, 'packages/news-ingestion/src/index.ts'),
      '@t4g/editorial': path.resolve(__dirname, 'packages/editorial/src/index.ts'),
      '@t4g/seo': path.resolve(__dirname, 'packages/seo/src/index.ts'),
      '@t4g/security': path.resolve(__dirname, 'packages/security/src/index.ts'),
      '@t4g/ui': path.resolve(__dirname, 'packages/ui/src/index.ts'),
      '@t4g/automation': path.resolve(__dirname, 'packages/automation/src/index.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
