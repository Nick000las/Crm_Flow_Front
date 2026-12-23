/**
 * @file Testa o cliente HTTP da chave "entender imagens": rota, método e corpo.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { obterEntenderImagens, salvarEntenderImagens } from './entender-imagens.api.js';

const CAMINHO = '/atendimento/configuracao/entender-imagens';

describe('api de entender imagens', () => {
  it('lê em GET e grava em PUT com { ligado }', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho) => chamadas.push(['GET', caminho]),
      put: async (caminho, corpo) => chamadas.push(['PUT', caminho, corpo]),
    };

    await obterEntenderImagens(authApi);
    await salvarEntenderImagens(authApi, true);

    assert.deepEqual(chamadas, [
      ['GET', CAMINHO],
      ['PUT', CAMINHO, { ligado: true }],
    ]);
  });
});
