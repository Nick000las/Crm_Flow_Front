import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MOTIVO_MAX, validarMotivo } from './motivo.js';

test('validarMotivo conta sem os espaços das pontas', () => {
  assert.ok('erro' in validarMotivo('   curto    '));
  assert.deepEqual(validarMotivo('  dez letras  '), { motivo: 'dez letras' });
});

test('validarMotivo recusa acima do máximo', () => {
  assert.ok('erro' in validarMotivo('a'.repeat(MOTIVO_MAX + 1)));
  assert.ok('motivo' in validarMotivo('a'.repeat(MOTIVO_MAX)));
  assert.ok('erro' in validarMotivo(undefined));
});
