/**
 * @file Testa as regras puras do bloco "Comportamento do bot": leitura defensiva, limites e corpo.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  COMPORTAMENTO_PADRAO,
  corpoDoComportamento,
  erroDosMinutos,
  erroDoTextoDoAviso,
  LIMITES_DO_COMPORTAMENTO,
  mesmoComportamento,
  rascunhoDoValor,
} from './comportamento-do-bot.js';

const VERSAO = 3;
const MINUTOS = 45;

describe('rascunhoDoValor', () => {
  it('sem valor ou fora do formato: tudo desligado, minutos padrão', () => {
    const rascunho = rascunhoDoValor(null);

    assert.equal(rascunho.irritacaoVaiParaHumano, false);
    assert.equal(rascunho.aindaEstaAi.ligado, false);
    assert.equal(rascunho.aindaEstaAi.minutos, String(LIMITES_DO_COMPORTAMENTO.minutosPadrao));
    assert.equal(rascunhoDoValor({ aindaEstaAi: { minutos: 'x' } }).aindaEstaAi.texto, '');
  });

  it('lê o que o back gravou', () => {
    const rascunho = rascunhoDoValor({
      ...COMPORTAMENTO_PADRAO,
      responderCitando: true,
      aindaEstaAi: { ligado: true, minutos: MINUTOS, texto: 'Oi?' },
    });

    const esperado = { ligado: true, minutos: String(MINUTOS), texto: 'Oi?' };

    assert.equal(rascunho.responderCitando, true);
    assert.deepEqual(rascunho.aindaEstaAi, esperado);
  });
});

describe('limites', () => {
  it('minutos: inteiro entre o mínimo e o máximo', () => {
    const { minutosMinimo, minutosMaximo } = LIMITES_DO_COMPORTAMENTO;

    assert.equal(erroDosMinutos(String(minutosMinimo)), null);
    assert.equal(erroDosMinutos(String(minutosMaximo)), null);
    assert.notEqual(erroDosMinutos(String(minutosMinimo - 1)), null);
    assert.notEqual(erroDosMinutos(String(minutosMaximo + 1)), null);
    assert.notEqual(erroDosMinutos('12.5'), null);
    assert.notEqual(erroDosMinutos(''), null);
  });

  it('texto: em branco vale; acima do máximo, não', () => {
    assert.equal(erroDoTextoDoAviso('   '), null);
    assert.notEqual(erroDoTextoDoAviso('x'.repeat(LIMITES_DO_COMPORTAMENTO.textoMaximo + 1)), null);
  });
});

describe('mesmoComportamento e corpo', () => {
  it('espaços nas pontas não contam como mudança', () => {
    const gravado = rascunhoDoValor(COMPORTAMENTO_PADRAO);
    const editado = { ...gravado, aindaEstaAi: { ...gravado.aindaEstaAi, texto: '  ' } };

    assert.equal(mesmoComportamento(gravado, editado), true);
    assert.equal(mesmoComportamento(gravado, { ...gravado, dividirRespostaLonga: true }), false);
  });

  it('o corpo leva números, texto aparado e a versão lida', () => {
    const rascunho = {
      ...rascunhoDoValor(COMPORTAMENTO_PADRAO),
      aindaEstaAi: { ligado: true, minutos: ` ${MINUTOS} `, texto: ' Oi? ' },
    };

    assert.deepEqual(corpoDoComportamento(rascunho, VERSAO), {
      valor: {
        irritacaoVaiParaHumano: false,
        responderCitando: false,
        dividirRespostaLonga: false,
        aindaEstaAi: { ligado: true, minutos: MINUTOS, texto: 'Oi?' },
      },
      versaoAtual: VERSAO,
    });

    assert.equal('versaoAtual' in corpoDoComportamento(rascunho, undefined), false);
  });
});
