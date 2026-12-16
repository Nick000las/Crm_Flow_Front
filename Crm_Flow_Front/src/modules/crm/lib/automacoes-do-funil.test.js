/**
 * @file Testa as regras da tela de gatilhos de etapa: exemplo, validação, corpo e textos.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  acaoNova,
  AUTONOMIAS,
  corpoDosGatilhos,
  etapaSugerida,
  gatilhoDeExemplo,
  gatilhoNovo,
  resumoDoGatilho,
  rotuloDoMotivo,
  textoDaExecucao,
  TIPOS_DE_ACAO,
  validarGatilhos,
} from './automacoes-do-funil.js';

const id = () => 'g1';
const etapas = [
  { chave: 'novo', nome: 'Novo', categoria: 'aberto' },
  { chave: 'proposta', nome: 'Proposta enviada', categoria: 'aberto' },
  { chave: 'ganho', nome: 'Ganho', categoria: 'ganho' },
];

test('o exemplo usa a etapa Proposta, cria tarefa e manda o primeiro template com aprovação', () => {
  const etapa = etapaSugerida(etapas);
  const gatilho = gatilhoDeExemplo('p1', etapa, [{ id: 't1' }], id);

  assert.equal(etapa.chave, 'proposta');

  assert.deepEqual(
    gatilho.acoes.map((acao) => [acao.tipo, acao.autonomia]),
    [
      [TIPOS_DE_ACAO.CRIAR_TAREFA, AUTONOMIAS.AUTONOMO],
      [TIPOS_DE_ACAO.ENVIAR_TEMPLATE, AUTONOMIAS.APROVACAO],
    ],
  );

  assert.equal(gatilho.acoes[1].templateId, 't1');
  assert.equal(gatilhoDeExemplo('p1', etapa, [], id).acoes.length, 1);
});

test('a validação ensina o que fazer e usa as chaves do back', () => {
  const gatilho = gatilhoNovo('p1', '', id);

  gatilho.acoes.push({ ...acaoNova(TIPOS_DE_ACAO.CRIAR_TAREFA), prazoEmDias: 99, titulo: 'x' });
  gatilho.acoes.push(acaoNova(TIPOS_DE_ACAO.ENVIAR_TEMPLATE));

  const erros = validarGatilhos([gatilho]);

  assert.deepEqual(Object.keys(erros).sort(), [
    'gatilhos.0.acoes.0.titulo',
    'gatilhos.0.acoes.1.prazoEmDias',
    'gatilhos.0.acoes.2.templateId',
    'gatilhos.0.etapa',
  ]);

  assert.deepEqual(validarGatilhos([{ ...gatilhoNovo('p1', 'novo', id), acoes: [] }]), {
    'gatilhos.0.acoes': 'Adicione ao menos uma ação: criar tarefa ou enviar template.',
  });
});

test('o corpo do PUT limpa textos e converte o prazo', () => {
  const gatilho = gatilhoNovo('p1', 'proposta', id);

  gatilho.acoes[0] = { ...gatilho.acoes[0], titulo: '  Ligar  ', prazoEmDias: '3', notas: ' ' };

  assert.deepEqual(corpoDosGatilhos([gatilho]), [
    {
      id: 'g1',
      etapa: 'proposta',
      nome: null,
      ativo: true,
      acoes: [
        {
          tipo: 'criar_tarefa',
          autonomia: 'autonomo',
          titulo: 'Ligar',
          notas: null,
          prazoEmDias: 3,
          responsavelId: null,
        },
      ],
    },
  ]);
});

test('resumo e histórico na linguagem do dono', () => {
  const nomeDaEtapa = new Map([['proposta', 'Proposta enviada']]);
  const gatilho = gatilhoDeExemplo('p1', etapas[1], [{ id: 't1' }], id);

  assert.equal(
    resumoDoGatilho(gatilho, nomeDaEtapa),
    'Quando entrar em Proposta enviada: criar tarefa, enviar template',
  );

  assert.deepEqual(
    textoDaExecucao(
      {
        acaoTipo: 'enviar_template',
        acao: { templateId: 't1' },
        etapa: 'proposta',
        motivo: 'opt_out',
      },
      { nomeDaEtapa, nomeDoTemplate: new Map([['t1', 'proposta_pronta']]) },
    ),
    {
      titulo: 'Enviar template proposta_pronta ao entrar em Proposta enviada',
      detalhe: 'Motivo: a pessoa pediu para não receber mensagens.',
    },
  );

  assert.equal(rotuloDoMotivo('codigo_novo'), 'codigo novo');
  assert.equal(rotuloDoMotivo(null), null);
});
