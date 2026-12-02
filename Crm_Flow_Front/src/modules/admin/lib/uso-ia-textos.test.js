import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TEXTOS_USO_IA_ADMIN } from './uso-ia-textos.js';

test('todo texto é string não vazia e sem espaços nas bordas', () => {
  for (const [chave, valor] of Object.entries(TEXTOS_USO_IA_ADMIN)) {
    assert.equal(typeof valor, 'string', chave);
    assert.equal(valor, valor.trim(), chave);
    assert.ok(valor.length > 0, chave);
  }
});

test('o objeto de textos é congelado', () => {
  assert.equal(Object.isFrozen(TEXTOS_USO_IA_ADMIN), true);
});
