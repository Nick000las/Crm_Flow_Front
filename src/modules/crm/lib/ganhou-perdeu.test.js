import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  alvoNaDirecao,
  avisoDaFaixa,
  colunasDaVisao,
  colunasDoFunil,
  consultaDaVisao,
  corpoDoMover,
  etapasFinais,
  faixaMuda,
  faixasDoQuadro,
  idDaFaixa,
  pedeListaDeMotivos,
  tipoDaFaixa,
} from './ganhou-perdeu.js';

const coluna = (ref, categoria, ativa = true) => ({ ref, nome: ref, cor: null, categoria, ativa });
const FUNIL = [
  coluna('novo', 'aberto'),
  coluna('proposta', 'aberto'),
  coluna('ganho-antigo', 'ganho', false),
  coluna('ganho', 'ganho'),
  coluna('ganho-2', 'ganho'),
  coluna('perdido', 'perdido'),
  coluna('perdido-2', 'perdido'),
];

test('etapasFinais usa a primeira etapa ativa de cada categoria, por ordem', () => {
  const { ganho, perdido } = etapasFinais(FUNIL);

  assert.equal(ganho.ref, 'ganho');
  assert.equal(perdido.ref, 'perdido');
});

test('etapasFinais devolve null quando não há etapa ativa da categoria', () => {
  const { ganho, perdido } = etapasFinais([coluna('novo', 'aberto'), coluna('x', 'ganho', false)]);

  assert.equal(ganho, null);
  assert.equal(perdido, null);
});

test('faixasDoQuadro monta Ganhou e Perdeu com a coluna de destino, e some a que não tem etapa', () => {
  assert.deepEqual(
    faixasDoQuadro(FUNIL).map(({ tipo, rotulo, coluna: destino }) => [tipo, rotulo, destino.ref]),
    [
      ['ganhou', 'Ganhou', 'ganho'],
      ['perdeu', 'Perdeu', 'perdido'],
    ],
  );

  assert.deepEqual(
    faixasDoQuadro([coluna('novo', 'aberto'), coluna('perdido', 'perdido')]).map((f) => f.tipo),
    ['perdeu'],
  );
});

test('ids de faixa não colidem com colunas e voltam ao tipo', () => {
  assert.equal(tipoDaFaixa(idDaFaixa('ganhou')), 'ganhou');
  assert.equal(tipoDaFaixa(idDaFaixa('perdeu')), 'perdeu');
  assert.equal(tipoDaFaixa('ganho'), null);
  assert.equal(tipoDaFaixa('faixa-outra'), null);
  assert.equal(tipoDaFaixa(undefined), null);
});

test('faixaMuda: soltar na etapa em que o card já está não faz nada', () => {
  const [ganhou] = faixasDoQuadro(FUNIL);

  assert.equal(faixaMuda(ganhou, 'novo'), true);
  assert.equal(faixaMuda(ganhou, 'ganho'), false);
  assert.equal(faixaMuda(undefined, 'novo'), false);
});

test('colunasDaVisao: o quadro só tem etapas abertas; "Ganhos / Perdidos" só as finais', () => {
  assert.deepEqual(
    colunasDaVisao(FUNIL, false).map((c) => c.ref),
    ['novo', 'proposta'],
  );

  assert.deepEqual(
    colunasDaVisao(FUNIL, true).map((c) => c.ref),
    ['ganho-antigo', 'ganho', 'ganho-2', 'perdido', 'perdido-2'],
  );
});

test('consultaDaVisao: sem a visão, a consulta fica como está; com ela, entra categoriaDaEtapa', () => {
  const consulta = { filtros: { busca: 'ana' }, ordem: { campo: 'nome', direcao: 'asc' } };

  assert.equal(consultaDaVisao(consulta, false), consulta);
  assert.equal(consultaDaVisao(null, true), null);

  assert.deepEqual(consultaDaVisao(consulta, true), {
    ordem: consulta.ordem,
    filtros: { busca: 'ana', categoriaDaEtapa: ['ganho', 'perdido'] },
  });

  assert.deepEqual(consultaDaVisao({}, true).filtros, { categoriaDaEtapa: ['ganho', 'perdido'] });
});

test('corpoDoMover: versão de quem gravou vence a do card; filtro e campos só quando existem', () => {
  assert.deepEqual(corpoDoMover({ colunaDestino: 'ganho', atualizadoEm: 'v1' }), {
    colunaDestino: 'ganho',
    expectedUpdatedAt: 'v1',
  });

  assert.deepEqual(
    corpoDoMover({
      colunaDestino: 'perdido',
      atualizadoEm: 'v1',
      versao: 'v2',
      filtros: { busca: 'x' },
      campos: { motivoPerda: 'Preço' },
    }),
    {
      colunaDestino: 'perdido',
      expectedUpdatedAt: 'v2',
      filtros: { busca: 'x' },
      campos: { motivoPerda: 'Preço' },
    },
  );
});

test('pedeListaDeMotivos: só com o campo editável e com opções', () => {
  assert.equal(pedeListaDeMotivos(null), false);
  assert.equal(pedeListaDeMotivos({ opcoes: [] }), false);
  assert.equal(pedeListaDeMotivos({ opcoes: ['Preço'], acesso: 'view' }), false);
  assert.equal(pedeListaDeMotivos({ opcoes: ['Preço'], acesso: 'edit' }), true);
  assert.equal(pedeListaDeMotivos({ opcoes: ['Preço'] }), true);
});

test('avisoDaFaixa diz para onde o card foi', () => {
  assert.equal(avisoDaFaixa('ganhou', 'Ana', 'Fechado'), 'Ganhou: "Ana" foi para Fechado.');
  assert.equal(avisoDaFaixa('perdeu', 'Ana', 'Perdido'), 'Perdeu: "Ana" foi para Perdido.');
});

test('alvoNaDirecao escolhe o destino mais próximo na direção da seta', () => {
  const alvos = [
    { id: 'novo', centro: { x: 100, y: 100 } },
    { id: 'proposta', centro: { x: 400, y: 100 } },
    { id: 'faixa-ganhou', centro: { x: 200, y: 700 } },
    { id: 'faixa-perdeu', centro: { x: 600, y: 700 } },
  ];
  const noNovo = { x: 100, y: 100 };

  assert.equal(alvoNaDirecao('ArrowRight', noNovo, alvos)?.id, 'proposta');
  assert.equal(alvoNaDirecao('ArrowDown', noNovo, alvos)?.id, 'faixa-ganhou');
  assert.equal(alvoNaDirecao('ArrowLeft', noNovo, alvos), null);
  assert.equal(alvoNaDirecao('ArrowUp', { x: 600, y: 700 }, alvos)?.id, 'proposta');
  assert.equal(alvoNaDirecao('ArrowRight', { x: 200, y: 700 }, alvos)?.id, 'faixa-perdeu');
});

test('colunasDoFunil: as etapas do funil viram colunas para ganhar e perder sem o Kanban', () => {
  const pipeline = {
    status: [
      { key: 'novo', label: 'Novo', category: 'aberto', ativo: true },
      { key: 'ganho', label: 'Ganho', category: 'ganho', ativo: true },
      { key: 'perdido', label: 'Perdido', category: 'perdido', ativo: false },
    ],
  };
  const { ganho, perdido } = etapasFinais(colunasDoFunil(pipeline));

  assert.equal(ganho.ref, 'ganho');
  assert.equal(ganho.nome, 'Ganho');
  assert.equal(perdido, null);
  assert.deepEqual(colunasDoFunil(undefined), []);
});
