/**
 * @file Testa o cliente HTTP da autonomia do bot: rota, método e corpo de cada chamada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  definirAutonomia,
  definirObservacao,
  definirTetoDeDesconto,
  listarHistoricoDeAutonomia,
  obterAutonomia,
} from './autonomia.api.js';

function authApiFalso() {
  const chamadas = [];

  return {
    chamadas,
    authApi: {
      get: async (caminho, options) => {
        chamadas.push({ metodo: 'GET', caminho, options });

        return { itens: [] };
      },
      put: async (caminho, corpo) => {
        chamadas.push({ metodo: 'PUT', caminho, corpo });

        return { itens: [] };
      },
    },
  };
}

describe('api da autonomia do bot', () => {
  it('lê as ações em GET /atendimento/configuracao/ferramentas', async () => {
    const { authApi, chamadas } = authApiFalso();
    const sinal = new AbortController().signal;

    await obterAutonomia(authApi, { signal: sinal });

    assert.deepEqual(chamadas, [
      {
        metodo: 'GET',
        caminho: '/atendimento/configuracao/ferramentas',
        options: { signal: sinal },
      },
    ]);
  });

  it('muda o nível com PUT { autonomia } na rota da ação', async () => {
    const { authApi, chamadas } = authApiFalso();

    await definirAutonomia(authApi, 'mover_etapa', 'sombra');

    assert.equal(chamadas[0].metodo, 'PUT');
    assert.equal(chamadas[0].caminho, '/atendimento/configuracao/ferramentas/mover_etapa');
    assert.deepEqual(chamadas[0].corpo, { autonomia: 'sombra' });
  });

  it('codifica o nome da ação na rota', async () => {
    const { authApi, chamadas } = authApiFalso();

    await definirAutonomia(authApi, 'a/b', 'desligado');

    assert.equal(chamadas[0].caminho, '/atendimento/configuracao/ferramentas/a%2Fb');
  });

  it('liga a observação com PUT { ligado }', async () => {
    const { authApi, chamadas } = authApiFalso();

    await definirObservacao(authApi, true);

    assert.equal(chamadas[0].caminho, '/atendimento/configuracao/observacao');
    assert.deepEqual(chamadas[0].corpo, { ligado: true });
  });

  it('grava o teto de desconto com PUT', async () => {
    const { authApi, chamadas } = authApiFalso();

    await definirTetoDeDesconto(authApi, { percentualMaximo: 12.5 });

    assert.equal(chamadas[0].caminho, '/atendimento/configuracao/teto-desconto');
    assert.deepEqual(chamadas[0].corpo, { percentualMaximo: 12.5 });
  });

  it('lê o histórico com o limite pedido', async () => {
    const { authApi, chamadas } = authApiFalso();

    await listarHistoricoDeAutonomia(authApi);
    await listarHistoricoDeAutonomia(authApi, { limite: 5 });

    assert.equal(chamadas[0].caminho, '/atendimento/configuracao/ferramentas/historico?limite=20');
    assert.equal(chamadas[1].caminho, '/atendimento/configuracao/ferramentas/historico?limite=5');
  });
});
