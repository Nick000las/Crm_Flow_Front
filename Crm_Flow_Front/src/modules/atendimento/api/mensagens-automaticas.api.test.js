/**
 * @file Testa o cliente HTTP das mensagens automáticas: rota, método e corpo de cada chamada.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  obterMensagensAutomaticas,
  salvarMensagensAutomaticas,
} from './mensagens-automaticas.api.js';

const CAMINHO = '/atendimento/configuracao/mensagens-automaticas';

describe('api das mensagens automáticas', () => {
  it('lê em GET e grava em PUT com o corpo inteiro', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho) => chamadas.push(['GET', caminho]),
      put: async (caminho, corpo) => chamadas.push(['PUT', caminho, corpo]),
    };
    const corpo = {
      boasVindas: 'Olá!',
      foraDoHorario: '',
      inatividade: '',
      inatividadeHoras: null,
    };

    await obterMensagensAutomaticas(authApi);
    await salvarMensagensAutomaticas(authApi, corpo);

    assert.deepEqual(chamadas, [
      ['GET', CAMINHO],
      ['PUT', CAMINHO, corpo],
    ]);
  });
});
