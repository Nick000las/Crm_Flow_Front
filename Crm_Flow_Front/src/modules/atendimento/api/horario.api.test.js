/**
 * @file Testa o cliente HTTP do horário de atendimento: rota, método e corpo de cada chamada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { obterHorario, salvarFeriados, salvarSemana } from './horario.api.js';

function authApiFalso() {
  const chamadas = [];

  return {
    chamadas,
    authApi: {
      get: async (caminho) => chamadas.push({ metodo: 'GET', caminho }),
      put: async (caminho, corpo) => chamadas.push({ metodo: 'PUT', caminho, corpo }),
    },
  };
}

describe('api do horário', () => {
  it('lê o horário e grava semana e feriados em rotas separadas', async () => {
    const { authApi, chamadas } = authApiFalso();
    const semana = [{ dia: 1, intervalos: [{ inicio: '08:00', fim: '24:00' }] }];
    const feriados = [{ data: '2026-12-25', nome: 'Natal', repetir: true }];

    await obterHorario(authApi);
    await salvarSemana(authApi, semana);
    await salvarFeriados(authApi, feriados);

    assert.deepEqual(chamadas, [
      { metodo: 'GET', caminho: '/atendimento/configuracao/horario' },
      { metodo: 'PUT', caminho: '/atendimento/configuracao/horario', corpo: { semana } },
      {
        metodo: 'PUT',
        caminho: '/atendimento/configuracao/horario/feriados',
        corpo: { feriados },
      },
    ]);
  });
});
