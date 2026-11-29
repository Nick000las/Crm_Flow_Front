import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TEXTOS_ARMAZENAMENTO } from './armazenamento-textos.js';

test('todo texto é uma string não vazia', () => {
  for (const [chave, valor] of Object.entries(TEXTOS_ARMAZENAMENTO)) {
    assert.equal(typeof valor, 'string', `${chave} deve ser string`);
    assert.equal(valor.trim().length > 0, true, `${chave} não pode ser vazio`);
  }
});

test('o objeto de textos é congelado', () => {
  assert.equal(Object.isFrozen(TEXTOS_ARMAZENAMENTO), true);
});

test('o alerta de cota cheia explica que arquivos novos ficam indisponíveis', () => {
  assert.ok(TEXTOS_ARMAZENAMENTO.alertaCheio.includes('arquivos novos ficam indisponíveis'));
});
