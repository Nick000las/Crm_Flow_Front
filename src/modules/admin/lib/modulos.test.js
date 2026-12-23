import assert from 'node:assert/strict';
import { test } from 'node:test';

import { modulosParaEscolher, rotuloDoModulo, rotuloDoRecurso } from './modulos.js';

test('rotuloDoModulo usa o nome conhecido e capitaliza chaves novas', () => {
  assert.equal(rotuloDoModulo('crm'), 'CRM');
  assert.equal(rotuloDoModulo('kanban'), 'Kanban');
  assert.equal(rotuloDoModulo('agenda'), 'Agenda');
});

test('nenhuma chave crua: módulos e recursos conhecidos têm nome', () => {
  assert.equal(rotuloDoModulo('kanban_universal'), 'Kanban');
  assert.equal(rotuloDoModulo('pagamento_inchat'), 'Pagamento na conversa');
  assert.equal(rotuloDoModulo('estetica_capilar'), 'Estética capilar');
  assert.equal(rotuloDoRecurso('crm.arquivo'), 'Arquivar leads');
  assert.equal(rotuloDoRecurso('atendimento.ia'), 'Bot com IA');
  assert.equal(rotuloDoRecurso('crm.recurso_novo'), 'Recurso novo');
});

test('módulo sem telas só aparece se já estiver contratado', () => {
  assert.deepEqual(modulosParaEscolher(['agenda', 'agendamento'], []), ['agenda']);

  assert.deepEqual(modulosParaEscolher(['agenda', 'agendamento'], ['agendamento']), [
    'agenda',
    'agendamento',
  ]);
});
