import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chaveDaTela } from './chave-da-tela.js';

test('ficha, painel, seção e aba não contam como tela nova', () => {
  assert.equal(chaveDaTela({ pathname: '/crm/leads/123' }), chaveDaTela({ pathname: '/crm' }));
  assert.equal(chaveDaTela({ pathname: '/crm/negocios/oportunidades/o1' }), '/crm/negocios');
  assert.equal(chaveDaTela({ pathname: '/atendimento/inbox/leads/1' }), '/atendimento/inbox');
  assert.equal(chaveDaTela({ pathname: '/crm/configuracoes/campos' }), '/crm/configuracoes');

  assert.equal(
    chaveDaTela({ pathname: '/atendimento/templates' }),
    chaveDaTela({ pathname: '/atendimento/respostas-rapidas' }),
  );

  assert.equal(
    chaveDaTela({ pathname: '/atendimento/uso-ia' }),
    chaveDaTela({ pathname: '/atendimento/metricas' }),
  );
});

test('itens diferentes do menu são telas diferentes', () => {
  assert.notEqual(chaveDaTela({ pathname: '/crm' }), chaveDaTela({ pathname: '/crm/negocios' }));

  assert.notEqual(
    chaveDaTela({ pathname: '/admin/tenants' }),
    chaveDaTela({ pathname: '/admin/tenants/t1' }),
  );

  assert.equal(
    chaveDaTela({ pathname: '/atendimento/configuracoes/rotinas/r1/fluxo' }),
    '/atendimento/configuracoes/rotinas/r1/fluxo',
  );
});

test('galeria e quadro são telas diferentes no mesmo caminho', () => {
  const quadro = { pathname: '/kanban', search: '?quadro=b1' };

  assert.notEqual(chaveDaTela(quadro), chaveDaTela({ pathname: '/kanban', search: '' }));
  // Abrir um card pelo link não troca de tela.
  assert.equal(chaveDaTela({ ...quadro, search: '?quadro=b1&card=c1' }), chaveDaTela(quadro));
});
