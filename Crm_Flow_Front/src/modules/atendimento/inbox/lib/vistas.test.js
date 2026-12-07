/**
 * @file Testes da memória de conversas vistas.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

import { registrarVista } from './avisos.js';

test('registrarVista guarda a mensagem e devolve o mesmo objeto se nada mudou', () => {
  const a = registrarVista({}, 'c1', 'm1');

  assert.deepEqual(a, { c1: 'm1' });
  assert.equal(registrarVista(a, 'c1', 'm1'), a);
  assert.deepEqual(registrarVista(a, 'c1', 'm2'), { c1: 'm2' });
});

test('registrarVista descarta as mais antigas além do limite', () => {
  let vistas = {};

  for (let i = 0; i < 205; i += 1) {
    vistas = registrarVista(vistas, `c${i}`, `m${i}`);
  }

  assert.equal(Object.keys(vistas).length, 200);
  assert.equal(vistas.c0, undefined);
  assert.equal(vistas.c204, 'm204');
});
