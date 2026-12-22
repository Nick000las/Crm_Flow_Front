import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  avisoSemRegra,
  comissaoDaConta,
  corpoDaRegra,
  descreverRegra,
  dividirIgualmente,
  mesmaComissao,
  mudancasDoProfissional,
  opcoesDoCadastro,
  queryDasComissoes,
  rotuloDoCusto,
  somaDasPartes,
  valoresDaMarcacao,
  valoresDaRegra,
} from './comissao.js';
import { corpoDaEdicao, validarLancamento, valoresDoLancamento } from './financeiro.js';

const ana = { id: 'a', nome: 'Ana', parte: '60' };
const bia = { id: 'b', nome: 'Bia', parte: '40' };

test('uma pessoa vai sem a parte; várias precisam somar 100', () => {
  assert.deepEqual(comissaoDaConta({ recebedores: [{ ...ana, parte: '' }] }), {
    comissao: { profissionais: [{ id: 'a' }], custoCentavos: 0, convenioId: null },
  });

  assert.deepEqual(comissaoDaConta({ recebedores: [ana, bia], custo: '200,00', convenioId: 'c' }), {
    comissao: {
      profissionais: [
        { id: 'a', parte: 60 },
        { id: 'b', parte: 40 },
      ],
      custoCentavos: 20000,
      convenioId: 'c',
    },
  });

  for (const parte of ['39,99', '0', '', 'x', '40,001']) {
    assert.ok(comissaoDaConta({ recebedores: [ana, { ...bia, parte }] }).erros, parte);
  }

  assert.ok(comissaoDaConta({ recebedores: [ana], custo: 'abc' }).erros['comissao.custoCentavos']);
  assert.deepEqual(comissaoDaConta({ recebedores: [], custo: 'abc' }), { comissao: null });
});

test('dividir igualmente soma exatamente 100', () => {
  for (const quantos of [2, 3, 6, 7, 20]) {
    const pessoas = dividirIgualmente(
      Array.from({ length: quantos }, (_, i) => ({ id: `p${i}`, nome: 'P', parte: '' })),
    );

    assert.equal(somaDasPartes(pessoas), 100);
    assert.ok(comissaoDaConta({ recebedores: pessoas }).comissao);
  }
});

const lancamento = {
  id: 'l',
  natureza: 'receber',
  descricao: 'Consulta',
  valorCentavos: 100000,
  vencimento: '2027-01-10',
  categoria: { id: 'cat' },
  comissao: {
    profissionais: [
      { id: 'a', nome: 'Ana', parte: 33.34 },
      { id: 'b', nome: 'Bia', parte: 66.66 },
    ],
    custoCentavos: 20000,
    convenio: { id: 'c', nome: 'Azul' },
  },
};

test('editar sem mexer na comissão não a reenvia; tirar as pessoas manda null', () => {
  const valores = valoresDoLancamento(lancamento);

  assert.deepEqual(corpoDaEdicao(lancamento, valores), { corpo: {}, mudou: false });

  assert.deepEqual(corpoDaEdicao(lancamento, { ...valores, recebedores: [] }).corpo, {
    comissao: null,
  });

  assert.equal(
    corpoDaEdicao(lancamento, { ...valores, custo: '100,00' }).corpo.comissao.custoCentavos,
    10000,
  );
});

test('com baixa ativa a comissão nunca vai (o back daria 409)', () => {
  const valores = { ...valoresDoLancamento(lancamento), recebedores: [], descricao: 'Outra' };

  assert.deepEqual(corpoDaEdicao(lancamento, valores, { comBaixa: true }).corpo, {
    descricao: 'Outra',
  });
});

test('conta a pagar nunca leva comissão; a receber só com alguém marcado', () => {
  const valores = {
    natureza: 'receber',
    descricao: 'Consulta',
    valor: '100,00',
    vencimento: '2027-01-10',
    categoriaId: 'cat',
    repeticao: 'avulso',
    recebedores: [{ ...ana, parte: '' }],
  };

  assert.deepEqual(validarLancamento(valores).corpo.comissao.profissionais, [{ id: 'a' }]);
  assert.equal('comissao' in validarLancamento({ ...valores, natureza: 'pagar' }).corpo, false);
  assert.equal('comissao' in validarLancamento({ ...valores, recebedores: [] }).corpo, false);
  assert.ok(validarLancamento({ ...valores, custo: 'x' }).erros['comissao.custoCentavos']);
});

test('a mesma marcação em outra ordem não é mudança', () => {
  const [p, q] = lancamento.comissao.profissionais;

  assert.ok(mesmaComissao(lancamento.comissao, { ...lancamento.comissao, profissionais: [q, p] }));

  assert.ok(mesmaComissao(null, undefined));
  assert.equal(mesmaComissao(lancamento.comissao, null), false);
  assert.equal(valoresDaMarcacao(null).recebedores.length, 0);
});

test('o rótulo do custo diz se é da venda, da ocorrência ou da parcela', () => {
  assert.match(rotuloDoCusto({ repeticao: 'parcelamento' }).rotulo, /venda inteira/);
  assert.match(rotuloDoCusto({ repeticao: 'recorrencia' }).rotulo, /cada ocorrência/);

  assert.match(
    rotuloDoCusto({ editando: true, serie: { tipo: 'parcelamento' } }).rotulo,
    /cada parcela/,
  );

  assert.equal(rotuloDoCusto({}).rotulo, 'Custo (R$)');
});

const completa = {
  limites: { profissionalId: 'a', especialidadeId: null, convenioId: 'c', categoriaId: null },
  calculo: {
    tipo: 'percentual',
    percentual: 33.33,
    abaterCusto: true,
    taxaCartao: { credito: 3, debito: 0 },
  },
  vencimento: { tipo: 'dia_do_mes_seguinte', dia: 5 },
};

test('regra guardada → formulário → os mesmos dados', () => {
  const fixa = {
    limites: { profissionalId: null, especialidadeId: null, convenioId: null, categoriaId: null },
    calculo: { tipo: 'fixo', valorCentavos: 5000 },
    vencimento: { tipo: 'dias_depois', dias: 15 },
  };

  for (const dados of [completa, fixa]) {
    assert.deepEqual(corpoDaRegra(valoresDaRegra(' Regra ', dados)).corpo, {
      nome: 'Regra',
      dados,
    });
  }
});

test('trocar para valor fixo não leva custo nem taxa', () => {
  const valores = { ...valoresDaRegra('R', completa), calculo: 'fixo', valorFixo: '50,00' };

  assert.deepEqual(corpoDaRegra(valores).corpo.dados.calculo, {
    tipo: 'fixo',
    valorCentavos: 5000,
  });
});

test('regra incompleta acusa cada campo, com as chaves do back', () => {
  assert.deepEqual(Object.keys(corpoDaRegra(valoresDaRegra()).erros), [
    'nome',
    'dados.calculo.percentual',
  ]);

  const valores = {
    ...valoresDaRegra('R', completa),
    taxaDebito: '',
    vencimento: 'dias_depois',
    dias: '366',
  };

  assert.deepEqual(Object.keys(corpoDaRegra(valores).erros), [
    'dados.calculo.taxaCartao.debito',
    'dados.vencimento.dias',
  ]);

  assert.ok(corpoDaRegra({ ...valoresDaRegra('R', completa), percentual: '100,01' }).erros);
});

test('a regra em português', () => {
  const nomes = new Map([
    ['a', 'Ana'],
    ['c', 'Azul'],
  ]);

  assert.equal(
    descreverRegra(completa, nomes),
    'Ana recebe 33,33% do que o cliente paga, depois de descontar o custo e a taxa do cartão (3% no crédito, 0% no débito). Só para convênio Azul. Vence no dia 5 do mês seguinte.',
  );
});

test('aviso de quem ficou sem regra', () => {
  assert.equal(avisoSemRegra([]), null);
  assert.equal(avisoSemRegra(undefined), null);
  assert.match(avisoSemRegra([{ nome: 'Bia' }]), /^Bia não tem regra/);
  assert.match(avisoSemRegra([{ nome: 'Ana' }, { nome: 'Bia' }]), /^Ana e Bia não têm regra/);
});

test('profissional: só vai o que mudou, e null apaga o vínculo', () => {
  const atual = { nome: 'Ana', usuarioId: 'u', especialidade: { id: 'e', nome: 'Orto' } };

  assert.deepEqual(
    mudancasDoProfissional(atual, { nome: 'Ana ', usuarioId: '', especialidadeId: 'e' }),
    { usuarioId: null },
  );

  assert.deepEqual(
    mudancasDoProfissional(null, { nome: 'Bia', usuarioId: '', especialidadeId: '' }),
    { nome: 'Bia', usuarioId: null, especialidadeId: null },
  );
});

test('opções do cadastro mantêm a escolhida, mesmo arquivada', () => {
  const itens = [
    { id: '1', nome: 'Um', arquivada: false },
    { id: '2', nome: 'Dois', arquivada: true },
  ];

  assert.deepEqual(
    opcoesDoCadastro(itens).map(({ valor }) => valor),
    ['1'],
  );

  assert.equal(opcoesDoCadastro(itens, itens[1])[1].rotulo, 'Dois (arquivado)');
});

test('query das comissões ignora estado desconhecido', () => {
  assert.equal(queryDasComissoes({ estado: 'x' }), 'page=1&perPage=50');

  assert.equal(
    queryDasComissoes({ estado: 'pendente', profissionalId: 'a', page: 2, perPage: 1 }),
    'estado=pendente&profissionalId=a&page=2&perPage=1',
  );
});
