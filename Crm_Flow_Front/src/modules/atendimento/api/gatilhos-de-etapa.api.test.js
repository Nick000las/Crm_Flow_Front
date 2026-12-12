/**
 * @file Testa o cliente HTTP dos gatilhos de etapa: rota, método e corpo.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { obterGatilhosDeEtapa, salvarGatilhosDeEtapa } from './gatilhos-de-etapa.api.js';

const CAMINHO = '/atendimento/configuracao/gatilhos-de-etapa';

describe('api dos gatilhos de etapa', () => {
  it('lê em GET e grava em PUT com a lista e a versão lida', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho) => chamadas.push(['GET', caminho]),
      put: async (caminho, corpo) => chamadas.push(['PUT', caminho, corpo]),
    };
    const corpo = {
      etapas: [{ pipelineId: 'p1', etapa: 'proposta', pararBot: true, rotinaId: null }],
      versaoAtual: 3,
    };

    await obterGatilhosDeEtapa(authApi);
    await salvarGatilhosDeEtapa(authApi, corpo);

    assert.deepEqual(chamadas, [
      ['GET', CAMINHO],
      ['PUT', CAMINHO, corpo],
    ]);
  });
});
