import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chaveDaTela } from './chave-da-tela.js';

test('ficha, painel, seção e aba não contam como tela nova', () => {
  assert.equal(chaveDaTela('/crm/leads/123'), chaveDaTela('/crm'));
  assert.equal(chaveDaTela('/crm/negocios/oportunidades/o1'), '/crm/negocios');
  assert.equal(chaveDaTela('/atendimento/inbox/leads/1'), '/atendimento/inbox');
  assert.equal(chaveDaTela('/crm/configuracoes/campos'), '/crm/configuracoes');

  assert.equal(
    chaveDaTela('/atendimento/templates'),
    chaveDaTela('/atendimento/respostas-rapidas'),
  );

  assert.equal(chaveDaTela('/atendimento/uso-ia'), chaveDaTela('/atendimento/metricas'));
});

test('itens diferentes do menu são telas diferentes', () => {
  assert.notEqual(chaveDaTela('/crm'), chaveDaTela('/crm/negocios'));
  assert.notEqual(chaveDaTela('/admin/tenants'), chaveDaTela('/admin/tenants/t1'));

  assert.equal(
    chaveDaTela('/atendimento/configuracoes/rotinas/r1/fluxo'),
    '/atendimento/configuracoes/rotinas/r1/fluxo',
  );
});
