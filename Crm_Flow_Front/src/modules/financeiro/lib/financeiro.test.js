import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  assinaturaDoPedido,
  centavosComSinal,
  chaveDaUltimaConta,
  contaSugerida,
  corpoDaEdicao,
  dataValida,
  descontoDaQuitacao,
  descontoParaQuitar,
  descreverSerie,
  formatarDia,
  linhasDoFluxo,
  nomeDaPessoa,
  novoPedido,
  pedidoDoEnvio,
  queryDoFluxo,
  queryDosLancamentos,
  rotuloDaCategoria,
  validarBaixa,
  validarConta,
  validarLancamento,
  validarTransferencia,
  vencimentoMinimoDaRecorrencia,
} from './financeiro.js';

const BASE = {
  natureza: 'receber',
  descricao: ' Consulta ',
  valor: '100,00',
  vencimento: '2027-01-31',
  categoriaId: 'c1',
  pessoaId: null,
  contraparte: '',
  observacao: '',
  repeticao: 'avulso',
};

test('datas de negócio entre 2000 e 2100', () => {
  assert.equal(dataValida('2027-01-31'), true);
  assert.equal(dataValida('2027-02-30'), false);
  assert.equal(dataValida('1999-12-31'), false);
  assert.equal(dataValida('2101-01-01'), false);
  assert.equal(formatarDia('2027-01-31'), '31/01/2027');
});

test('lançamento avulso, parcelado e recorrente', () => {
  assert.deepEqual(validarLancamento(BASE).corpo, {
    natureza: 'receber',
    descricao: 'Consulta',
    valorCentavos: 10000,
    vencimento: '2027-01-31',
    categoriaId: 'c1',
    pessoaId: null,
    contraparte: null,
    observacao: null,
  });

  assert.deepEqual(
    validarLancamento({ ...BASE, repeticao: 'parcelamento', parcelas: '3', frequencia: 'mensal' })
      .corpo.repeticao,
    { tipo: 'parcelamento', parcelas: 3, frequencia: 'mensal' },
  );

  assert.ok(
    validarLancamento({ ...BASE, repeticao: 'parcelamento', parcelas: '1' }).erros.parcelas,
  );

  assert.deepEqual(
    validarLancamento({ ...BASE, repeticao: 'recorrencia', frequencia: 'anual' }).corpo.repeticao,
    { tipo: 'recorrencia', frequencia: 'anual' },
  );

  assert.ok(
    validarLancamento({ ...BASE, repeticao: 'recorrencia', termino: '2026-01-01' }).erros.termino,
  );

  const erros = validarLancamento({ ...BASE, descricao: '', valor: '0', vencimento: '' }).erros;

  assert.deepEqual(Object.keys(erros).sort(), ['descricao', 'valorCentavos', 'vencimento']);
});

test('edição manda só o que mudou, e o escopo na série', () => {
  const original = {
    descricao: 'Consulta',
    valorCentavos: 10000,
    vencimento: '2027-01-31',
    categoria: { id: 'c1' },
    pessoa: null,
    contraparte: null,
    observacao: null,
    serie: { tipo: 'parcelamento' },
  };
  const valores = {
    descricao: 'Consulta',
    valor: '100,00',
    vencimento: '2027-02-15',
    categoriaId: 'c1',
    pessoaId: null,
    contraparte: '',
    observacao: '',
  };

  assert.deepEqual(corpoDaEdicao(original, valores, { escopo: 'proximas' }).corpo, {
    vencimento: '2027-02-15',
    escopo: 'proximas',
  });

  // Com baixa, valor e vencimento ficam de fora.
  assert.deepEqual(corpoDaEdicao(original, valores, { comBaixa: true }).corpo, {
    escopo: 'esta',
  });
});

const CATEGORIAS = [
  { id: 'c1', nome: 'Consultas', exigeDetalhe: false },
  { id: 'outro', nome: 'Outras receitas', exigeDetalhe: true },
];

test('categoria obrigatória e texto da categoria "Outro"', () => {
  assert.equal(
    validarLancamento({ ...BASE, categoriaId: '' }, CATEGORIAS).erros.categoriaId,
    'Escolha a categoria.',
  );

  assert.ok(
    validarLancamento({ ...BASE, categoriaId: 'outro' }, CATEGORIAS).erros.categoriaDetalhe,
  );

  assert.ok(
    validarLancamento(
      { ...BASE, categoriaId: 'outro', categoriaDetalhe: 'x'.repeat(121) },
      CATEGORIAS,
    ).erros.categoriaDetalhe,
  );

  const ok = validarLancamento(
    { ...BASE, categoriaId: 'outro', categoriaDetalhe: ' Doação ' },
    CATEGORIAS,
  );

  assert.equal(ok.corpo.categoriaDetalhe, 'Doação');

  // Categoria comum nunca manda o texto (o back daria 400).
  assert.equal(
    'categoriaDetalhe' in
      validarLancamento({ ...BASE, categoriaDetalhe: 'sobra' }, CATEGORIAS).corpo,
    false,
  );

  assert.equal(
    rotuloDaCategoria({ categoria: { nome: 'Outras receitas' }, categoriaDetalhe: 'Doação' }),
    'Outras receitas: Doação',
  );
});

test('edição da categoria: trocar para "Outro" exige o texto, só o texto troca o texto', () => {
  const original = {
    descricao: 'Consulta',
    valorCentavos: 10000,
    vencimento: '2027-01-31',
    categoria: { id: 'c1' },
    categoriaDetalhe: null,
  };
  const valores = {
    descricao: 'Consulta',
    valor: '100,00',
    vencimento: '2027-01-31',
    categoriaId: 'outro',
    categoriaDetalhe: '',
  };

  assert.ok(corpoDaEdicao(original, valores, { categorias: CATEGORIAS }).erros.categoriaDetalhe);

  assert.deepEqual(
    corpoDaEdicao(original, { ...valores, categoriaDetalhe: 'Doação' }, { categorias: CATEGORIAS })
      .corpo,
    { categoriaId: 'outro', categoriaDetalhe: 'Doação' },
  );

  const noOutro = { ...original, categoria: { id: 'outro' }, categoriaDetalhe: 'Doação' };

  assert.equal(
    corpoDaEdicao(noOutro, { ...valores, categoriaDetalhe: 'Doação' }, { categorias: CATEGORIAS })
      .mudou,
    false,
  );

  assert.deepEqual(
    corpoDaEdicao(noOutro, { ...valores, categoriaDetalhe: 'Venda' }, { categorias: CATEGORIAS })
      .corpo,
    { categoriaDetalhe: 'Venda' },
  );

  // Voltar para uma categoria comum não manda texto.
  assert.deepEqual(
    corpoDaEdicao(noOutro, { ...valores, categoriaId: 'c1' }, { categorias: CATEGORIAS }).corpo,
    { categoriaId: 'c1' },
  );
});

test('recorrência: o primeiro vencimento volta no máximo 1 mês; fluxo traz atrasados', () => {
  assert.equal(vencimentoMinimoDaRecorrencia(new Date(2027, 2, 31)), '2027-02-28');
  assert.equal(vencimentoMinimoDaRecorrencia(new Date(2027, 0, 15)), '2026-12-15');

  const base = { agrupar: 'mes', periodos: [] };

  assert.equal(linhasDoFluxo({ ...base, atrasados: null }).atrasados, null);

  assert.equal(
    linhasDoFluxo({
      ...base,
      atrasados: { receber: { centavos: 0, quantidade: 0 }, pagar: { centavos: 0, quantidade: 0 } },
    }).atrasados,
    null,
  );

  assert.deepEqual(
    linhasDoFluxo({
      ...base,
      atrasados: {
        receber: { centavos: 5000, quantidade: 2 },
        pagar: { centavos: 0, quantidade: 0 },
      },
    }).atrasados.receber,
    { centavos: 5000, quantidade: 2 },
  );
});

test('baixa: saldo, juros e desconto que só vale quitando', () => {
  const base = { contaId: 'a', forma: 'pix', valor: '40,00', juros: '', desconto: '', data: '' };

  assert.deepEqual(validarBaixa(base, 10000).corpo, {
    contaId: 'a',
    forma: 'pix',
    valorCentavos: 4000,
    jurosCentavos: 0,
    descontoCentavos: 0,
  });

  assert.ok(validarBaixa({ ...base, valor: '120,00' }, 10000).erros.valorCentavos);
  assert.ok(validarBaixa({ ...base, desconto: '10,00' }, 10000).erros.descontoCentavos);
  assert.equal(validarBaixa({ ...base, desconto: '60,00' }, 10000).corpo.descontoCentavos, 6000);
  assert.equal(descontoParaQuitar(10000, 4000), 6000);
  assert.equal(validarBaixa({ ...base, data: '2027-01-10' }, 10000).corpo.data, '2027-01-10');
});

test('assinatura do pedido não depende da ordem das chaves', () => {
  assert.equal(assinaturaDoPedido({ a: 1, b: 2 }), assinaturaDoPedido({ b: 2, a: 1 }));
  assert.notEqual(assinaturaDoPedido({ a: 1 }), assinaturaDoPedido({ a: 2 }));
});

test('a chave repete no reenvio igual e muda com o conteúdo', () => {
  let vez = 0;
  const gerar = () => `k${(vez += 1)}`;
  const primeiro = pedidoDoEnvio(novoPedido(gerar), { a: 1 }, gerar);
  const reenvio = pedidoDoEnvio(primeiro, { a: 1 }, gerar);
  const outro = pedidoDoEnvio(reenvio, { a: 2 }, gerar);

  assert.deepEqual([primeiro.chave, reenvio.chave, outro.chave], ['k1', 'k1', 'k2']);
  assert.equal(pedidoDoEnvio(outro, { a: 2 }, gerar).chave, 'k2');
});

test('conta aceita saldo inicial negativo; transferência pede contas diferentes', () => {
  assert.deepEqual(centavosComSinal('-200,50'), { valor: -20050 });

  assert.deepEqual(validarConta({ nome: 'Caixa', saldoInicial: '' }).corpo, {
    nome: 'Caixa',
    saldoInicialCentavos: 0,
  });

  assert.ok(
    validarTransferencia({ contaOrigemId: 'a', contaDestinoId: 'a', valor: '10' }).erros
      .contaDestinoId,
  );
});

test('rótulos de série e pessoa', () => {
  assert.equal(descreverSerie({ tipo: 'parcelamento', ordem: 2, totalParcelas: 3 }), 'Parcela 2/3');

  assert.equal(
    descreverSerie({ tipo: 'recorrencia', frequencia: 'mensal' }),
    'Recorrente (mensal)',
  );

  assert.equal(descreverSerie(null), null);
  assert.equal(nomeDaPessoa({ id: 'x', titulo: null }), 'Pessoa indisponível');
});

test('queries da lista e do fluxo', () => {
  assert.equal(
    queryDosLancamentos({ natureza: 'pagar', status: 'atrasado', busca: ' luz ', page: 2 }),
    'natureza=pagar&status=atrasado&busca=luz&page=2&perPage=50',
  );

  assert.equal(
    queryDosLancamentos({ lixeira: true, natureza: 'pagar' }),
    'lixeira=true&page=1&perPage=50',
  );

  assert.equal(
    queryDoFluxo({ de: '2026-11-01', agrupar: 'mes', contaId: '' }),
    'de=2026-11-01&agrupar=mes',
  );
});

test('linhas do fluxo: rótulo por agrupamento e previsto nulo com conta', () => {
  const { linhas, comPrevisto } = linhasDoFluxo({
    agrupar: 'mes',
    saldoInicialCentavos: 10000,
    periodos: [
      {
        inicio: '2026-11-01',
        fim: '2026-11-30',
        realizado: { entradasCentavos: 5000, saidasCentavos: 0 },
        previsto: null,
        saldoRealizadoCentavos: 15000,
        saldoProjetadoCentavos: 15000,
      },
    ],
  });

  assert.equal(comPrevisto, false);
  assert.equal(linhas[0].rotulo, 'nov/26');
  assert.equal(linhas[0].entradas, 5000);
});

test('contaSugerida: a única ativa, a última usada ou nenhuma', () => {
  const banco = { id: 'banco' };
  const caixa = { id: 'caixa' };

  assert.equal(contaSugerida([banco], null), 'banco');
  assert.equal(contaSugerida([banco, caixa], 'caixa'), 'caixa');
  assert.equal(contaSugerida([banco, caixa], null), '');
  // A última usada foi arquivada: a pessoa escolhe de novo.
  assert.equal(contaSugerida([banco, caixa], 'antiga'), '');
  assert.equal(contaSugerida([], 'banco'), '');
});

test('chaveDaUltimaConta separa tenant e natureza', () => {
  assert.notEqual(chaveDaUltimaConta('t1', 'receber'), chaveDaUltimaConta('t1', 'pagar'));
  assert.notEqual(chaveDaUltimaConta('t1', 'receber'), chaveDaUltimaConta('t2', 'receber'));
});

test('descontoDaQuitacao fecha o saldo só com o valor digitado', () => {
  assert.deepEqual(descontoDaQuitacao('80,00', 10000), { descontoCentavos: 2000 });
  assert.deepEqual(descontoDaQuitacao('100,00', 10000), { descontoCentavos: 0 });
  assert.ok(descontoDaQuitacao('', 10000).erros.valorCentavos);
  assert.ok(descontoDaQuitacao('0', 10000).erros.valorCentavos);
});
