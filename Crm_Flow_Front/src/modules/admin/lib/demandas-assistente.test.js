import assert from 'node:assert/strict';
import { test } from 'node:test';

import { caminhoDasDemandas, paginasDeDemandas, rotuloDoAlvo } from './demandas-assistente.js';

test('caminho, páginas e rótulo dos pedidos ao assistente', () => {
  assert.equal(caminhoDasDemandas(2), '/admin/assistente/demandas?page=2&perPage=20');
  assert.equal(paginasDeDemandas(0), 1);
  assert.equal(paginasDeDemandas(undefined), 1);
  assert.equal(paginasDeDemandas(21), 2);
  assert.equal(rotuloDoAlvo('crm.lembretes'), 'Lembretes de tarefas');
  assert.equal(rotuloDoAlvo('financeiro.outro'), 'financeiro.outro');
});
