import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getOrigemCobrancaLabel, outraOrigem } from './origem-cobranca.js';

test('getOrigemCobrancaLabel traduz e mostra valores novos crus', () => {
  assert.equal(getOrigemCobrancaLabel('manual'), 'Manual');
  assert.equal(getOrigemCobrancaLabel('asaas'), 'Asaas');
  assert.equal(getOrigemCobrancaLabel('outra'), 'outra');
  assert.equal(getOrigemCobrancaLabel(null), '—');
});

test('outraOrigem alterna entre manual e asaas', () => {
  assert.equal(outraOrigem('manual'), 'asaas');
  assert.equal(outraOrigem('asaas'), 'manual');
  assert.equal(outraOrigem(undefined), 'asaas');
});
