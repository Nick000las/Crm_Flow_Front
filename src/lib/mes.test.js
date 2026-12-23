import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ehMes, textoDoMes } from './mes.js';

test('textoDoMes: "AAAA-MM" por extenso, sem pular pelo fuso', () => {
  assert.equal(textoDoMes('2026-11'), 'novembro de 2026');
  assert.equal(textoDoMes('2027-01'), 'janeiro de 2027');
  assert.equal(textoDoMes('lixo'), 'lixo');
});

test('ehMes: só "AAAA-MM" com mês de 01 a 12', () => {
  assert.equal(ehMes('2026-11'), true);

  for (const valor of ['2026-13', '2026-1', '2026-11-01', null, 202611]) {
    assert.equal(ehMes(valor), false, String(valor));
  }
});
