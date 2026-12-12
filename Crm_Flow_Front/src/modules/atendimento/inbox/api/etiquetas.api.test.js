/**
 * @file Testa o cliente HTTP das etiquetas de conversa: rota, método e corpo de cada chamada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  criarEtiqueta,
  editarEtiqueta,
  etiquetarConversa,
  listarEtiquetas,
  tirarEtiquetaDaConversa,
} from './etiquetas.api.js';

const CONVERSA = 'c1';
const ETIQUETA = 'e/1';

describe('api das etiquetas de conversa', () => {
  it('lista o catálogo: só as ativas por padrão, todas quando a gestão pede', async () => {
    const chamadas = [];
    const authApi = { get: async (caminho) => chamadas.push(caminho) };

    await listarEtiquetas(authApi);
    await listarEtiquetas(authApi, { incluirDesativadas: true });

    assert.deepEqual(chamadas, [
      '/atendimento/etiquetas',
      '/atendimento/etiquetas?incluirDesativadas=true',
    ]);
  });

  it('cria em POST e edita em PATCH, com o id escapado', async () => {
    const chamadas = [];
    const authApi = {
      post: async (caminho, corpo) => chamadas.push(['POST', caminho, corpo]),
      patch: async (caminho, corpo) => chamadas.push(['PATCH', caminho, corpo]),
    };

    await criarEtiqueta(authApi, { nome: 'Dúvida', cor: 'azul' });
    await editarEtiqueta(authApi, ETIQUETA, { ativa: false });

    assert.deepEqual(chamadas, [
      ['POST', '/atendimento/etiquetas', { nome: 'Dúvida', cor: 'azul' }],
      ['PATCH', '/atendimento/etiquetas/e%2F1', { ativa: false }],
    ]);
  });

  it('põe em PUT e tira em DELETE na conversa', async () => {
    const chamadas = [];
    const authApi = {
      put: async (caminho, corpo) => chamadas.push(['PUT', caminho, corpo]),
      delete: async (caminho) => chamadas.push(['DELETE', caminho]),
    };

    await etiquetarConversa(authApi, CONVERSA, ETIQUETA);
    await tirarEtiquetaDaConversa(authApi, CONVERSA, ETIQUETA);

    const caminho = '/atendimento/conversas/c1/etiquetas/e%2F1';

    assert.deepEqual(chamadas, [
      ['PUT', caminho, {}],
      ['DELETE', caminho],
    ]);
  });
});
