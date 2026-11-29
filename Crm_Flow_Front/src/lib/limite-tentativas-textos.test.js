import assert from 'node:assert/strict';
import { test } from 'node:test';

import { textoDaEspera, textoDoBotaoBloqueado, TEXTOS_LIMITE } from './limite-tentativas-textos.js';

test('textos fixos batem com o contrato do 429', () => {
  assert.equal(TEXTOS_LIMITE.mensagemPadrao, 'Muitas tentativas. Tente de novo em alguns minutos.');
  assert.equal(TEXTOS_LIMITE.liberado, 'Você já pode tentar de novo.');
  assert.ok(Object.isFrozen(TEXTOS_LIMITE));
});

test('rótulo do botão usa o tempo já formatado', () => {
  assert.equal(textoDoBotaoBloqueado('4:59'), 'Tente de novo em 4:59');
});

test('espera com minutos e segundos', () => {
  assert.equal(textoDaEspera(4, 59), 'Você poderá tentar de novo em 4 minutos e 59 segundos.');
  assert.equal(textoDaEspera(1, 1), 'Você poderá tentar de novo em 1 minuto e 1 segundo.');
});

test('espera só com minutos', () => {
  assert.equal(textoDaEspera(1, 0), 'Você poderá tentar de novo em 1 minuto.');
  assert.equal(textoDaEspera(2, 0), 'Você poderá tentar de novo em 2 minutos.');
});

test('espera só com segundos', () => {
  assert.equal(textoDaEspera(0, 1), 'Você poderá tentar de novo em 1 segundo.');
  assert.equal(textoDaEspera(0, 30), 'Você poderá tentar de novo em 30 segundos.');
});

test('textos nunca falam sobre a existência do e-mail', () => {
  const textos = [
    TEXTOS_LIMITE.mensagemPadrao,
    TEXTOS_LIMITE.liberado,
    textoDoBotaoBloqueado('0:01'),
    textoDaEspera(0, 1),
    textoDaEspera(3, 20),
  ];

  for (const texto of textos) {
    assert.doesNotMatch(texto, /e-?mail|existe|cadastr|conta/i);
  }
});
