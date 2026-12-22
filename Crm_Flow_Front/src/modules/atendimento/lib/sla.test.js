/** @file Testes das regras de tela do prazo de primeira resposta. */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { corpoDoSla, estadoDoSla } from './sla.js';

const sla = { pertoEm: '2026-12-04T13:48:00.000Z', prazoEm: '2026-12-04T14:00:00.000Z' };

test('selo: nada, perto e estourado', () => {
  assert.equal(estadoDoSla(null, Date.now()), null);
  assert.equal(estadoDoSla(sla, Date.parse('2026-12-04T13:00:00Z')), null);
  assert.equal(estadoDoSla(sla, Date.parse(sla.pertoEm)), 'perto');
  assert.equal(estadoDoSla(sla, Date.parse(sla.prazoEm)), 'estourado');
});

test('corpo: vazio desliga e desliga o reencaminhamento', () => {
  assert.deepEqual(corpoDoSla({ prazo: ' ', reencaminhar: true, maximo: '1' }), {
    prazoMinutos: null,
    reencaminhar: false,
    maxReencaminhamentos: 1,
  });
});

test('corpo: números fora da faixa são recusados', () => {
  assert.equal(corpoDoSla({ prazo: '4', reencaminhar: false, maximo: '1' }), null);
  assert.equal(corpoDoSla({ prazo: '30', reencaminhar: false, maximo: '6' }), null);
  assert.equal(corpoDoSla({ prazo: '30,5', reencaminhar: false, maximo: '1' }), null);
});
