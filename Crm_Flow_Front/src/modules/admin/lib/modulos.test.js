import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rotuloDoModulo } from './modulos.js';

test('rotuloDoModulo usa o nome conhecido e capitaliza chaves novas', () => {
  assert.equal(rotuloDoModulo('crm'), 'CRM');
  assert.equal(rotuloDoModulo('kanban'), 'Kanban');
  assert.equal(rotuloDoModulo('agenda'), 'Agenda');
});
