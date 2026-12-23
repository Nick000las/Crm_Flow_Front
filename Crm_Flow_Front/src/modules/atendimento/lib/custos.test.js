import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  camposDepoisDeSalvar,
  linhaDoMes,
  mesComUso,
  textoDoValor,
  valorDeReais,
  valoresDosCampos,
} from './custos.js';

const semNbsp = (texto) => texto.replace(/\u00a0/g, ' ');

test('valorDeReais: vazio é "não informado"; vírgula e ponto valem; até 4 casas', () => {
  assert.deepEqual(valorDeReais(''), { valor: null });
  assert.deepEqual(valorDeReais('  '), { valor: null });
  assert.deepEqual(valorDeReais('0,3625'), { valor: 0.3625 });
  assert.deepEqual(valorDeReais('R$ 0.05'), { valor: 0.05 });
  assert.deepEqual(valorDeReais('0'), { valor: 0 });
});

test('valorDeReais: recusa 5 casas, negativo, texto e acima de R$ 1.000', () => {
  for (const ruim of ['0,12345', '-1', 'abc', '1.000,50', '1001', '1,']) {
    assert.deepEqual(valorDeReais(ruim), { erro: true }, ruim);
  }
});

test('textoDoValor: volta ao texto do campo, sem zeros sobrando', () => {
  assert.equal(textoDoValor(0.3625), '0,3625');
  assert.equal(textoDoValor(0.5), '0,5');
  assert.equal(textoDoValor(1), '1');
  assert.equal(textoDoValor(null), '');
});

test('valoresDosCampos: devolve valores ou os erros por categoria', () => {
  assert.deepEqual(valoresDosCampos({ marketing: '0,5', utility: '', authentication: '' }), {
    valores: { marketing: 0.5, utility: null, authentication: null },
  });

  assert.deepEqual(
    Object.keys(valoresDosCampos({ marketing: 'x', utility: '1', authentication: '' }).erros),
    ['marketing'],
  );
});

const mes = (extra = {}) => ({
  mes: '2026-12',
  ia: { totalCentavos: 15 },
  meta: {
    mensagens: { marketing: 2, utility: 1, authentication: 0, semCategoria: 1, total: 4 },
    custoCentavos: null,
    completo: false,
  },
  totalCentavos: 15,
  totalParcial: true,
  ...extra,
});

test('camposDepoisDeSalvar: normaliza o que foi salvo e mantém o que mudou no meio', () => {
  const enviados = { marketing: '0,30', utility: 'R$ 0.05', authentication: '' };
  const { valores } = valoresDosCampos(enviados);

  assert.deepEqual(camposDepoisDeSalvar(enviados, enviados, valores), {
    marketing: '0,3',
    utility: '0,05',
    authentication: '',
  });

  assert.equal(
    camposDepoisDeSalvar({ ...enviados, utility: '0,070' }, enviados, valores).utility,
    '0,070',
  );
});

test('linhaDoMes: sem valor informado mostra a contagem e traço, nunca R$ da Meta', () => {
  const linha = linhaDoMes(mes());

  assert.equal(linha.meta, '—');
  assert.equal(linha.marketing, 2);
  assert.equal(semNbsp(linha.ia), 'R$ 0,15');
  assert.equal(linha.parcial, true);
});

test('linhaDoMes: com valor informado mostra o custo estimado e o total', () => {
  const linha = linhaDoMes(
    mes({
      meta: { ...mes().meta, custoCentavos: 110, completo: true },
      totalCentavos: 125,
      totalParcial: false,
    }),
  );

  assert.equal(semNbsp(linha.meta), 'R$ 1,10');
  assert.equal(semNbsp(linha.total), 'R$ 1,25');
  assert.equal(linha.parcial, false);
});

test('mês sem gasto e sem mensagem da Meta não vira linha', () => {
  const zerado = mes({
    ia: { totalCentavos: 0 },
    meta: { ...mes().meta, mensagens: { ...mes().meta.mensagens, total: 0 } },
    totalCentavos: 0,
  });

  assert.equal(mesComUso(zerado), false);
  assert.equal(mesComUso(mes()), true);
});
