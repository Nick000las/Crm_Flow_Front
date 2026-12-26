import assert from 'node:assert/strict';
import { test } from 'node:test';

import { autorDaAlteracao, descreverAlteracao, formatarDataHora } from './alteracoes.js';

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

test('descreverAlteracao mostra a exclusão da empresa', () => {
  assert.deepEqual(descreverAlteracao({ campo: 'exclusao', de: 'cancelado', para: 'excluida' }), {
    campo: 'Exclusão da empresa',
    de: 'Cancelado',
    para: 'Excluída',
  });
});

test('descreverAlteracao mostra o fim do trial no fuso do tenant', () => {
  assert.deepEqual(
    descreverAlteracao(
      { campo: 'trial_ate', de: null, para: '2030-01-21T02:59:59.999Z' },
      { fuso: 'America/Sao_Paulo' },
    ),
    { campo: 'Fim do trial', de: '—', para: '20/01/2030' },
  );
});

test('descreverAlteracao mantém campos novos crus', () => {
  assert.deepEqual(descreverAlteracao({ campo: 'plano', de: null, para: 'pro' }), {
    campo: 'plano',
    de: '—',
    para: 'pro',
  });
});

test('autorDaAlteracao mostra a troca automática como Sistema', () => {
  assert.equal(autorDaAlteracao({ autorEmail: 'sistema' }), 'Sistema');
  assert.equal(autorDaAlteracao({ autorEmail: 'a@b.test' }), 'a@b.test');
  assert.equal(autorDaAlteracao({ autorEmail: null }), '—');
});

test('formatarDataHora usa o horário de São Paulo', () => {
  assert.match(formatarDataHora('2026-12-10T18:00:00.000Z'), /10\/12\/2026.*15:00/);
  assert.equal(formatarDataHora(null), '—');
});
