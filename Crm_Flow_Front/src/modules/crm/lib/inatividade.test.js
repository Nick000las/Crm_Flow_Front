import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  contagemDoResumo,
  diasEsfriando,
  erroDoPipeline,
  errosLocais,
  filtroDaBusca,
  pipelineDaConsulta,
  pipelinesDoSeletor,
  resumoDaInatividade,
  searchDoEditorDoFunil,
  staleDaysParaEnvio,
  statusEsfria,
  textoEsfriando,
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

test('searchDoEditorDoFunil: abre o editor do funil em Configurações → Funis', () => {
  assert.equal(searchDoEditorDoFunil('f1'), '?pipeline=f1&editar=funil');
  assert.equal(searchDoEditorDoFunil(null), '?editar=funil');
});

test('resumoDaInatividade: somente leitura, sem transformar null em zero', () => {
  const resumo = resumoDaInatividade(lista);

  assert.deepEqual(
    resumo.map(({ key, esfria, texto }) => ({ key, esfria, texto })),
    [
      { key: 'novo', esfria: true, texto: 'Esfria após 1 dia' },
      { key: 'proposta', esfria: false, texto: 'Não esfria' },
      { key: 'ganho', esfria: false, texto: 'Etapa final não esfria' },
    ],
  );

  assert.deepEqual(contagemDoResumo(resumo), { abertas: 2, esfriam: 1 });
  assert.deepEqual(resumoDaInatividade(undefined), []);
});

test('resumoDaInatividade: etapa fechada com dias antigos não esfria', () => {
  const [ganho] = resumoDaInatividade([{ ...lista[2], dias: 5 }]);

  assert.equal(ganho.esfria, false);
});
