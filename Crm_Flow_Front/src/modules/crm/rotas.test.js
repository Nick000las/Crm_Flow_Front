import assert from 'node:assert/strict';
import { test } from 'node:test';

import { destinoCrm } from './lib/notificacoes.js';
import { ROTAS_CRM } from './rotas.js';

test('o quadro de um funil é Negócios com o funil em ?pipeline=', () => {
  assert.equal(ROTAS_CRM.NEGOCIOS, '/crm/negocios');
  assert.equal(ROTAS_CRM.quadro('p1'), '/crm/negocios?pipeline=p1');
  assert.equal(ROTAS_CRM.quadro('a b'), '/crm/negocios?pipeline=a%20b');
});

test('a ficha por cima de Negócios guarda o funil na URL', () => {
  assert.equal(ROTAS_CRM.leadNoQuadro('p1', 'l 9'), '/crm/negocios/leads/l%209?pipeline=p1');
});

test('a notificação gravada com a rota antiga abre Negócios', () => {
  const dados = { rota: '/kanban/pipeline', pipelineId: 'p1' };

  assert.equal(destinoCrm(dados), '/crm/negocios?pipeline=p1');
  assert.equal(destinoCrm({ ...dados, leadId: 'l1' }), '/crm/negocios/leads/l1?pipeline=p1');
  assert.equal(destinoCrm({ rota: '/kanban/pipeline' }), null);
});
