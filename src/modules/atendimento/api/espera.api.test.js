/**
 * @file Testa o cliente HTTP da espera para juntar mensagens: rota, método e corpo.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { obterEspera, salvarEspera } from './espera.api.js';

const CAMINHO = '/atendimento/configuracao/espera-para-agrupar';

describe('api da espera para juntar mensagens', () => {
  it('lê em GET e grava em PUT', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho) => chamadas.push(['GET', caminho]),
      put: async (caminho, corpo) => chamadas.push(['PUT', caminho, corpo]),
    };

    await obterEspera(authApi);
    await salvarEspera(authApi, 12);

    assert.deepEqual(chamadas, [
      ['GET', CAMINHO],
      ['PUT', CAMINHO, { segundos: 12 }],
    ]);
  });
});
