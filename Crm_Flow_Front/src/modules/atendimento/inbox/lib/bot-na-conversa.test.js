import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { devolverAoBot, obterBotDaConversa, pausarBot } from '../api/bot-na-conversa.api.js';
import { inboxKeys } from '../query-keys.js';
import {
  esperaAteFimDaPausa,
  mostrarFaixaDoBot,
  rotuloDoFimDaPausa,
  rotuloDoPrazo,
  textoDeQuemResponde,
  textoDoBot,
} from './bot-na-conversa.js';

const AGORA = new Date(2026, 11, 8, 10, 0, 0);
const DAQUI_A_UMA_HORA = new Date(2026, 11, 8, 11, 0, 0).toISOString();
const AMANHA = new Date(2026, 11, 9, 9, 30, 0).toISOString();

/** @param {object} [extra] */
const bot = (extra = {}) => ({
  conversaId: 'c1',
  ligado: true,
  modoIa: 'shadow',
  calado: false,
  motivo: null,
  pausa: null,
  devolvido: null,
  aguardandoHumano: false,
  humanoNaConversa: false,
  pausadoPorLoop: false,
  podeDevolver: false,
  podePausar: true,
  ...extra,
});

describe('faixa do bot', () => {
  it('aparece com o bot ligado e a conversa não encerrada', () => {
    assert.equal(mostrarFaixaDoBot(bot()), true);
    assert.equal(mostrarFaixaDoBot(bot({ ligado: false })), false);
    assert.equal(mostrarFaixaDoBot(bot({ motivo: 'conversa_resolvida' })), false);
    assert.equal(mostrarFaixaDoBot(undefined), false);
    // Resposta sem o formato (back antigo ou mock): não aparece.
    assert.equal(mostrarFaixaDoBot(/** @type {any} */ ([])), false);
  });

  it('texto: ativo por modo, calado por motivo e pausado com prazo e quem pausou', () => {
    assert.match(textoDoBot(bot(), AGORA), /rascunhos/);
    assert.match(textoDoBot(bot({ modoIa: 'autopilot' }), AGORA), /responde sozinho/);

    assert.match(
      textoDoBot(bot({ calado: true, motivo: 'humano_na_conversa' }), AGORA),
      /uma pessoa respondeu/,
    );

    assert.match(
      textoDoBot(bot({ calado: true, motivo: 'aguardando_humano' }), AGORA),
      /aguarda uma pessoa/,
    );

    const pausado = bot({
      calado: true,
      motivo: 'pausado',
      pausa: { ate: DAQUI_A_UMA_HORA, por: { id: 'u1', nome: 'Bia' } },
    });

    assert.equal(textoDoBot(pausado, AGORA), 'Bot pausado até 11:00 por Bia');
  });

  it('fim da pausa: só a hora hoje; dia e hora em outro dia', () => {
    assert.equal(rotuloDoFimDaPausa(DAQUI_A_UMA_HORA, AGORA), '11:00');
    assert.match(rotuloDoFimDaPausa(AMANHA, AGORA), /09\/12/);
    assert.equal(rotuloDoFimDaPausa('x', AGORA), '');
  });

  it('prazos', () => {
    assert.deepEqual([30, 60, 240, 1440].map(rotuloDoPrazo), [
      '30 minutos',
      '1 hora',
      '4 horas',
      '24 horas',
    ]);
  });

  it('relê o estado logo depois que a pausa vence', () => {
    const pausado = bot({ pausa: { ate: DAQUI_A_UMA_HORA, por: null } });

    assert.equal(esperaAteFimDaPausa(pausado, AGORA), 3_601_000);
    assert.equal(esperaAteFimDaPausa(bot(), AGORA), null);
  });
});

describe('api do bot na conversa', () => {
  it('GET, devolver e pausar nas rotas do back', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho, options) => chamadas.push(['GET', caminho, options]),
      post: async (caminho, corpo) => chamadas.push(['POST', caminho, corpo]),
    };
    const sinal = new AbortController().signal;

    await obterBotDaConversa(authApi, 'c 1', { signal: sinal });
    await devolverAoBot(authApi, 'c1');
    await pausarBot(authApi, 'c1', 60);

    assert.deepEqual(chamadas, [
      ['GET', '/atendimento/conversas/c%201/bot', { signal: sinal }],
      ['POST', '/atendimento/conversas/c1/bot/devolver', {}],
      ['POST', '/atendimento/conversas/c1/bot/pausar', { minutos: 60 }],
    ]);
  });

  it('a query do bot fica sob a conversa (os avisos da conversa a invalidam)', () => {
    const prefixo = inboxKeys.conversa('c1');

    assert.deepEqual(inboxKeys.bot('c1').slice(0, prefixo.length), prefixo);
  });
});

describe('quem responde (S2-AJ04)', () => {
  /** @param {object} quem */
  const comQuem = (quem) =>
    bot({ quemResponde: { observa: false, motivo: 'Motivo do back.', ...quem } });

  it('diz quem responde e o motivo em linguagem simples, separado da etapa', () => {
    assert.equal(
      textoDeQuemResponde(comQuem({ responde: 'humano', regraAplicada: 'etapa_parar_bot' })),
      'Quem responde: a equipe · o negócio entrou numa etapa do funil que para o bot',
    );

    assert.equal(
      textoDeQuemResponde(comQuem({ responde: 'bot', regraAplicada: 'bot_ativo' })),
      'Quem responde: o bot · ele responde sozinho',
    );

    assert.equal(
      textoDeQuemResponde(comQuem({ responde: 'humano', regraAplicada: 'observacao' })),
      'Quem responde: a equipe · modo observação: o bot só registra o que responderia',
    );
  });

  it('regra que o front não conhece: usa o motivo do back', () => {
    assert.equal(
      textoDeQuemResponde(comQuem({ responde: 'humano', regraAplicada: 'regra_nova' })),
      'Quem responde: a equipe · Motivo do back.',
    );
  });

  it('back sem o campo (versão anterior): nada', () => {
    assert.equal(textoDeQuemResponde(bot()), null);
    assert.equal(textoDeQuemResponde(undefined), null);
  });
});
