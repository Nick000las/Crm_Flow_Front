import assert from 'node:assert/strict';
import { test } from 'node:test';

import { descreverRegra, REGRA_PADRAO } from './regra-do-ciclo.js';

test('a regra em português', () => {
  assert.equal(
    descreverRegra(REGRA_PADRAO),
    'Plano mais caro vale na hora; mais barato, na próxima renovação. Na troca na hora, a diferença dos dias que faltam é cobrada ou vira crédito. O cancelamento vale no fim do período atual.',
  );

  assert.match(
    descreverRegra({ ...REGRA_PADRAO, rateio: false, cancelamento: 'imediato' }),
    /não é acertada\. O cancelamento vale na hora, sem reembolso\.$/,
  );
});
