import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rotuloDosDias, TEXTOS_INATIVIDADE } from './inatividade-textos.js';

test('TEXTOS_INATIVIDADE é congelado e todo valor é string não vazia', () => {
  assert.equal(Object.isFrozen(TEXTOS_INATIVIDADE), true);

  for (const valor of Object.values(TEXTOS_INATIVIDADE)) {
    assert.equal(typeof valor, 'string');
    assert.notEqual(valor.trim(), '');
  }
});

test('rotuloDosDias monta o aria-label com o nome do status', () => {
  assert.equal(rotuloDosDias('Novo'), 'Dias sem interação até Novo esfriar');
});
