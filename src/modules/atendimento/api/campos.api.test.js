/**
 * @file Testa o cliente HTTP dos campos que o bot coleta: rota, método e corpo.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { obterCamposDoBot, salvarCamposDoBot } from './campos.api.js';

describe('api dos campos do bot', () => {
  it('lê e grava em /atendimento/configuracao/campos', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho, options) => chamadas.push(['GET', caminho, options]),
      put: async (caminho, corpo) => chamadas.push(['PUT', caminho, corpo]),
    };

    await obterCamposDoBot(authApi, {});
    await salvarCamposDoBot(authApi, [{ chave: 'nome', obrigatorio: true }]);

    assert.deepEqual(chamadas, [
      ['GET', '/atendimento/configuracao/campos', {}],
      [
        'PUT',
        '/atendimento/configuracao/campos',
        { campos: [{ chave: 'nome', obrigatorio: true }] },
      ],
    ]);
  });
});
