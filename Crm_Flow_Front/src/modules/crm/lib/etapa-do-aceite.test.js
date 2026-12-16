import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  corpoDoAceite,
  funisDoAceite,
  mudouAceite,
  NAO_MOVER,
  opcoesDaEtapaDoAceite,
  TEXTOS_ETAPA_DO_ACEITE,
  valoresDoAceite,
} from './etapa-do-aceite.js';

const PIPELINES = [
  {
    id: 'p-vendas',
    nome: 'Vendas',
    ativo: true,
    status: [
      { key: 'novo', label: 'Novo', category: 'aberto', ativo: true },
      { key: 'fechamento', label: 'Fechamento', category: 'aberto', ativo: true },
      { key: 'parado', label: 'Parado', category: 'aberto', ativo: false },
      { key: 'ganho', label: 'Ganho', category: 'ganho', ativo: true },
      { key: 'perdido', label: 'Perdido', category: 'perdido', ativo: true },
    ],
  },
  { id: 'p-pos', nome: 'Pós-venda', ativo: true, status: [] },
  { id: 'p-antigo', nome: 'Antigo', ativo: false, status: [] },
];

test('opções: "Não mover", etapas abertas e de ganho ativas; nunca perdido nem inativa', () => {
  const opcoes = opcoesDaEtapaDoAceite(PIPELINES[0]);

  assert.deepEqual(
    opcoes.map((opcao) => opcao.valor),
    [NAO_MOVER, 'novo', 'fechamento', 'ganho'],
  );

  assert.equal(opcoes[0].rotulo, TEXTOS_ETAPA_DO_ACEITE.NAO_MOVER);
});

test('a etapa gravada que não vale mais aparece marcada como indisponível', () => {
  const opcoes = opcoesDaEtapaDoAceite(PIPELINES[0], 'parado');

  assert.deepEqual(opcoes.at(-1), { valor: 'parado', rotulo: 'Parado (indisponível)' });
});

test('valores: cada funil com a etapa gravada ou "Não mover"', () => {
  const valores = valoresDoAceite(
    { etapas: [{ pipelineId: 'p-vendas', etapa: 'fechamento' }] },
    PIPELINES,
  );

  assert.deepEqual(valores, {
    'p-vendas': 'fechamento',
    'p-pos': NAO_MOVER,
    'p-antigo': NAO_MOVER,
  });

  assert.deepEqual(valoresDoAceite(null, []), {});
});

test('corpo: só os funis com etapa, na ordem dos funis; funil apagado sai', () => {
  const corpo = corpoDoAceite(
    { 'p-pos': NAO_MOVER, 'p-vendas': 'ganho', 'p-apagado': 'novo' },
    PIPELINES,
  );

  assert.deepEqual(corpo, { etapas: [{ pipelineId: 'p-vendas', etapa: 'ganho' }] });
});

test('mudou: compara com o gravado, sem contar "Não mover" como mudança', () => {
  const gravado = { etapas: [{ pipelineId: 'p-vendas', etapa: 'fechamento' }] };
  const iguais = valoresDoAceite(gravado, PIPELINES);

  assert.equal(mudouAceite(iguais, gravado, PIPELINES), false);
  assert.equal(mudouAceite({ ...iguais, 'p-vendas': 'ganho' }, gravado, PIPELINES), true);
  assert.equal(mudouAceite({ ...iguais, 'p-vendas': NAO_MOVER }, gravado, PIPELINES), true);
});

test('funis: os ativos e o inativo que ainda tem etapa gravada', () => {
  assert.deepEqual(
    funisDoAceite(PIPELINES, {}).map((pipeline) => pipeline.id),
    ['p-vendas', 'p-pos'],
  );

  assert.deepEqual(
    funisDoAceite(PIPELINES, { 'p-antigo': 'novo' }).map((pipeline) => pipeline.id),
    ['p-vendas', 'p-pos', 'p-antigo'],
  );
});
