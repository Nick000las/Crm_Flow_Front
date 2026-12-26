import assert from 'node:assert/strict';
import { test } from 'node:test';

import { contarDias, validarPadraoDoTrial } from './trial-padrao.js';

const VALORES = { trialDias: '14', avisoDias: '3', motivo: '  Campanha de fim de ano  ' };

test('monta o corpo com números e o motivo aparado', () => {
  assert.deepEqual(validarPadraoDoTrial(VALORES), {
    corpo: { trialDias: 14, avisoDias: 3, motivo: 'Campanha de fim de ano' },
  });
});

test('limites de cada campo', () => {
  for (const [campo, recusados] of [
    ['trialDias', ['', '0', '91', '1,5', '-1', 'x']],
    ['avisoDias', ['', '0', '31', '2.5']],
    ['motivo', ['', 'curto', 'x'.repeat(501)]],
  ]) {
    for (const texto of recusados) {
      const { erros } = validarPadraoDoTrial({ ...VALORES, trialDias: '90', [campo]: texto });

      assert.deepEqual(Object.keys(erros), [campo], `${campo} "${texto}"`);
    }
  }

  assert.ok(validarPadraoDoTrial({ ...VALORES, trialDias: '90', avisoDias: '30' }).corpo);
});

test('o aviso precisa ser menor que a duração', () => {
  for (const avisoDias of ['14', '15']) {
    assert.deepEqual(Object.keys(validarPadraoDoTrial({ ...VALORES, avisoDias }).erros), [
      'avisoDias',
    ]);
  }

  assert.ok(validarPadraoDoTrial({ ...VALORES, avisoDias: '13' }).corpo);
});

test('contarDias no singular e no plural', () => {
  assert.equal(contarDias(1), '1 dia');
  assert.equal(contarDias(14), '14 dias');
});
