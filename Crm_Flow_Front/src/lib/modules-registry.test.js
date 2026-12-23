/**
 * @file Garante que o menu do Kanban só aparece com o módulo `kanban_universal` contratado (chave
 * do back), e continua visível a quem tem o módulo.
 */
import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';

import { createServer } from 'vite';

let server;
let modulosVisiveis;

const DONO_SEM_KANBAN = { id: 'u-1', role: 'DONO', modulosAtivos: ['crm'], featuresAtivas: [] };
const DONO_COM_KANBAN = {
  ...DONO_SEM_KANBAN,
  modulosAtivos: ['crm', 'kanban_universal'],
};

before(async () => {
  server = await createServer({
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, watch: { ignored: ['**'] } },
    appType: 'custom',
  });

  ({ modulosVisiveis } = await server.ssrLoadModule('/src/lib/modules-registry.js'));
});

after(async () => {
  await server?.close();
});

describe('menu do Kanban', () => {
  it('some sem o módulo kanban_universal contratado', () => {
    const chaves = modulosVisiveis(DONO_SEM_KANBAN).map((modulo) => modulo.key);

    assert.ok(!chaves.includes('kanban'));
  });

  it('aparece com o módulo kanban_universal contratado', () => {
    const chaves = modulosVisiveis(DONO_COM_KANBAN).map((modulo) => modulo.key);

    assert.ok(chaves.includes('kanban'));
  });
});
