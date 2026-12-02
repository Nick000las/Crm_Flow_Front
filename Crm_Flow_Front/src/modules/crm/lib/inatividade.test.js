import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  alternarStatus,
  comStaleDaysDaCategoria,
  comStaleDaysDaCriacao,
  diasDoStatus,
  diasEsfriando,
  erroDoPipeline,
  errosLocais,
  filtroDaBusca,
  inatividadeParaEnvio,
  pipelineDaConsulta,
  pipelinesDoSeletor,
  staleDaysParaEnvio,
  statusEsfria,
  textoEsfriando,
  valoresDaInatividade,
} from './inatividade.js';

const AGORA = new Date('2026-10-18T12:00:00.000Z');

const lista = [
  { id: '1', key: 'novo', label: 'Novo', color: null, category: 'aberto', ativo: true, dias: 1 },
  {
    id: '2',
    key: 'proposta',
    label: 'Proposta',
    color: null,
    category: 'aberto',
    ativo: true,
    dias: null,
  },
  {
    id: '3',
    key: 'ganho',
    label: 'Ganho',
    color: null,
    category: 'ganho',
    ativo: true,
    dias: null,
  },
];

test('filtroDaBusca: sem a flag, esfriando sai; com a flag, fica', () => {
  const filtro = { filtros: [], esfriando: true, valorMin: 10 };

  assert.deepEqual(filtroDaBusca(filtro, false), { filtros: [], valorMin: 10 });
  assert.equal(filtroDaBusca(filtro, true), filtro);

  const semEsfriando = { filtros: [] };

  assert.equal(filtroDaBusca(semEsfriando, false), semEsfriando);
});

test('diasEsfriando conta dias inteiros para baixo', () => {
  assert.equal(diasEsfriando('2026-10-18T02:00:00.000Z', AGORA), 0);
  assert.equal(diasEsfriando('2026-10-17T06:00:00.000Z', AGORA), 1);
  assert.equal(diasEsfriando('2026-10-08T12:00:00.000Z', AGORA), 10);
  assert.equal(diasEsfriando(null, AGORA), null);
  assert.equal(diasEsfriando('não é data', AGORA), null);
});

test('textoEsfriando', () => {
  assert.equal(textoEsfriando('2026-10-18T02:00:00.000Z', AGORA), 'Esfriando desde hoje');
  assert.equal(textoEsfriando('2026-10-17T06:00:00.000Z', AGORA), 'Esfriando há 1 dia');
  assert.equal(textoEsfriando('2026-10-15T12:00:00.000Z', AGORA), 'Esfriando há 3 dias');
  assert.equal(textoEsfriando(null, AGORA), '');
});

test('só status aberto esfria', () => {
  assert.equal(statusEsfria(lista[0]), true);
  assert.equal(statusEsfria(lista[2]), false);
});

test('valores do form a partir da lista', () => {
  assert.deepEqual(valoresDaInatividade(lista), {
    novo: { ligado: true, dias: '1' },
    proposta: { ligado: false, dias: '' },
    ganho: { ligado: false, dias: '' },
  });
});

test('ligar sem dias sugere o padrão; desligar guarda o digitado', () => {
  assert.deepEqual(alternarStatus({ ligado: false, dias: '' }, true), { ligado: true, dias: '7' });

  assert.deepEqual(alternarStatus({ ligado: false, dias: '12' }, true), {
    ligado: true,
    dias: '12',
  });

  assert.deepEqual(alternarStatus({ ligado: true, dias: '12' }, false), {
    ligado: false,
    dias: '12',
  });
});

test('errosLocais: inteiro de 1 a 365 só nos ligados', () => {
  const erros = errosLocais({
    a: { ligado: true, dias: '0' },
    b: { ligado: true, dias: '366' },
    c: { ligado: true, dias: '2.5' },
    d: { ligado: true, dias: '' },
    e: { ligado: true, dias: ' 30 ' },
    f: { ligado: false, dias: 'x' },
  });

  assert.deepEqual(Object.keys(erros), ['a', 'b', 'c', 'd']);
});

test('inatividadeParaEnvio: só as mudanças, null para desligar', () => {
  const valores = valoresDaInatividade(lista);

  assert.equal(inatividadeParaEnvio(valores, lista), null);

  assert.deepEqual(
    inatividadeParaEnvio(
      { ...valores, novo: { ligado: false, dias: '1' }, proposta: { ligado: true, dias: '7' } },
      lista,
    ),
    { novo: null, proposta: 7 },
  );
});

test('inatividadeParaEnvio nunca manda status fechado', () => {
  const valores = { ...valoresDaInatividade(lista), ganho: { ligado: true, dias: '5' } };

  assert.equal(inatividadeParaEnvio(valores, lista), null);
});

// --- B3: por pipeline ---

const PIPELINES = [
  { id: 'p-at', nome: 'Atendimento', padrao: false, ativo: true },
  { id: 'p-old', nome: 'Antigo', padrao: false, ativo: false },
  { id: 'p-vendas', nome: 'Vendas', padrao: true, ativo: true },
];

test('pipelineDaConsulta: o da URL, senão o padrão; sem lista, null', () => {
  assert.equal(pipelineDaConsulta(PIPELINES, 'p-at').id, 'p-at');
  assert.equal(pipelineDaConsulta(PIPELINES, 'sumiu').id, 'p-vendas');
  assert.equal(pipelineDaConsulta(PIPELINES, null).id, 'p-vendas');
  assert.equal(pipelineDaConsulta([PIPELINES[0]], 'x').id, 'p-at');
  assert.equal(pipelineDaConsulta([], 'p-at'), null);
  assert.equal(pipelineDaConsulta(undefined, 'p-at'), null);
});

test('pipelinesDoSeletor: padrão, ativos, inativos marcados', () => {
  assert.deepEqual(pipelinesDoSeletor(PIPELINES), [
    { valor: 'p-vendas', rotulo: 'Vendas' },
    { valor: 'p-at', rotulo: 'Atendimento' },
    { valor: 'p-old', rotulo: 'Antigo (inativo)' },
  ]);
});

test('erroDoPipeline: 404 e 400 em pipelineId; o resto não', () => {
  assert.equal(erroDoPipeline({ status: 404 }), true);
  assert.equal(erroDoPipeline({ status: 400, fields: { pipelineId: ['Id inválido'] } }), true);
  assert.equal(erroDoPipeline({ status: 400, fields: { 'status.novo': ['x'] } }), false);
  assert.equal(erroDoPipeline({ status: 403 }), false);
  assert.equal(erroDoPipeline(null), false);
});

test('diasDoStatus: pelo id, null sem lista ou desligado', () => {
  assert.equal(diasDoStatus(lista, '1'), 1);
  assert.equal(diasDoStatus(lista, 'nao-existe'), null);
  assert.equal(diasDoStatus(undefined, '1'), null);
});

test('staleDaysParaEnvio: vazio desliga, fora de 1–365 é erro, igual não envia', () => {
  assert.deepEqual(staleDaysParaEnvio('5', null), { valor: 5 });
  assert.deepEqual(staleDaysParaEnvio(' 5 ', 3), { valor: 5 });
  assert.deepEqual(staleDaysParaEnvio('', 5), { valor: null });
  assert.equal(staleDaysParaEnvio('5', 5), null);
  assert.equal(staleDaysParaEnvio('', null), null);
  assert.ok('erro' in staleDaysParaEnvio('0', null));
  assert.ok('erro' in staleDaysParaEnvio('366', null));
  assert.ok('erro' in staleDaysParaEnvio('2.5', null));
});

test('comStaleDaysDaCategoria: aberto → fechado leva staleDays null', () => {
  const aberto = { category: 'aberto' };

  assert.deepEqual(comStaleDaysDaCategoria({ category: 'ganho' }, aberto), {
    category: 'ganho',
    staleDays: null,
  });

  assert.deepEqual(comStaleDaysDaCategoria({ label: 'X' }, aberto), { label: 'X' });

  assert.deepEqual(comStaleDaysDaCategoria({ category: 'aberto' }, { category: 'ganho' }), {
    category: 'aberto',
  });

  assert.deepEqual(comStaleDaysDaCategoria({ category: 'perdido' }, { category: 'ganho' }), {
    category: 'perdido',
  });

  assert.equal(comStaleDaysDaCategoria(null, aberto), null);
});

test('comStaleDaysDaCriacao: dias opcionais no POST do status aberto', () => {
  const corpo = { label: 'Proposta', category: 'aberto' };

  assert.deepEqual(comStaleDaysDaCriacao(corpo, ''), { corpo });
  assert.deepEqual(comStaleDaysDaCriacao(corpo, '  '), { corpo });
  assert.deepEqual(comStaleDaysDaCriacao(corpo, '7'), { corpo: { ...corpo, staleDays: 7 } });
  assert.deepEqual(comStaleDaysDaCriacao(corpo, '365'), { corpo: { ...corpo, staleDays: 365 } });

  for (const texto of ['0', '366', '2,5', 'abc']) {
    assert.ok('erro' in comStaleDaysDaCriacao(corpo, texto), texto);
  }
});
