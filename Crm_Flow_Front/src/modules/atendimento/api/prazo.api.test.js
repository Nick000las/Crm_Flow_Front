/**
 * @file Testa o cliente HTTP do prazo de aprovação: rota, método e corpo.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { obterPrazoDeAprovacao, salvarPrazoDeAprovacao } from './prazo.api.js';

const CAMINHO = '/atendimento/configuracao/prazo-aprovacao';

describe('api do prazo de aprovação', () => {
  it('lê em GET e grava em PUT com prazo e ação', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho) => chamadas.push(['GET', caminho]),
      put: async (caminho, corpo) => chamadas.push(['PUT', caminho, corpo]),
    };

    await obterPrazoDeAprovacao(authApi);
    await salvarPrazoDeAprovacao(authApi, { prazoMinutos: 30, acao: 'avisar' });

    assert.deepEqual(chamadas, [
      ['GET', CAMINHO],
      ['PUT', CAMINHO, { prazoMinutos: 30, acao: 'avisar' }],
    ]);
  });
});
