import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globalSetup: ['./tests/globalSetup.ts'],
    setupFiles: ['./tests/setup.ts'],
    // Todos os testes usam o mesmo banco; rodar um arquivo por vez evita interferência.
    fileParallelism: false,
    testTimeout: 20_000,
  },
});
