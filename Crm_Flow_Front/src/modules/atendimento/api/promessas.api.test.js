/**
 * @file Testa o cliente HTTP das promessas proibidas: rota, método e corpo.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { obterPromessas, salvarPromessas } from './promessas.api.js';

const CAMINHO = '/atendimento/configuracao/promessas-proibidas';

describe('api das promessas proibidas', () => {
  it('lê em GET e grava em PUT', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho) => chamadas.push(['GET', caminho]),
      put: async (caminho, corpo) => chamadas.push(['PUT', caminho, corpo]),
    };

    await obterPromessas(authApi);
    await salvarPromessas(authApi, ['frete grátis']);

    assert.deepEqual(chamadas, [
      ['GET', CAMINHO],
      ['PUT', CAMINHO, { promessas: ['frete grátis'] }],
    ]);
  });
});
