import assert from 'node:assert/strict';
import { test } from 'node:test';

import { eventoDeFalha, queryDosAcessos, rotuloDoEvento } from './acessos.js';

test('query dos acessos com datas de Brasília', () => {
  const params = new URLSearchParams(
    queryDosAcessos({ evento: 'login_falha', de: '2027-01-10', ate: '2027-01-11', pagina: 2 }),
  );

  assert.equal(params.get('evento'), 'login_falha');
  assert.equal(params.get('de'), '2027-01-10T00:00:00.000-03:00');
  assert.equal(params.get('ate'), '2027-01-11T23:59:59.999-03:00');
  assert.equal(params.get('pagina'), '2');
  assert.equal(params.get('tamanho'), '50');
});

test('filtros inválidos são ignorados', () => {
  const params = new URLSearchParams(queryDosAcessos({ evento: 'x', de: '10/01/2027', pagina: 0 }));

  assert.equal(params.has('evento'), false);
  assert.equal(params.has('de'), false);
  assert.equal(params.get('pagina'), '1');
});

test('rótulos e falhas', () => {
  assert.equal(rotuloDoEvento('login_sucesso'), 'Login');
  assert.equal(rotuloDoEvento('novo'), 'novo');
  assert.equal(eventoDeFalha('login_bloqueado'), true);
  assert.equal(eventoDeFalha('logout'), false);
});
