import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  corpoDaConciliacao,
  linhaMudou,
  naturezaDaLinha,
  queryDasLinhas,
  resumoDaImportacao,
  situacaoValida,
  valorAbsoluto,
} from './conciliacao.js';

test('query das linhas: conta, situação padrão pendente e página', () => {
  assert.equal(queryDasLinhas({ contaId: 'c1' }), 'contaId=c1&situacao=pendente&page=1&perPage=50');

  assert.equal(
    queryDasLinhas({ contaId: 'c1', situacao: 'ignorada', page: 3 }),
    'contaId=c1&situacao=ignorada&page=3&perPage=50',
  );

  assert.equal(situacaoValida('todas'), 'pendente');
  assert.equal(queryDasLinhas({ page: -2 }), 'situacao=pendente&page=1&perPage=50');
});

test('resumo da importação com singular, plural e descartadas', () => {
  assert.equal(
    resumoDaImportacao({ importadas: 12, jaImportadas: 3, descartadas: 0 }),
    '12 novas, 3 já importadas',
  );

  assert.equal(
    resumoDaImportacao({ importadas: 1, jaImportadas: 1, descartadas: 1 }),
    '1 nova, 1 já importada, 1 descartada (valor zero)',
  );
});

test('o sinal do valor define a natureza', () => {
  assert.equal(naturezaDaLinha({ valorCentavos: 25000 }), 'receber');
  assert.equal(naturezaDaLinha({ valorCentavos: -8990 }), 'pagar');
  assert.equal(valorAbsoluto({ valorCentavos: -8990 }), 8990);
});

test('conciliar: um id só; lançamento exige a forma', () => {
  assert.ok(corpoDaConciliacao({}).erro);
  assert.ok(corpoDaConciliacao({ lancamentoId: 'l', baixaId: 'b', forma: 'pix' }).erro);
  assert.ok(corpoDaConciliacao({ lancamentoId: 'l' }).erro);
  assert.ok(corpoDaConciliacao({ lancamentoId: 'l', forma: 'cheque' }).erro);

  assert.deepEqual(corpoDaConciliacao({ lancamentoId: 'l', forma: 'boleto' }).corpo, {
    lancamentoId: 'l',
    forma: 'boleto',
  });

  assert.deepEqual(corpoDaConciliacao({ baixaId: 'b', forma: 'pix' }).corpo, { baixaId: 'b' });
});

test('quando recarregar a lista', () => {
  assert.equal(linhaMudou({ status: 404 }), true);
  assert.equal(linhaMudou({ status: 409, message: 'A linha mudou enquanto era conciliada' }), true);
  assert.equal(linhaMudou({ status: 409, message: 'Linha já conciliada' }), false);
});
