import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  COBRANCA_PADRAO,
  descreverRegraDaCobranca,
  lerRegraDaCobranca,
  valoresDaRegraDaCobranca,
} from './regra-da-cobranca.js';

const VALORES = valoresDaRegraDaCobranca(COBRANCA_PADRAO);

test('ida e volta, com vírgula e zero', () => {
  const dados = { ...COBRANCA_PADRAO, multaPercentual: 1.5, jurosPercentual: 0.33 };

  assert.deepEqual(lerRegraDaCobranca(VALORES), { dados: COBRANCA_PADRAO });
  assert.equal(valoresDaRegraDaCobranca(dados).multaPercentual, '1,5');
  assert.deepEqual(lerRegraDaCobranca(valoresDaRegraDaCobranca(dados)), { dados });
});

test('limites de cada campo', () => {
  for (const [campo, aceito, recusados] of [
    ['antecedenciaDias', '10', ['11', '', '1,5', '-1']],
    ['multaPercentual', '2', ['2,01', '', '1,555', '-1', 'x']],
    ['jurosPercentual', '1', ['1,01', '']],
    ['tentativasDoCartao', '5', ['6', '']],
    ['intervaloDoCartaoDias', '10', ['11', '0', '', '1,5']],
  ]) {
    assert.ok(lerRegraDaCobranca({ ...VALORES, [campo]: aceito }).dados, `${campo} ${aceito}`);

    for (const texto of recusados) {
      assert.deepEqual(
        Object.keys(lerRegraDaCobranca({ ...VALORES, [campo]: texto }).erros),
        [`dados.${campo}`],
        `${campo} "${texto}"`,
      );
    }
  }
});

test('regra antiga, sem o intervalo do cartão: mostra e reenvia o padrão', () => {
  const { intervaloDoCartaoDias, ...antiga } = COBRANCA_PADRAO;

  assert.equal(valoresDaRegraDaCobranca(antiga).intervaloDoCartaoDias, '2');

  assert.equal(
    lerRegraDaCobranca(valoresDaRegraDaCobranca(antiga)).dados.intervaloDoCartaoDias,
    intervaloDoCartaoDias,
  );

  assert.match(descreverRegraDaCobranca(antiga), /a cada 2 dias\.$/);

  assert.match(
    descreverRegraDaCobranca({ ...antiga, intervaloDoCartaoDias: 1 }),
    /a cada 1 dia\.$/,
  );
});

test('o texto acompanha os dados', () => {
  assert.equal(
    descreverRegraDaCobranca(COBRANCA_PADRAO),
    'O link vai por e-mail 5 dias antes do vencimento. Depois do vencimento, sem multa nem juros. Cartão recusado: até 3 novas tentativas, a cada 2 dias.',
  );

  assert.equal(
    descreverRegraDaCobranca({
      antecedenciaDias: 0,
      multaPercentual: 2,
      jurosPercentual: 0.5,
      tentativasDoCartao: 0,
    }),
    'O link vai por e-mail no dia do vencimento. Depois do vencimento, multa de 2% e juros de 0,5% ao mês. O cartão automático é cobrado só no vencimento.',
  );
});
