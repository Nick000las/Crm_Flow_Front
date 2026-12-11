import assert from 'node:assert/strict';
import { test } from 'node:test';

import { descreverAlteracao, formatarDataHora } from './alteracoes.js';

test('descreverAlteracao traduz status e origem', () => {
  assert.deepEqual(descreverAlteracao({ campo: 'status', de: 'active', para: 'suspenso' }), {
    campo: 'Status',
    de: 'Ativo',
    para: 'Suspenso',
  });

  assert.deepEqual(descreverAlteracao({ campo: 'origem_cobranca', de: 'manual', para: 'asaas' }), {
    campo: 'Origem da cobrança',
    de: 'Manual',
    para: 'Asaas',
  });
});

test('descreverAlteracao mantém campos novos crus', () => {
  assert.deepEqual(descreverAlteracao({ campo: 'plano', de: null, para: 'pro' }), {
    campo: 'plano',
    de: '—',
    para: 'pro',
  });
});

test('formatarDataHora usa o horário de São Paulo', () => {
  assert.match(formatarDataHora('2026-12-10T18:00:00.000Z'), /10\/12\/2026.*15:00/);
  assert.equal(formatarDataHora(null), '—');
});
