import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TEXTOS_CANAIS } from './canais-textos.js';

test('todo texto é string não vazia e sem espaços nas bordas', () => {
  for (const [chave, valor] of Object.entries(TEXTOS_CANAIS)) {
    assert.equal(typeof valor, 'string', `${chave} deve ser string`);
    assert.notEqual(valor.length, 0, `${chave} não pode ser vazio`);
    assert.equal(valor, valor.trim(), `${chave} não pode ter espaços nas bordas`);
  }
});

test('o objeto de textos é congelado', () => {
  assert.equal(Object.isFrozen(TEXTOS_CANAIS), true);
});

test('desativeAntesDeRemover tem o texto esperado', () => {
  assert.equal(TEXTOS_CANAIS.desativeAntesDeRemover, 'Desative o número antes de remover o token.');
});

test('textos da conferência de posse na Meta (R-30)', () => {
  assert.equal(TEXTOS_CANAIS.conferindoNaMeta, 'Conferindo na Meta…');
  assert.match(TEXTOS_CANAIS.avisoConferenciaMeta, /Meta/);

  assert.equal(
    TEXTOS_CANAIS.erroMetaIndisponivel,
    'Não foi possível conferir com a Meta agora, tente de novo.',
  );

  assert.match(TEXTOS_CANAIS.ajudaAtivarAgora, /WABA ID/);
});
