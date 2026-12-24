import assert from 'node:assert/strict';
import { test } from 'node:test';

import { registrarGuardaDeSaida, sairComGuarda, temGuardaDeSaida } from './guarda-de-saida.js';

test('sem guarda, a ação roda na hora; com guarda, espera a confirmação', () => {
  const feitas = [];
  const acao = () => feitas.push('saiu');

  sairComGuarda(acao);
  assert.deepEqual(feitas, ['saiu']);

  let pendente;
  const soltar = registrarGuardaDeSaida((proxima, textos) => {
    pendente = { proxima, textos };
  });

  assert.equal(temGuardaDeSaida(), true);
  sairComGuarda(acao, { confirmLabel: 'Descartar e sair' });
  assert.equal(feitas.length, 1);
  assert.equal(pendente.textos.confirmLabel, 'Descartar e sair');
  pendente.proxima();
  assert.equal(feitas.length, 2);

  soltar();
  assert.equal(temGuardaDeSaida(), false);
  sairComGuarda(acao);
  assert.equal(feitas.length, 3);
});
