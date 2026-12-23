/**
 * @file Testa o cliente HTTP da chave "entender documentos": rota, método e corpo.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { obterEntenderDocumentos, salvarEntenderDocumentos } from './entender-documentos.api.js';

const CAMINHO = '/atendimento/configuracao/entender-documentos';

describe('api de entender documentos', () => {
  it('lê em GET e grava em PUT com { ligado }', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho) => chamadas.push(['GET', caminho]),
      put: async (caminho, corpo) => chamadas.push(['PUT', caminho, corpo]),
    };

    await obterEntenderDocumentos(authApi);
    await salvarEntenderDocumentos(authApi, true);

    assert.deepEqual(chamadas, [
      ['GET', CAMINHO],
      ['PUT', CAMINHO, { ligado: true }],
    ]);
  });
});
