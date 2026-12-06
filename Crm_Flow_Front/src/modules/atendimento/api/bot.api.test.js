/**
 * @file Testa o cliente HTTP da chave do bot: rota, método e corpo de cada chamada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { definirBotDoCanal, definirBotGeral, obterConfiguracaoBot } from './bot.api.js';

function authApiFalso() {
  const chamadas = [];
  const registrar = (metodo) => async (caminho, corpo, options) => {
    chamadas.push({ metodo, caminho, corpo, options });

    return { ligado: true, canais: [] };
  };

  return {
    chamadas,
    authApi: {
      get: async (caminho, options) => {
        chamadas.push({ metodo: 'GET', caminho, options });

        return { ligado: false, canais: [] };
      },
      put: registrar('PUT'),
    },
  };
}

describe('api do bot', () => {
  it('lê a configuração em GET /atendimento/configuracao/bot', async () => {
    const { authApi, chamadas } = authApiFalso();
    const sinal = new AbortController().signal;

    await obterConfiguracaoBot(authApi, { signal: sinal });

    assert.deepEqual(chamadas, [
      { metodo: 'GET', caminho: '/atendimento/configuracao/bot', options: { signal: sinal } },
    ]);
  });

  it('liga e desliga o geral com PUT { ligado }', async () => {
    const { authApi, chamadas } = authApiFalso();

    await definirBotGeral(authApi, true);

    assert.equal(chamadas[0].metodo, 'PUT');
    assert.equal(chamadas[0].caminho, '/atendimento/configuracao/bot');
    assert.deepEqual(chamadas[0].corpo, { ligado: true });
  });

  it('liga e desliga um canal com PUT na rota do canal', async () => {
    const { authApi, chamadas } = authApiFalso();

    await definirBotDoCanal(authApi, 'abc-123', false);

    assert.equal(chamadas[0].metodo, 'PUT');
    assert.equal(chamadas[0].caminho, '/atendimento/configuracao/bot/canais/abc-123');
    assert.deepEqual(chamadas[0].corpo, { ligado: false });
  });
});
