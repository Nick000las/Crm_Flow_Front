/**
 * @file Testa as regras da tela de gatilhos de etapa: exemplo, validação, corpo e textos.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  acaoNova,
  AUTONOMIAS,
  cartoesDosGatilhos,
  corpoDosGatilhos,
  etapaInicialDo,
  etapasDoTipo,
  etapaSugerida,
  gatilhoDeExemplo,
  gatilhoNovo,
  idsDasReguas,
  opcoesDeNovaAutomacao,
  QUANDO,
  reguaDePosVenda,
  resumoDaRegua,
  resumoDoGatilho,
  rotuloDoMotivo,
  textoDaExecucao,
  TIPOS_DE_ACAO,
  validarGatilhos,
  validarLimite,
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
    'gatilhos.0.acoes': 'Adicione ao menos uma tarefa ou mensagem.',
  });
});

test('o corpo do PUT limpa textos e converte o prazo', () => {
  const gatilho = gatilhoNovo('p1', 'proposta', id);

  gatilho.acoes[0] = { ...gatilho.acoes[0], titulo: '  Ligar  ', prazoEmDias: '3', notas: ' ' };

  assert.deepEqual(corpoDosGatilhos([gatilho]), [
    {
      id: 'g1',
      etapa: 'proposta',
      quando: 'entrou_na_etapa',
      espera: null,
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
    resumoDoGatilho(gatilho, { nomeDaEtapa }),
    'Quando entrar em Proposta enviada: criar tarefa, enviar mensagem',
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
      titulo: 'Enviar mensagem proposta_pronta ao entrar em Proposta enviada',
      detalhe: 'Motivo: a pessoa pediu para não receber mensagens.',
    },
  );

  assert.equal(rotuloDoMotivo('codigo_novo'), 'codigo novo');
  assert.equal(rotuloDoMotivo(null), null);
  assert.match(rotuloDoMotivo('contato_bloqueado'), /bloqueado/);
});

test('pós-venda: nasce com mensagem, 7 dias e só aceita etapa de ganho', () => {
  const gatilho = gatilhoNovo('p1', etapaInicialDo(etapas, QUANDO.GANHO), id, QUANDO.GANHO);

  assert.equal(gatilho.etapa, 'ganho');
  assert.deepEqual(gatilho.espera, { quantidade: 7, unidade: 'dias' });

  assert.deepEqual(
    gatilho.acoes.map((acao) => acao.tipo),
    [TIPOS_DE_ACAO.ENVIAR_TEMPLATE],
  );

  assert.deepEqual(
    etapasDoTipo(etapas, QUANDO.GANHO).map((etapa) => etapa.chave),
    ['ganho'],
  );

  assert.deepEqual(
    etapasDoTipo(etapas, QUANDO.SEM_RESPOSTA).map((etapa) => etapa.chave),
    ['novo', 'proposta'],
  );

  assert.equal(etapasDoTipo(etapas, QUANDO.ENTROU_NA_ETAPA).length, etapas.length);

  const corpo = corpoDosGatilhos([
    { ...gatilho, acoes: [{ ...gatilho.acoes[0], templateId: 't1' }] },
  ]);

  assert.equal(corpo[0].quando, 'ganho');
  assert.deepEqual(corpo[0].espera, { quantidade: 7, unidade: 'dias' });
  assert.equal('maximoDeFollowUps' in corpo[0], false);

  assert.equal(
    resumoDoGatilho(gatilho, { nomeDaEtapa: new Map([['ganho', 'Ganho']]) }),
    '7 dias depois da venda: enviar mensagem',
  );
});

test('follow-up: 24 horas, no máximo 2, e a espera e o máximo são validados', () => {
  const gatilho = gatilhoNovo('p1', 'proposta', id, QUANDO.SEM_RESPOSTA);

  gatilho.acoes[0].templateId = 't1';

  assert.deepEqual(gatilho.espera, { quantidade: 24, unidade: 'horas' });
  assert.equal(gatilho.maximoDeFollowUps, 2);
  assert.deepEqual(validarGatilhos([gatilho]), {});

  assert.equal(corpoDosGatilhos([gatilho])[0].maximoDeFollowUps, 2);

  assert.deepEqual(
    Object.keys(
      validarGatilhos([
        { ...gatilho, espera: { quantidade: 0, unidade: 'horas' }, maximoDeFollowUps: 9 },
      ]),
    ).sort(),
    ['gatilhos.0.espera', 'gatilhos.0.maximoDeFollowUps'],
  );

  assert.deepEqual(
    Object.keys(validarGatilhos([{ ...gatilho, espera: { quantidade: 31, unidade: 'dias' } }])),
    ['gatilhos.0.espera'],
  );

  assert.deepEqual(
    validarGatilhos([{ ...gatilho, espera: { quantidade: 30, unidade: 'dias' } }]),
    {},
  );

  assert.equal(
    resumoDoGatilho(gatilho, { nomeDaEtapa: new Map([['proposta', 'Proposta enviada']]) }),
    'Cliente não responde há 24 horas em Proposta enviada (até 2 vezes): enviar mensagem',
  );

  const ganho = gatilhoNovo('p1', 'ganho', id, QUANDO.GANHO);

  assert.deepEqual(
    validarGatilhos([
      { ...ganho, acoes: gatilho.acoes, espera: { quantidade: 61, unidade: 'dias' } },
    ]),
    {
      'gatilhos.0.espera': 'Use de 0 a 60 dias depois da venda.',
    },
  );
});

test('o histórico diz de qual gatilho veio e quando a agendada sai', () => {
  const nomes = { nomeDaEtapa: new Map([['ganho', 'Ganho']]), nomeDoTemplate: new Map() };

  assert.equal(
    textoDaExecucao(
      { acaoTipo: 'enviar_template', acao: {}, etapa: 'ganho', quando: 'ganho' },
      nomes,
    ).titulo,
    'Enviar mensagem depois de ganhar em Ganho',
  );

  assert.equal(
    textoDaExecucao(
      {
        acaoTipo: 'enviar_template',
        acao: {},
        etapa: 'ganho',
        quando: 'sem_resposta',
        motivo: 'cliente_respondeu',
      },
      nomes,
    ).detalhe,
    'Motivo: o cliente respondeu.',
  );
});

test('a régua cria D+0, D+3 e D+7 na etapa de ganho, desligados', () => {
  let n = 0;
  const regua = reguaDePosVenda('p1', etapas, () => `g${(n += 1)}`);

  assert.deepEqual(
    regua.map((gatilho) => [gatilho.id, gatilho.etapa, gatilho.espera.quantidade, gatilho.ativo]),
    [
      ['g1', 'ganho', 0, false],
      ['g2', 'ganho', 3, false],
      ['g3', 'ganho', 7, false],
    ],
  );
});

test('data do cliente e reativação nascem desligadas, sem etapa, e são validadas', () => {
  const data = gatilhoNovo('p1', 'proposta', id, QUANDO.DATA_DO_CAMPO);
  const reativacao = gatilhoNovo('p1', 'proposta', id, QUANDO.SEM_INTERACAO);

  for (const gatilho of [data, reativacao]) {
    gatilho.acoes[0].templateId = 't1';
    assert.equal(gatilho.ativo, false);
    assert.equal(gatilho.etapa, '');
  }

  assert.deepEqual(Object.keys(validarGatilhos([data])), ['gatilhos.0.campo']);
  assert.deepEqual(validarGatilhos([{ ...data, campo: 'proximo_followup' }]), {});
  assert.deepEqual(validarGatilhos([reativacao]), {});

  assert.deepEqual(
    Object.keys(
      validarGatilhos([
        { ...reativacao, espera: { quantidade: 1, unidade: 'dias' }, intervaloMinimoDias: 1 },
      ]),
    ).sort(),
    ['gatilhos.0.espera', 'gatilhos.0.intervaloMinimoDias'],
  );

  const [corpo] = corpoDosGatilhos([{ ...data, campo: 'proximo_followup' }]);

  assert.equal(corpo.campo, 'proximo_followup');
  assert.equal(corpo.direcao, 'antes');
  assert.equal(corpoDosGatilhos([reativacao])[0].intervaloMinimoDias, 30);

  assert.equal(
    resumoDoGatilho(data, { nomeDaEtapa: new Map() }),
    '3 dias antes de uma data do cliente: enviar mensagem',
  );

  assert.equal(
    resumoDoGatilho(
      { ...data, campo: 'retorno', espera: { quantidade: 0, unidade: 'dias' } },
      { nomeDaEtapa: new Map(), nomeDoCampo: new Map([['retorno', 'Retorno']]) },
    ),
    'No dia de Retorno: enviar mensagem',
  );
});

test('impedimento passageiro: mostra a próxima tentativa e quando desistiu', () => {
  const nomes = { nomeDaEtapa: new Map(), nomeDoTemplate: new Map() };
  const detalhe = (estado, tentativas) =>
    textoDaExecucao(
      {
        acaoTipo: 'enviar_template',
        acao: {},
        etapa: 'proposta',
        estado,
        motivo: 'limite_diario',
        resultado: { tentativas },
      },
      nomes,
    ).detalhe;

  assert.match(detalhe('agendada', 1), /tentar de novo \(tentativa 2 de 3\)\.$/u);
  assert.match(detalhe('pulada', 3), /Desisti depois de 3 tentativas\.$/u);
});

test('a régua vira um cartão; o que foi mudado à parte fica avulso', () => {
  let n = 0;
  const novoId = () => `g${(n += 1)}`;
  const regua = reguaDePosVenda('p1', etapas, novoId);
  const lista = [gatilhoNovo('p1', 'novo', () => 'a'), ...regua];

  assert.deepEqual(idsDasReguas(lista), ['g1']);

  assert.deepEqual(cartoesDosGatilhos(lista, ['g1']), [
    { id: 'a', posicoes: [0] },
    { id: 'g1', posicoes: [1, 2, 3] },
  ]);

  assert.equal(resumoDaRegua(regua), '3 mensagens depois da venda: no dia, 3 dias e 7 dias depois');

  assert.deepEqual(idsDasReguas(regua.slice(0, 2)), []);
  assert.deepEqual(idsDasReguas([regua[0], { ...regua[1], ativo: true }, regua[2]]), []);

  assert.deepEqual(
    idsDasReguas([regua[0], { ...regua[1], acoes: [...regua[1].acoes, acaoNova('x')] }, regua[2]]),
    [],
  );
});

test('sem etapa de ganho, "Nova automação" não oferece nada de depois da venda', () => {
  assert.equal(opcoesDeNovaAutomacao(etapas).length, 6);

  assert.deepEqual(
    opcoesDeNovaAutomacao(etapas.slice(0, 2)).map((opcao) => opcao.valor),
    ['sem_resposta', 'entrou_na_etapa', 'data_do_campo', 'sem_interacao'],
  );
});

test('o limite diário vazio é erro: iria como zero e pararia os envios', () => {
  assert.deepEqual(validarLimite('2', 5), {});
  assert.deepEqual(validarLimite('0', 5), {});

  for (const limite of ['', '6', '1.5', '-1']) {
    assert.deepEqual(validarLimite(limite, 5), {
      'configuracao.mensagensPorPessoaPorDia': 'Use de 0 a 5 mensagens.',
    });
  }
});
