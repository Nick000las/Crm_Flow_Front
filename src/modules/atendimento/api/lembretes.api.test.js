/**
 * @file Testa o cliente HTTP dos lembretes da agenda: rotas, métodos, corpo e ids na consulta.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { listarEstadoDosLembretes, obterLembretes, salvarLembretes } from './lembretes.api.js';

const BASE = '/atendimento/lembretes';

describe('api dos lembretes da agenda', () => {
  it('lê e grava a configuração', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho) => chamadas.push(['GET', caminho]),
      put: async (caminho, corpo) => chamadas.push(['PUT', caminho, corpo]),
    };
    const corpo = { lembrete: '2h' };

    await obterLembretes(authApi);
    await salvarLembretes(authApi, corpo);

    assert.deepEqual(chamadas, [
      ['GET', `${BASE}/configuracao`],
      ['PUT', `${BASE}/configuracao`, corpo],
    ]);
  });

  it('consulta o estado das reservas pelos ids separados por vírgula', async () => {
    const chamadas = [];
    const authApi = { get: async (caminho) => chamadas.push(caminho) };

    await listarEstadoDosLembretes(authApi, ['a', 'b']);

    assert.deepEqual(chamadas, [`${BASE}/reservas?ids=a,b`]);
  });
});
