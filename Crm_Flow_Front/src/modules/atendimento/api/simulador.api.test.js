/**
 * @file Testa o cliente HTTP do simulador: rota, método e corpo de cada chamada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { listarCatalogoDoSimulador, simularRodada } from './simulador.api.js';

describe('api do simulador', () => {
  it('roda a conversa em POST /atendimento/simulador', async () => {
    const chamadas = [];
    const authApi = { post: async (...args) => chamadas.push(args) };
    const corpo = { historico: [{ direcao: 'entrada', texto: 'Oi' }], modoIa: 'shadow' };

    await simularRodada(authApi, corpo);

    assert.deepEqual(chamadas, [['/atendimento/simulador', corpo]]);
  });

  it('lê só os itens ativos do catálogo, até o limite do simulador', async () => {
    const chamadas = [];
    const authApi = { get: async (...args) => chamadas.push(args) };
    const opcoes = { signal: new AbortController().signal };

    await listarCatalogoDoSimulador(authApi, opcoes);

    assert.deepEqual(chamadas, [['/crm/catalogo?ativo=true&limite=50', opcoes]]);
  });
});
