import assert from 'node:assert/strict';
import { test } from 'node:test';

import { caiuPeloServidor } from './tempo-real.js';

test('só a queda pedida pelo servidor precisa renovar a sessão', () => {
  assert.equal(caiuPeloServidor('io server disconnect'), true);
  assert.equal(caiuPeloServidor('io client disconnect'), false);
  assert.equal(caiuPeloServidor('transport close'), false);
});
