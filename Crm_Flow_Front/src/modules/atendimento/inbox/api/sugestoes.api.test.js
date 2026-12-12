/**
 * @file Testa o cliente HTTP das sugestões de ação do bot: rota, método e corpo de cada chamada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { obterMetricasDeAprovacao } from '../../api/autonomia.api.js';
import { aprovarSugestao, listarSugestoes, rejeitarSugestao } from './sugestoes.api.js';

function authApiFalso() {
  const chamadas = [];
  const registrar = (metodo) => async (caminho, corpoOuOpcoes) => {
    chamadas.push({ metodo, caminho, corpoOuOpcoes });

    return { itens: [] };
  };

  return { chamadas, authApi: { get: registrar('GET'), post: registrar('POST') } };
}

describe('api das sugestões do bot', () => {
  it('lista, aprova e rejeita pelos caminhos da conversa', async () => {
    const { authApi, chamadas } = authApiFalso();

    await listarSugestoes(authApi, 'c 1');
    await aprovarSugestao(authApi, 'c1', 'k1');
    await rejeitarSugestao(authApi, 'c1', 'k1', { motivo: 'outro', texto: 'Teste' });

    assert.deepEqual(
      chamadas.map(({ metodo, caminho }) => [metodo, caminho]),
      [
        ['GET', '/atendimento/conversas/c%201/ferramentas'],
        ['POST', '/atendimento/conversas/c1/ferramentas/k1/aprovar'],
        ['POST', '/atendimento/conversas/c1/ferramentas/k1/rejeitar'],
      ],
    );

    assert.deepEqual(chamadas[2].corpoOuOpcoes, { motivo: 'outro', texto: 'Teste' });
  });

  it('lê as métricas de aprovação na janela pedida (30 dias por padrão)', async () => {
    const { authApi, chamadas } = authApiFalso();

    await obterMetricasDeAprovacao(authApi);
    await obterMetricasDeAprovacao(authApi, { dias: 7 });

    assert.deepEqual(
      chamadas.map((item) => item.caminho),
      [
        '/atendimento/configuracao/ferramentas/metricas?dias=30',
        '/atendimento/configuracao/ferramentas/metricas?dias=7',
      ],
    );
  });
});
