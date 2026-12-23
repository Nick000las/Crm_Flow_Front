import assert from 'node:assert/strict';
import { test } from 'node:test';

import { formatarBytes } from './bytes.js';

test('formatarBytes: base decimal, exemplo do handoff B5', () => {
  assert.equal(formatarBytes(5_370_000_000), '5,37 GB');
  assert.equal(formatarBytes(1_000_000_000), '1 GB');
  assert.equal(formatarBytes(999_000_000), '999 MB');
});

test('formatarBytes: arquivo pequeno não vira "0 MB", e inválido vira traço', () => {
  assert.equal(formatarBytes(1), '< 0,1 MB');
  assert.equal(formatarBytes(0), '0 MB');
  assert.equal(formatarBytes(null), '—');
  assert.equal(formatarBytes(-1), '—');
});
