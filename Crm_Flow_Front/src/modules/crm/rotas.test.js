import assert from 'node:assert/strict';
import { test } from 'node:test';

import { semParamsDoSino } from './rotas.js';

test('semParamsDoSino tira só o que o link do sino põe', () => {
  assert.equal(semParamsDoSino('?atividade=a-1'), '');
  assert.equal(semParamsDoSino('?q=ana&atividade=a-1&pagina=2'), '?q=ana&pagina=2');
  assert.equal(semParamsDoSino('?email=e-1&q=ana'), '?q=ana');
  assert.equal(semParamsDoSino('?q=ana'), '?q=ana');
  assert.equal(semParamsDoSino(''), '');
});
