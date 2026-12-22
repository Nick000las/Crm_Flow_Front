import assert from 'node:assert/strict';
import { test } from 'node:test';

import { modulosDaEmpresa, modulosPediveisNaEmpresa, rotuloDoModulo } from './modulos.js';

test('rotuloDoModulo usa o nome conhecido e capitaliza chaves novas', () => {
  assert.equal(rotuloDoModulo('crm'), 'CRM');
  assert.equal(rotuloDoModulo('kanban'), 'Kanban');
  assert.equal(rotuloDoModulo('agenda'), 'Agenda');
});

test('Assinaturas só é oferecido à empresa da plataforma', () => {
  const modulos = ['crm', 'assinaturas'];

  assert.deepEqual(modulosDaEmpresa(modulos, 'plataforma-interna'), modulos);
  assert.deepEqual(modulosDaEmpresa(modulos, 'acme'), ['crm']);
  assert.deepEqual(modulosDaEmpresa(modulos, undefined), ['crm']);
  assert.deepEqual(modulosPediveisNaEmpresa('acme'), ['financeiro']);
  assert.deepEqual(modulosPediveisNaEmpresa('plataforma-interna'), ['financeiro', 'assinaturas']);
});
