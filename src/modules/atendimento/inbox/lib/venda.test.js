import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { comEtapaTrocada, etapasAbertasDoPipeline, valorDaVenda } from './venda.js';

const VENDA = {
  oportunidadeId: 'o1',
  pipelineId: 'p1',
  pipelineNome: 'Vendas',
  etapaId: 'novo',
  etapaNome: 'Novo',
  valor: 1500,
  moeda: 'BRL',
};

describe('valorDaVenda', () => {
  it('formata em reais; sem valor ou sem venda, null', () => {
    assert.match(valorDaVenda(VENDA), /^R\$\s1\.500,00$/);
    assert.equal(valorDaVenda({ ...VENDA, valor: null }), null);
    assert.equal(valorDaVenda(null), null);
  });
});

describe('etapasAbertasDoPipeline', () => {
  const pipelines = [
    {
      id: 'p1',
      status: [
        { key: 'novo', label: 'Novo', category: 'aberto' },
        { key: 'proposta', label: 'Proposta', category: 'aberto' },
        { key: 'ganho', label: 'Ganho', category: 'ganho' },
        { key: 'perdido', label: 'Perdido', category: 'perdido' },
      ],
    },
    { id: 'p2', status: [{ key: 'x', label: 'X', category: 'aberto' }] },
  ];

  it('só as abertas do pipeline da oportunidade, na ordem', () => {
    assert.deepEqual(etapasAbertasDoPipeline(pipelines, VENDA), [
      { key: 'novo', label: 'Novo' },
      { key: 'proposta', label: 'Proposta' },
    ]);
  });

  it('sem pipelines carregados ou pipeline desconhecido, lista vazia', () => {
    assert.deepEqual(etapasAbertasDoPipeline(undefined, VENDA), []);
    assert.deepEqual(etapasAbertasDoPipeline(pipelines, { pipelineId: 'zz' }), []);
  });
});

describe('comEtapaTrocada', () => {
  const dados = {
    pages: [
      {
        itens: [
          { id: 'c1', oportunidade: VENDA },
          { id: 'c2', oportunidade: null },
        ],
        proximoCursor: null,
      },
    ],
    pageParams: [null],
  };

  it('troca a etapa da oportunidade e preserva o resto', () => {
    const novo = comEtapaTrocada(dados, 'o1', { key: 'proposta', label: 'Proposta' });

    assert.equal(novo.pages[0].itens[0].oportunidade.etapaId, 'proposta');
    assert.equal(novo.pages[0].itens[0].oportunidade.etapaNome, 'Proposta');
    assert.equal(novo.pages[0].itens[0].oportunidade.valor, 1500);
    assert.equal(novo.pages[0].itens[1], dados.pages[0].itens[1]);
    assert.equal(dados.pages[0].itens[0].oportunidade.etapaId, 'novo');
    assert.deepEqual(novo.pageParams, [null]);
  });

  it('oportunidade desconhecida ou cache vazio não quebra', () => {
    const igual = comEtapaTrocada(dados, 'outra', { key: 'k', label: 'K' });

    assert.equal(igual.pages[0].itens[0].oportunidade.etapaId, 'novo');
    assert.equal(comEtapaTrocada(undefined, 'o1', { key: 'k', label: 'K' }), undefined);
  });
});
