/**
 * @file Testa o cliente HTTP das respostas rápidas: rota, método e corpo de cada chamada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  apagarRespostaRapida,
  criarRespostaRapida,
  editarRespostaRapida,
  listarRespostasRapidas,
} from './respostas-rapidas.api.js';

describe('api das respostas rápidas', () => {
  it('lista: só as ativas por padrão, todas quando a gestão pede', async () => {
    const chamadas = [];
    const authApi = { get: async (caminho) => chamadas.push(caminho) };

    await listarRespostasRapidas(authApi);
    await listarRespostasRapidas(authApi, { incluirDesativadas: true });

    assert.deepEqual(chamadas, [
      '/atendimento/respostas-rapidas',
      '/atendimento/respostas-rapidas?incluirDesativadas=true',
    ]);
  });

  it('cria, edita e apaga pelo id codificado', async () => {
    const chamadas = [];
    const registrar = (metodo) => async (caminho, corpo) => chamadas.push([metodo, caminho, corpo]);
    const authApi = {
      post: registrar('POST'),
      patch: registrar('PATCH'),
      delete: registrar('DELETE'),
    };
    const corpo = { atalho: 'ola', titulo: 'Olá', texto: 'Oi' };

    await criarRespostaRapida(authApi, corpo);
    await editarRespostaRapida(authApi, 'a/1', { ativa: false });
    await apagarRespostaRapida(authApi, 'a/1');

    assert.deepEqual(chamadas, [
      ['POST', '/atendimento/respostas-rapidas', corpo],
      ['PATCH', '/atendimento/respostas-rapidas/a%2F1', { ativa: false }],
      ['DELETE', '/atendimento/respostas-rapidas/a%2F1', undefined],
    ]);
  });
});
