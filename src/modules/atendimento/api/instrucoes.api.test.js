/**
 * @file Testa o cliente HTTP das instruções do bot: rota, método e corpo de cada chamada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { obterInstrucoes, salvarInstrucoes } from './instrucoes.api.js';

function authApiFalso() {
  const chamadas = [];

  return {
    chamadas,
    authApi: {
      get: async (caminho, options) => {
        chamadas.push({ metodo: 'GET', caminho, options });

        return { instrucoes: '', limite: 4000 };
      },
      put: async (caminho, corpo) => {
        chamadas.push({ metodo: 'PUT', caminho, corpo });

        return { instrucoes: corpo.instrucoes, limite: 4000 };
      },
    },
  };
}

describe('api das instruções', () => {
  it('lê em GET /atendimento/configuracao/instrucoes', async () => {
    const { authApi, chamadas } = authApiFalso();
    const sinal = new AbortController().signal;

    await obterInstrucoes(authApi, { signal: sinal });

    assert.deepEqual(chamadas, [
      {
        metodo: 'GET',
        caminho: '/atendimento/configuracao/instrucoes',
        options: { signal: sinal },
      },
    ]);
  });

  it('grava em PUT com o texto no corpo', async () => {
    const { authApi, chamadas } = authApiFalso();

    const resposta = await salvarInstrucoes(authApi, 'Seja cordial.');

    assert.deepEqual(chamadas, [
      {
        metodo: 'PUT',
        caminho: '/atendimento/configuracao/instrucoes',
        corpo: { instrucoes: 'Seja cordial.' },
      },
    ]);

    assert.equal(resposta.instrucoes, 'Seja cordial.');
  });
});
