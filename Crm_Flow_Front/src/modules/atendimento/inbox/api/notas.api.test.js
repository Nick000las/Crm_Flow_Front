/**
 * @file Testa o cliente HTTP das notas internas e da menção a colega.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { criarNota, listarColegasParaMencao, listarNotas } from './notas.api.js';

describe('api das notas internas', () => {
  it('lê as notas e os colegas pela conversa', async () => {
    const chamadas = [];
    const authApi = { get: async (caminho) => chamadas.push(caminho) };

    await listarNotas(authApi, 'c/1');
    await listarColegasParaMencao(authApi, 'c/1');

    assert.deepEqual(chamadas, [
      '/atendimento/conversas/c%2F1/notas',
      '/atendimento/conversas/c%2F1/colegas-para-mencao',
    ]);
  });

  it('grava a nota com o texto e os ids mencionados', async () => {
    const chamadas = [];
    const authApi = { post: async (caminho, corpo) => chamadas.push([caminho, corpo]) };

    await criarNota(authApi, 'c1', { texto: 'Oi @Ana', mencoes: ['u1'] });

    assert.deepEqual(chamadas, [
      ['/atendimento/conversas/c1/notas', { texto: 'Oi @Ana', mencoes: ['u1'] }],
    ]);
  });
});
