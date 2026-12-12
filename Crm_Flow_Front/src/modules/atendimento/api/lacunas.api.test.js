/**
 * @file Testa o cliente HTTP das perguntas sem resposta: rota, método e corpo.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ACOES_DA_LACUNA, decidirLacuna, listarLacunas } from './lacunas.api.js';

const BASE = '/atendimento/conhecimento/lacunas';

describe('api das perguntas sem resposta', () => {
  it('lista em GET com a situação na query', async () => {
    const chamadas = [];
    const authApi = { get: async (caminho) => chamadas.push(['GET', caminho]) };

    await listarLacunas(authApi, 'aberta');
    await listarLacunas(authApi, 'resolvida');

    assert.deepEqual(chamadas, [
      ['GET', `${BASE}?situacao=aberta`],
      ['GET', `${BASE}?situacao=resolvida`],
    ]);
  });

  it('decide em POST /:id/:acao e codifica o id', async () => {
    const chamadas = [];
    const authApi = { post: async (caminho, corpo) => chamadas.push(['POST', caminho, corpo]) };

    await decidirLacuna(authApi, 'a/b', ACOES_DA_LACUNA.IGNORAR);
    await decidirLacuna(authApi, 'x1', ACOES_DA_LACUNA.RESOLVER);
    await decidirLacuna(authApi, 'x1', ACOES_DA_LACUNA.REABRIR);

    assert.deepEqual(chamadas, [
      ['POST', `${BASE}/a%2Fb/ignorar`, {}],
      ['POST', `${BASE}/x1/resolver`, {}],
      ['POST', `${BASE}/x1/reabrir`, {}],
    ]);
  });
});
