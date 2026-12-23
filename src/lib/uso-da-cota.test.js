import assert from 'node:assert/strict';
import { test } from 'node:test';

import { larguraDaBarra, nivelDoUso, textoDoPercentual } from './uso-da-cota.js';

test('nivelDoUso: aviso a partir de 80, cheio a partir de 100', () => {
  assert.equal(nivelDoUso(79.99), 'normal');
  assert.equal(nivelDoUso(80), 'aviso');
  assert.equal(nivelDoUso(99.99), 'aviso');
  assert.equal(nivelDoUso(100), 'cheio');
  assert.equal(nivelDoUso(null), 'normal');
});

test('larguraDaBarra e textoDoPercentual', () => {
  assert.equal(larguraDaBarra(130), 100);
  assert.equal(larguraDaBarra(null), 0);
  assert.equal(textoDoPercentual(24.69), '24,69%');
  // Como vem do back (já cortado em 2 casas): nunca arredonda para 100%.
  assert.equal(textoDoPercentual(99.99), '99,99%');
  assert.equal(textoDoPercentual(null), '—');
});
