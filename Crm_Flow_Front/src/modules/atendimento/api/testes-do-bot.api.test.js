/**
 * @file Testa o cliente HTTP dos testes do bot: rotas, métodos e corpos (a confirmação do custo
 * vai sempre; id vai codificado).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  apagarCasoDeTeste,
  criarCasoDeTeste,
  definirCasoAtivo,
  definirNumeroDeTeste,
  editarCasoDeTeste,
  executarCasosDeTeste,
  listarCasosDeTeste,
  listarRespostasDoWhatsappDeTeste,
  obterConferenciaDaConfiguracao,
  obterEstimativaDosTestes,
  obterExecucaoDeTeste,
  obterNumeroDeTeste,
  obterSituacaoDosTestes,
  publicarBot,
  removerNumeroDeTeste,
} from './testes-do-bot.api.js';

const BASE = '/atendimento/configuracao/testes-do-bot';

describe('api dos testes do bot', () => {
  it('usa a rota e o método de cada operação', async () => {
    const chamadas = [];
    const registrar = (metodo) => async (caminho, corpo) => chamadas.push([metodo, caminho, corpo]);
    const authApi = {
      get: async (caminho) => chamadas.push(['GET', caminho]),
      post: registrar('POST'),
      put: registrar('PUT'),
      delete: async (caminho) => chamadas.push(['DELETE', caminho]),
    };

    await obterSituacaoDosTestes(authApi);
    await obterEstimativaDosTestes(authApi);
    await listarCasosDeTeste(authApi);
    await criarCasoDeTeste(authApi, { titulo: 'Preço' });
    await editarCasoDeTeste(authApi, 'c/1', { titulo: 'Preço', versao: 2 });
    await definirCasoAtivo(authApi, 'c1', false);
    await apagarCasoDeTeste(authApi, 'c1');
    await executarCasosDeTeste(authApi);
    await executarCasosDeTeste(authApi, { tipo: 'publicacao' });
    await obterExecucaoDeTeste(authApi, 'e1');
    await obterConferenciaDaConfiguracao(authApi);

    await publicarBot(authApi, {
      execucaoId: 'e1',
      confirmarReprovados: true,
      confirmarAvisos: true,
    });

    assert.deepEqual(chamadas, [
      ['GET', BASE],
      ['GET', `${BASE}/estimativa`],
      ['GET', `${BASE}/casos`],
      ['POST', `${BASE}/casos`, { titulo: 'Preço' }],
      ['PUT', `${BASE}/casos/c%2F1`, { titulo: 'Preço', versao: 2 }],
      ['PUT', `${BASE}/casos/c1/ativo`, { ativo: false }],
      ['DELETE', `${BASE}/casos/c1`],
      ['POST', `${BASE}/execucoes`, { confirmaCusto: true, tipo: 'manual' }],
      ['POST', `${BASE}/execucoes`, { confirmaCusto: true, tipo: 'publicacao' }],
      ['GET', `${BASE}/execucoes/e1`],
      ['GET', `${BASE}/conferencia`],
      [
        'POST',
        `${BASE}/publicacoes`,
        { execucaoId: 'e1', confirmarReprovados: true, confirmarAvisos: true },
      ],
    ]);
  });
});

describe('api do número de teste (S2-A17)', () => {
  it('usa as rotas do número de teste e das respostas', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho) => chamadas.push(['GET', caminho]),
      put: async (caminho, corpo) => chamadas.push(['PUT', caminho, corpo]),
      delete: async (caminho) => chamadas.push(['DELETE', caminho]),
    };

    await obterNumeroDeTeste(authApi);
    await definirNumeroDeTeste(authApi, '5511912345678');
    await removerNumeroDeTeste(authApi);
    await listarRespostasDoWhatsappDeTeste(authApi);

    assert.deepEqual(chamadas, [
      ['GET', `${BASE}/whatsapp-de-teste`],
      ['PUT', `${BASE}/whatsapp-de-teste`, { numero: '5511912345678' }],
      ['DELETE', `${BASE}/whatsapp-de-teste`],
      ['GET', `${BASE}/whatsapp-de-teste/respostas`],
    ]);
  });
});
