/**
 * @file Testes das métricas das assinaturas (M9.7): `null` não é zero, a diferença entre meses, os selos
 * do mês e os textos.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  barrasDoAtraso,
  barrasPorPlano,
  dicaDoMrr,
  indicadoresDoMes,
  linhaDoMovimento,
  pontosDoGrafico,
  selosDoMes,
  SERIES_DO_MRR,
  SERIES_DOS_VENCIMENTOS,
  textoDaComparacao,
  textoDasEmpresasSemAssinatura,
  textoDoHistorico,
  textoDoPercentual,
} from './metricas.js';

const limpo = (texto) => texto.replaceAll('\u00a0', ' ');
const nada = { clientes: 0, mrrCentavos: 0 };

const mesDe = (mudancas = {}) => ({
  mes: '2027-03',
  fechado: true,
  parcial: false,
  mrrCentavos: 80000,
  arrCentavos: 960000,
  clientes: 3,
  arpaCentavos: 26667,
  ltvCentavos: 266667,
  porPlano: [
    { planoId: 'p1', nome: 'Pro', clientes: 2, mrrCentavos: 70000 },
    { planoId: 'p2', nome: 'Básico', clientes: 1, mrrCentavos: 10000 },
  ],
  movimento: {
    inicialCentavos: 110000,
    novos: nada,
    migrados: nada,
    reativacoes: nada,
    retomadas: nada,
    expansao: nada,
    contracao: { clientes: 1, mrrCentavos: 20000 },
    paradas: nada,
    cancelamentos: { clientes: 1, mrrCentavos: 10000 },
  },
  churnDeReceitaPercentual: 9.09,
  nrrPercentual: 72.73,
  churnDeClientes: { base: 5, cancelados: 1, percentual: 20 },
  vencimentos: {
    vencidoCentavos: 0,
    emDiaCentavos: 0,
    recuperadoComAvisoCentavos: 0,
    recuperadoSemAvisoCentavos: 0,
    emAbertoCentavos: 0,
    inadimplenciaPercentual: null,
  },
  ...mudancas,
});

const porChave = (meses) =>
  Object.fromEntries(indicadoresDoMes(meses).map((item) => [item.chave, item]));

test('null aparece como traço e zero como zero', () => {
  assert.equal(textoDoPercentual(null), '—');
  assert.equal(textoDoPercentual(undefined), '—');
  assert.equal(textoDoPercentual(0), '0%');
  assert.equal(textoDoPercentual(112.5), '112,5%');

  const { ltv, arpa, clientes } = porChave([
    mesDe({ ltvCentavos: null, arpaCentavos: null, clientes: 0 }),
  ]);

  assert.equal(ltv.valor, '—');
  assert.equal(arpa.valor, '—');
  assert.equal(clientes.valor, '0');
});

test('a diferença diz o sentido e se é boa; no churn, cair é bom', () => {
  const { mrr, churn, nrr, clientes } = porChave([
    mesDe(),
    mesDe({
      mrrCentavos: 100000,
      clientes: 3,
      nrrPercentual: 70.5,
      churnDeClientes: { base: 3, cancelados: 0, percentual: 0 },
    }),
  ]);

  assert.equal(limpo(mrr.diferenca.texto), '+R$ 200,00');
  assert.equal(mrr.diferenca.bom, true);
  assert.equal(churn.diferenca.texto, '−20 p.p.');
  assert.equal(churn.diferenca.sentido, 'desceu');
  assert.equal(churn.diferenca.bom, true);
  assert.equal(nrr.diferenca.texto, '−2,23 p.p.');
  assert.equal(nrr.diferenca.bom, false);
  assert.deepEqual(clientes.diferenca, { texto: 'Sem mudança', sentido: 'igual', bom: null });
});

test('sem mês anterior, ou com null de um dos lados, não há diferença', () => {
  assert.ok(indicadoresDoMes([mesDe()]).every(({ diferenca }) => diferenca === null));

  const { ltv } = porChave([mesDe({ ltvCentavos: null }), mesDe()]);

  assert.equal(ltv.diferenca, null);
});

test('marca o mês em andamento e o incompleto', () => {
  assert.deepEqual(selosDoMes(mesDe()), []);

  assert.deepEqual(
    selosDoMes({ fechado: false, parcial: true }).map(({ rotulo }) => rotulo),
    ['Em andamento', 'Incompleto'],
  );

  assert.equal(
    textoDaComparacao([mesDe({ parcial: true }), mesDe({ mes: '2027-04', fechado: false })]),
    'Comparado com março de 2027, que está incompleto. O mês ainda não acabou: os números podem mudar.',
  );
});

test('com um mês só, diz desde quando há histórico', () => {
  assert.match(
    textoDoHistorico({ meses: [mesDe()], historicoDesde: '2026-12-23' }),
    /^O histórico começa em 23\/12\/2026\./,
  );

  assert.equal(
    textoDoHistorico({ meses: [mesDe()], historicoDesde: null }),
    'O histórico começa com a primeira assinatura.',
  );

  assert.equal(textoDoHistorico({ meses: [mesDe(), mesDe()], historicoDesde: '2026-12-23' }), null);
});

test('conta as empresas sem assinatura', () => {
  assert.equal(textoDasEmpresasSemAssinatura(0), null);
  assert.match(textoDasEmpresasSemAssinatura(1), /^1 empresa em uso não tem assinatura/);
  assert.match(textoDasEmpresasSemAssinatura(7), /^7 empresas em uso não têm assinatura/);
});

test('o movimento ganha sinal, e a dica soma o que entrou e saiu', () => {
  const linha = linhaDoMovimento(mesDe().movimento);

  assert.deepEqual(
    linha.map(({ texto }) => limpo(texto)),
    [...Array(5).fill('R$ 0,00'), '−R$ 200,00', 'R$ 0,00', '−R$ 100,00'],
  );

  assert.equal(linha[0].clientes, null);
  assert.equal(linha[5].clientes, '1 cliente');

  assert.deepEqual(
    dicaDoMrr(mesDe()).map(([, texto]) => limpo(texto)),
    ['R$ 800,00', '3', 'R$ 0,00', '−R$ 300,00'],
  );
});

test('os migrados aparecem à parte, fora do que entrou', () => {
  const { movimento } = mesDe();
  const dica = Object.fromEntries(
    dicaDoMrr(
      mesDe({
        movimento: {
          ...movimento,
          novos: { clientes: 1, mrrCentavos: 5000 },
          migrados: { clientes: 2, mrrCentavos: 40000 },
        },
      }),
    ).map(([rotulo, texto]) => [rotulo, limpo(texto)]),
  );

  assert.equal(dica.Entrou, '+R$ 50,00');
  assert.equal(dica.Migrados, '+R$ 400,00');
});

test('o gráfico some com um mês só ou tudo zerado, e marca o incompleto', () => {
  assert.equal(pontosDoGrafico([mesDe()], SERIES_DO_MRR), null);
  assert.equal(pontosDoGrafico([mesDe(), mesDe()], SERIES_DOS_VENCIMENTOS), null);

  const [primeiro, segundo] = pontosDoGrafico([mesDe({ parcial: true }), mesDe()], SERIES_DO_MRR);

  assert.equal(primeiro.rotulo, 'mar/27*');
  assert.equal(segundo.rotulo, 'mar/27');
  assert.equal(segundo.mrr, 800);
});

test('faixas de atraso e planos', () => {
  const [primeira, ultima] = barrasDoAtraso([
    { de: 1, ate: 15, cobrancas: 2, valorCentavos: 60000 },
    { de: 91, ate: null, cobrancas: 1, valorCentavos: 100 },
  ]);

  assert.equal(primeira.rotulo, '1 a 15 dias');
  assert.equal(primeira.detalhe, '2 cobranças');
  assert.equal(ultima.rotulo, 'Mais de 90 dias');

  assert.deepEqual(
    barrasPorPlano(mesDe()).map(({ detalhe }) => detalhe),
    ['2 clientes, 87,5% do MRR', '1 cliente, 12,5% do MRR'],
  );
});
