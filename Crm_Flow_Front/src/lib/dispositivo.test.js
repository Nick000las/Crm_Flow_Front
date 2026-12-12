import assert from 'node:assert/strict';
import { test } from 'node:test';

import { resumirDispositivo } from './dispositivo.js';

test('resume User-Agents comuns', () => {
  assert.equal(
    resumirDispositivo(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36',
    ),
    'Chrome · Windows',
  );

  assert.equal(
    resumirDispositivo(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
    ),
    'Safari · iOS',
  );

  assert.equal(
    resumirDispositivo(
      'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/131.0 Safari/537.36 Edg/131.0',
    ),
    'Edge · Windows',
  );

  assert.equal(resumirDispositivo('curl/8.0'), 'Outro dispositivo');
  assert.equal(resumirDispositivo(null), '—');
});
