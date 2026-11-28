import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Todos los archivos comparten la misma base de datos y la vacían al empezar: uno a la vez.
    fileParallelism: false,
  },
});
