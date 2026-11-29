import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
    include: ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/types/**',
        'src/lib/providers/types.ts',
        // Next.js root layout uses next/font/google loader which is a build-time framework entry
        'src/app/layout.tsx',
      ],
      thresholds: {
        statements: 90,
        branches: 86,
        functions: 90,
        lines: 90,
        'src/lib/aqi/**': {
          statements: 99,
          branches: 92,
          functions: 100,
          lines: 99,
        },
        'src/lib/advice/**': {
          statements: 99,
          branches: 91,
          functions: 100,
          lines: 99,
        },
        'src/lib/providers/**': {
          statements: 98,
          branches: 84,
          functions: 100,
          lines: 98,
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
