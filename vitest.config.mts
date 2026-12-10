import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@t4g/shared': path.resolve(import.meta.dirname, 'packages/shared/src/index.ts'),
      '@t4g/database': path.resolve(import.meta.dirname, 'packages/database/src/index.ts'),
      '@t4g/ai': path.resolve(import.meta.dirname, 'packages/ai/src/index.ts'),
      '@t4g/news-ingestion': path.resolve(import.meta.dirname, 'packages/news-ingestion/src/index.ts'),
      '@t4g/editorial': path.resolve(import.meta.dirname, 'packages/editorial/src/index.ts'),
      '@t4g/seo': path.resolve(import.meta.dirname, 'packages/seo/src/index.ts'),
      '@t4g/security': path.resolve(import.meta.dirname, 'packages/security/src/index.ts'),
      '@t4g/ui': path.resolve(import.meta.dirname, 'packages/ui/src/index.ts'),
      '@t4g/automation': path.resolve(import.meta.dirname, 'packages/automation/src/index.ts'),
    },
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
