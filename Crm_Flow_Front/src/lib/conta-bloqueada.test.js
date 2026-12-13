import assert from 'node:assert/strict';
import { test } from 'node:test';

import { avisoDoLogout, ehContaCancelada, MOTIVO_CONTA_CANCELADA } from './conta-bloqueada.js';

test('reconhece a conta cancelada só no 403 com o código', () => {
  assert.equal(ehContaCancelada({ status: 403, code: 'TENANT_CANCELADO' }), true);
  assert.equal(ehContaCancelada({ status: 401, code: 'TENANT_CANCELADO' }), false);
  assert.equal(ehContaCancelada({ status: 403, code: 'FORBIDDEN' }), false);
  assert.equal(ehContaCancelada(null), false);
});

test('aviso depois do fim da janela', () => {
  assert.match(avisoDoLogout(MOTIVO_CONTA_CANCELADA), /prazo/);
  assert.equal(avisoDoLogout(null), null);
});
