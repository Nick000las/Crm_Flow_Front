/**
 * @file Testa o cliente HTTP de "O que mais conta" (S2-E06): rota, método e corpo de cada chamada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  obterConfiguracaoDePontuacao,
  preverPontuacao,
  salvarConfiguracaoDePontuacao,
} from './pontuacao.api.js';

function authApiFalso() {
  const chamadas = [];
  const registrar = (metodo) => async (caminho, corpoOuOpcoes, opcoes) => {
    chamadas.push({ metodo, caminho, corpoOuOpcoes, opcoes });

    return { ok: true };
  };

  return {
    chamadas,
    authApi: { get: registrar('GET'), put: registrar('PUT'), post: registrar('POST') },
  };
}

describe('api de O que mais conta', () => {
  it('lê em GET /atendimento/configuracoes/pontuacao', async () => {
    const { authApi, chamadas } = authApiFalso();
    const sinal = new AbortController().signal;

    await obterConfiguracaoDePontuacao(authApi, { signal: sinal });

    assert.equal(chamadas[0].metodo, 'GET');
    assert.equal(chamadas[0].caminho, '/atendimento/configuracoes/pontuacao');
    assert.equal(chamadas[0].corpoOuOpcoes.signal, sinal);
  });

  it('grava em PUT com a versão que o usuário viu', async () => {
    const { authApi, chamadas } = authApiFalso();
    const corpo = { ativo: true, pesos: {}, faixas: [], versaoAtual: 3 };

    await salvarConfiguracaoDePontuacao(authApi, corpo);

    assert.equal(chamadas[0].metodo, 'PUT');
    assert.equal(chamadas[0].caminho, '/atendimento/configuracoes/pontuacao');
    assert.deepEqual(chamadas[0].corpoOuOpcoes, corpo);
  });

  it('a prévia é um POST em /previa e não grava', async () => {
    const { authApi, chamadas } = authApiFalso();

    await preverPontuacao(authApi, { pesos: {}, faixas: [] });

    assert.equal(chamadas[0].metodo, 'POST');
    assert.equal(chamadas[0].caminho, '/atendimento/configuracoes/pontuacao/previa');
  });
});
