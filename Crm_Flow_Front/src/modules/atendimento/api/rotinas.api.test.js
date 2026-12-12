/**
 * @file Testa o cliente HTTP das rotinas do bot: rota, método e corpo de cada chamada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  apagarRotina,
  criarRotina,
  definirRotinaAtiva,
  editarRotina,
  listarFerramentasDoBot,
  listarModelosDeRotina,
  listarRotinas,
  listarVersoesDaRotina,
  preverRotina,
} from './rotinas.api.js';

function authApiFalso() {
  const chamadas = [];
  const registrar = (metodo) => async (caminho, segundo) => {
    chamadas.push({ metodo, caminho, segundo });

    return {};
  };

  return {
    chamadas,
    authApi: {
      get: registrar('GET'),
      post: registrar('POST'),
      put: registrar('PUT'),
      delete: registrar('DELETE'),
    },
  };
}

describe('api das rotinas', () => {
  it('lê a lista, as ferramentas e o histórico em GET', async () => {
    const { authApi, chamadas } = authApiFalso();

    await listarRotinas(authApi);
    await listarFerramentasDoBot(authApi);
    await listarVersoesDaRotina(authApi, 'r 1');
    await listarModelosDeRotina(authApi);

    assert.deepEqual(
      chamadas.map(({ metodo, caminho }) => [metodo, caminho]),
      [
        ['GET', '/atendimento/configuracao/rotinas'],
        ['GET', '/atendimento/configuracao/ferramentas'],
        ['GET', '/atendimento/configuracao/rotinas/r%201/versoes'],
        ['GET', '/atendimento/configuracao/rotinas/modelos'],
      ],
    );
  });

  it('cria, edita, liga, apaga e pré-visualiza nas rotas do contrato', async () => {
    const { authApi, chamadas } = authApiFalso();

    await criarRotina(authApi, { titulo: 'A' });
    await editarRotina(authApi, 'r1', { titulo: 'B', versao: 2 });
    await definirRotinaAtiva(authApi, 'r1', true);
    await apagarRotina(authApi, 'r1');
    await preverRotina(authApi, { titulo: 'A' });

    assert.deepEqual(chamadas, [
      { metodo: 'POST', caminho: '/atendimento/configuracao/rotinas', segundo: { titulo: 'A' } },
      {
        metodo: 'PUT',
        caminho: '/atendimento/configuracao/rotinas/r1',
        segundo: { titulo: 'B', versao: 2 },
      },
      {
        metodo: 'PUT',
        caminho: '/atendimento/configuracao/rotinas/r1/ativa',
        segundo: { ativa: true },
      },
      { metodo: 'DELETE', caminho: '/atendimento/configuracao/rotinas/r1', segundo: undefined },
      {
        metodo: 'POST',
        caminho: '/atendimento/configuracao/rotinas/previa',
        segundo: { titulo: 'A' },
      },
    ]);
  });
});
