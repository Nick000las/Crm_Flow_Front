import assert from 'node:assert/strict';
import { test } from 'node:test';

import { avisoDoPagamento, lerPagamento, opcoesDeForma } from './pagamento.js';

const HOJE = '2027-04-12';
const VALORES = { pagoEm: HOJE, forma: 'pix', observacao: '  ' };

test('o corpo não leva valor, nem observação vazia', () => {
  assert.deepEqual(lerPagamento(VALORES, HOJE), { corpo: { pagoEm: HOJE, forma: 'pix' } });

  assert.equal(
    lerPagamento({ ...VALORES, observacao: ' No balcão ' }, HOJE).corpo.observacao,
    'No balcão',
  );
});

test('recusa data futura ou vazia, sem forma e observação longa', () => {
  assert.deepEqual(
    Object.keys(
      lerPagamento({ pagoEm: '2027-04-13', forma: '', observacao: 'a'.repeat(1001) }, HOJE).erros,
    ),
    ['pagoEm', 'forma', 'observacao'],
  );

  assert.ok(lerPagamento({ ...VALORES, pagoEm: '' }, HOJE).erros.pagoEm);
});

test('forma nova da API aparece como veio', () => {
  assert.deepEqual(opcoesDeForma(['transferencia', 'cripto']), [
    { valor: 'transferencia', rotulo: 'Transferência' },
    { valor: 'cripto', rotulo: 'cripto' },
  ]);
});

test('aviso: só promete a volta de quem não deve mais nada vencido', () => {
  assert.equal(avisoDoPagamento({ situacao: 'ativa' }), 'Pagamento registrado.');

  assert.match(
    avisoDoPagamento({ situacao: 'suspensa', inadimplenteDesde: null }),
    /^Pagamento registrado\. A empresa será reativada em instantes\..*MASTER/,
  );

  assert.match(
    avisoDoPagamento({ situacao: 'suspensa', inadimplenteDesde: '2027-04-01' }),
    /segue suspensa/,
  );
});
