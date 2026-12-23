import assert from 'node:assert/strict';
import { test } from 'node:test';

import { descreverAlteracao } from './alteracoes.js';
import { descreverLimiteDeEmails, lerLimiteDeEmails } from './limite-emails.js';

test('lê só inteiro de 0 a 100.000', () => {
  assert.equal(lerLimiteDeEmails(' 500 '), 500);
  assert.equal(lerLimiteDeEmails('0'), 0);
  assert.equal(lerLimiteDeEmails('100000'), 100_000);

  for (const invalido of ['', '-1', '1,5', '1e3', '100001']) {
    assert.equal(lerLimiteDeEmails(invalido), null, invalido);
  }
});

test('zero é bloqueio', () => {
  assert.equal(descreverLimiteDeEmails(0), 'Bloqueado');
  assert.equal(descreverLimiteDeEmails(1500), '1.500 por dia');
  assert.equal(descreverLimiteDeEmails(null), '—');
});

test('a troca do limite aparece no histórico do tenant', () => {
  assert.deepEqual(descreverAlteracao({ campo: 'limite_emails_dia', de: '200', para: '0' }), {
    campo: 'Limite de e-mails por dia',
    de: '200 por dia',
    para: 'Bloqueado',
  });
});
