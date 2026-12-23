/**
 * @file Testa o cliente HTTP das automações: rotas, métodos e corpo.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  decidirExecucaoDeAutomacao,
  listarExecucoesDeAutomacao,
  obterGatilhosDoFunil,
  salvarGatilhosDoFunil,
} from './automacoes.api.js';

describe('api das automações', () => {
  it('lê e grava os gatilhos do funil, lista e decide execuções', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho) => chamadas.push(['GET', caminho]),
      put: async (caminho, corpo) => chamadas.push(['PUT', caminho, corpo]),
      post: async (caminho) => chamadas.push(['POST', caminho]),
    };
    const corpo = { gatilhos: [], versaoAtual: 2 };

    await obterGatilhosDoFunil(authApi, 'p1');
    await salvarGatilhosDoFunil(authApi, 'p1', corpo);
    await listarExecucoesDeAutomacao(authApi, { pipelineId: 'p1', estado: undefined, limite: 20 });
    await decidirExecucaoDeAutomacao(authApi, 'e1', 'aprovar');

    assert.deepEqual(chamadas, [
      ['GET', '/automacoes/gatilhos?pipelineId=p1'],
      ['PUT', '/automacoes/funis/p1/gatilhos', corpo],
      ['GET', '/automacoes/execucoes?pipelineId=p1&limite=20'],
      ['POST', '/automacoes/execucoes/e1/aprovar'],
    ]);
  });
});
