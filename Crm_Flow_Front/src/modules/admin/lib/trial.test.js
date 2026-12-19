import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  diaDoTrialValido,
  diaNoFuso,
  formatarDiaNoFuso,
  rotuloDaSituacaoDoTrial,
  situacaoDoTrial,
} from './trial.js';

// `2030-01-20` em São Paulo vira o fim desse dia em UTC (exemplo do handoff).
const FIM = '2030-01-21T02:59:59.999Z';

test('dia e data no fuso do tenant', () => {
  assert.equal(diaNoFuso(FIM, 'America/Sao_Paulo'), '2030-01-20');
  assert.equal(diaNoFuso(FIM, 'Europe/Lisbon'), '2030-01-21');
  assert.equal(diaNoFuso(FIM, 'Fuso/Inexistente'), '2030-01-20');
  assert.equal(diaNoFuso(null, 'America/Sao_Paulo'), '');
  assert.equal(formatarDiaNoFuso(FIM, 'America/Sao_Paulo'), '20/01/2030');
  assert.equal(formatarDiaNoFuso(undefined), '—');
});

test('situação do trial no calendário do tenant', () => {
  const fuso = 'America/Sao_Paulo';

  assert.deepEqual(situacaoDoTrial(null, fuso), { tipo: 'sem' });

  assert.deepEqual(situacaoDoTrial(FIM, fuso, new Date('2030-01-20T15:00:00Z')), {
    tipo: 'ativo',
    dias: 0,
  });

  assert.deepEqual(situacaoDoTrial(FIM, fuso, new Date('2030-01-17T15:00:00Z')), {
    tipo: 'ativo',
    dias: 3,
  });

  assert.deepEqual(situacaoDoTrial(FIM, fuso, new Date('2030-01-21T03:00:00Z')), {
    tipo: 'encerrado',
  });

  assert.equal(rotuloDaSituacaoDoTrial({ tipo: 'ativo', dias: 0 }), 'Termina hoje');
  assert.equal(rotuloDaSituacaoDoTrial({ tipo: 'ativo', dias: 3 }), 'Faltam 3 dias');
});

test('dia aceito pelo back', () => {
  assert.equal(diaDoTrialValido('2030-01-20'), true);
  assert.equal(diaDoTrialValido('20/01/2030'), false);
  assert.equal(diaDoTrialValido(''), false);
});
