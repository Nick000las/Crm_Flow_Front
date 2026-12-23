/**
 * @file O build de produção com `/api` na mesma origem, como no Caddy: o prefixo sai e o WebSocket
 * passa. Sem `.env`: nada da máquina entra no build.
 */
import process from 'node:process';

import { defineConfig, mergeConfig } from 'vite';

import base from '../vite.config.js';

export default mergeConfig(
  base,
  defineConfig({
    envDir: false,
    preview: {
      proxy: {
        '/api': {
          target: process.env.E2E_API_URL,
          rewrite: (caminho) => caminho.replace(/^\/api/, ''),
          ws: true,
        },
      },
    },
  }),
);
