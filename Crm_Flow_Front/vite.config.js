import path from 'node:path';

import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

import { pwaPlugin } from './build/pwa-plugin.js';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), pwaPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        // Arquivos juntados podem se importar em círculo: garante a ordem original dos módulos.
        strictExecutionOrder: true,
        entryFileNames: 'assets/index-[hash].js',
        chunkFileNames: ({ name }) =>
          name.startsWith('comum~') ? 'assets/comum-[hash].js' : 'assets/[name]-[hash].js',
        // Sem isto, cada tela espera dezenas de arquivos pequenos. A abertura vira um arquivo só, e o
        // que duas ou mais telas dividem se junta em poucos, pelo conjunto de telas que usa.
        codeSplitting: {
          groups: [
            { name: 'inicial', tags: ['$initial'], priority: 3 },
            // Dividido pelos gráficos e pelo canvas das rotinas: junto, um baixaria o outro.
            { name: 'd3', test: /node_modules[\\/]d3-/, priority: 2 },
            {
              name: 'comum',
              minShareCount: 2,
              entriesAware: true,
              entriesAwareMergeThreshold: 40_000,
              priority: 1,
            },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
