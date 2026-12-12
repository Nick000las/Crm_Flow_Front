/**
 * @file Testa a leitura da Pontuação da conversa (S2-E06): rota por pessoa e em lote por ids.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { obterPontuacaoDaPessoa, obterPontuacoesEmLote } from './pontuacao.api.js';

function authApiFalso() {
  const chamadas = [];

  return {
    chamadas,
    authApi: {
      get: async (caminho) => {
        chamadas.push(caminho);

        return { itens: {} };
      },
    },
  };
}

describe('api da pontuação da conversa', () => {
  it('lê por pessoa, escapando o id', async () => {
    const { authApi, chamadas } = authApiFalso();

    await obterPontuacaoDaPessoa(authApi, 'l 1');

    assert.equal(chamadas[0], '/crm/leads/l%201/pontuacao-da-conversa');
  });

  it('lê em lote com os ids separados por vírgula, sem repetir', async () => {
    const { authApi, chamadas } = authApiFalso();

    await obterPontuacoesEmLote(authApi, ['a', 'b', 'a']);

    assert.equal(chamadas[0], '/crm/pontuacao-da-conversa?leadIds=a%2Cb');
  });

  it('corta em 100 ids e, sem ids, nem chama o back', async () => {
    const { authApi, chamadas } = authApiFalso();
    const ids = Array.from({ length: 130 }, (_valor, indice) => `id${indice}`);

    await obterPontuacoesEmLote(authApi, ids);

    assert.equal(decodeURIComponent(chamadas[0]).split('=')[1].split(',').length, 100);
    assert.deepEqual(await obterPontuacoesEmLote(authApi, []), { itens: {} });
    assert.equal(chamadas.length, 1);
  });
});
