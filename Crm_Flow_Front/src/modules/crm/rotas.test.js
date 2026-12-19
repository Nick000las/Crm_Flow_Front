import assert from 'node:assert/strict';
import { test } from 'node:test';

import { semParamAtividade } from './rotas.js';

test('semParamAtividade tira só o ?atividade= do link do sino', () => {
  assert.equal(semParamAtividade('?atividade=a-1'), '');
  assert.equal(semParamAtividade('?q=ana&atividade=a-1&pagina=2'), '?q=ana&pagina=2');
  assert.equal(semParamAtividade('?q=ana'), '?q=ana');
  assert.equal(semParamAtividade(''), '');
});
