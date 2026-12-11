import assert from 'node:assert/strict';
import { test } from 'node:test';

import { opcoesDeNovoStatus, TENANT_STATUS_OPTIONS } from './tenant-status.js';

test('opcoesDeNovoStatus tira o status atual', () => {
  assert.deepEqual(opcoesDeNovoStatus('active'), ['trial', 'past_due', 'suspenso', 'cancelado']);
});

test('opcoesDeNovoStatus com status desconhecido oferece todos', () => {
  assert.deepEqual(opcoesDeNovoStatus('outro'), TENANT_STATUS_OPTIONS);
  assert.deepEqual(opcoesDeNovoStatus(null), TENANT_STATUS_OPTIONS);
});
