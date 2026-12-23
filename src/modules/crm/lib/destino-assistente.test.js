import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  CAUSAS_DESTINO_TEXTO,
  etapasDoDestino,
  mudouDestino,
  payloadDoDestino,
  pipelinesDoDestino,
  textoDaCausa,
  valoresDoDestino,
} from './destino-assistente.js';

const PIPELINES = [
  {
    id: 'p-ativo',
    nome: 'Vendas',
    ativo: true,
    visivelOperador: true,
    status: [
      { key: 'novo', label: 'Novo', category: 'aberto', ativo: true },
      { key: 'proposta', label: 'Proposta', category: 'aberto', ativo: true },
      { key: 'parado', label: 'Parado', category: 'aberto', ativo: false },
      { key: 'ganho', label: 'Ganho', category: 'ganho', ativo: true },
    ],
  },
  {
    id: 'p-oculto',
    nome: 'Diretoria',
    ativo: true,
    visivelOperador: false,
    status: [{ key: 'novo', label: 'Novo', category: 'aberto', ativo: true }],
  },
  {
    id: 'p-inativo',
    nome: 'Antigo',
    ativo: false,
    visivelOperador: true,
    status: [],
  },
];

test('pipelines do seletor: só ativos e visíveis ao operador', () => {
  assert.deepEqual(pipelinesDoDestino(PIPELINES), [{ valor: 'p-ativo', rotulo: 'Vendas' }]);
});

test('pipelines do seletor: o escolhido que não vale aparece marcado, para não sumir', () => {
  assert.deepEqual(pipelinesDoDestino(PIPELINES, 'p-oculto'), [
    { valor: 'p-ativo', rotulo: 'Vendas' },
    { valor: 'p-oculto', rotulo: 'Diretoria (oculto ao operador)' },
  ]);

  assert.deepEqual(pipelinesDoDestino(PIPELINES, 'p-inativo').at(-1), {
    valor: 'p-inativo',
    rotulo: 'Antigo (inativo)',
  });
});

test('etapas do seletor: só abertas e ativas do pipeline escolhido', () => {
  assert.deepEqual(etapasDoDestino(PIPELINES[0]), [
    { valor: 'novo', rotulo: 'Novo' },
    { valor: 'proposta', rotulo: 'Proposta' },
  ]);
});

test('etapas do seletor: sem pipeline escolhido, lista vazia', () => {
  assert.deepEqual(etapasDoDestino(undefined), []);
});

test('etapa escolhida que não é aberta nem ativa entra marcada como indisponível', () => {
  assert.deepEqual(etapasDoDestino(PIPELINES[0], 'parado').at(-1), {
    valor: 'parado',
    rotulo: 'Parado (indisponível)',
  });

  assert.deepEqual(etapasDoDestino(PIPELINES[0], 'sumiu').at(-1), {
    valor: 'sumiu',
    rotulo: 'sumiu (indisponível)',
  });
});

test('valores do formulário nascem do destino salvo ou vazios', () => {
  assert.deepEqual(valoresDoDestino(null), { pipelineId: '', statusKey: '' });

  assert.deepEqual(valoresDoDestino({ pipelineId: 'p-ativo', statusKey: 'novo', valido: true }), {
    pipelineId: 'p-ativo',
    statusKey: 'novo',
  });
});

test('mudou: compara com o destino salvo, e sem destino só conta o que foi escolhido', () => {
  const destino = { pipelineId: 'p-ativo', statusKey: 'novo', valido: true };

  assert.equal(mudouDestino({ pipelineId: 'p-ativo', statusKey: 'novo' }, destino), false);
  assert.equal(mudouDestino({ pipelineId: 'p-ativo', statusKey: 'proposta' }, destino), true);
  assert.equal(mudouDestino({ pipelineId: '', statusKey: '' }, null), false);
  assert.equal(mudouDestino({ pipelineId: 'p-ativo', statusKey: '' }, null), true);
});

test('payload do PUT: só pipelineId e statusKey', () => {
  assert.deepEqual(payloadDoDestino({ pipelineId: 'p-ativo', statusKey: 'novo' }), {
    pipelineId: 'p-ativo',
    statusKey: 'novo',
  });
});

test('causa do destino inválido em português, com cobertura de todas as causas do back', () => {
  for (const causa of [
    'pipeline_inativo',
    'pipeline_oculto',
    'etapa_inexistente',
    'etapa_inativa',
    'etapa_fechada',
    'sem_configuracao',
  ]) {
    assert.ok(CAUSAS_DESTINO_TEXTO[causa], causa);
  }

  assert.equal(textoDaCausa('pipeline_oculto'), CAUSAS_DESTINO_TEXTO.pipeline_oculto);
  assert.match(textoDaCausa('etapa_fechada'), /ganho ou perdido/);
  assert.equal(textoDaCausa('causa_nova'), CAUSAS_DESTINO_TEXTO.sem_configuracao);
});
