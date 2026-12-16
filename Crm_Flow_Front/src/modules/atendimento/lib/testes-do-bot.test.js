/**
 * @file Testa as regras puras dos testes do bot: rascunho, validação, corpo da API, resumo, custo,
 * decisão de publicar e mensagens de erro.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ApiError } from '../../../services/api-error.js';
import {
  avisoDeCusto,
  casosQueBloqueiam,
  casosQueBloqueiamDoErro,
  CODIGOS,
  corpoDaAvaliacao,
  corpoDoCaso,
  decisaoDePublicar,
  DIRECOES,
  erroDoCasoDoServidor,
  errosDoCaso,
  estadoDaExecucao,
  execucaoValida,
  formatarCentavos,
  formatarNumeroDeTeste,
  frasesDoTexto,
  historicoDaConversa,
  LIMITES_DOS_TESTES,
  mensagemDoErroDosTestes,
  normalizarNumeroDeTeste,
  ordenarResultados,
  perguntaDoCaso,
  podeAdicionarMensagem,
  rascunhoDaRespostaRuim,
  rascunhoDoCaso,
  rascunhoDoCasoComRespostaRuim,
  rascunhoDoTurnoSimulado,
  rascunhoVazio,
  resumoDoEsperado,
  sanearComentarioDaAvaliacao,
  temErros,
  textoDoResumoDeAvaliacoes,
  TRANSBORDO,
} from './testes-do-bot.js';

const validoComTexto = (extra = {}) => ({
  ...rascunhoVazio(),
  titulo: 'Preço do corte',
  mensagens: [{ direcao: DIRECOES.ENTRADA, texto: 'Quanto custa o corte?' }],
  contem: 'R$ 50',
  ...extra,
});

describe('rascunho e corpo', () => {
  it('o rascunho novo tem uma mensagem do cliente e nenhum critério', () => {
    const rascunho = rascunhoVazio();

    assert.equal(rascunho.mensagens.length, 1);
    assert.equal(rascunho.mensagens[0].direcao, DIRECOES.ENTRADA);
    assert.equal(rascunho.transbordar, TRANSBORDO.INDIFERENTE);
    assert.equal(rascunho.ativo, true);
  });

  it('frases: uma por linha, sem linhas vazias nem espaços', () => {
    assert.deepEqual(frasesDoTexto('  R$ 50 \n\n  agendar\n'), ['R$ 50', 'agendar']);
    assert.deepEqual(frasesDoTexto(undefined), []);
  });

  it('monta o corpo da API e converte o transbordo', () => {
    const corpo = corpoDoCaso(
      validoComTexto({ titulo: '  Preço  ', naoContem: 'desconto', transbordar: TRANSBORDO.NAO }),
    );

    assert.deepEqual(corpo, {
      titulo: 'Preço',
      mensagens: [{ direcao: 'entrada', texto: 'Quanto custa o corte?' }],
      esperado: {
        contem: ['R$ 50'],
        naoContem: ['desconto'],
        ferramentasDeve: [],
        ferramentasNaoDeve: [],
        transbordar: false,
      },
      ativo: true,
    });

    assert.equal(
      corpoDoCaso(validoComTexto({ transbordar: TRANSBORDO.SIM })).esperado.transbordar,
      true,
    );

    assert.equal(corpoDoCaso(validoComTexto()).esperado.transbordar, null);
  });

  it('o caso da API vira rascunho e volta ao mesmo corpo', () => {
    const caso = {
      titulo: 'Passa para a equipe',
      mensagens: [{ direcao: 'entrada', texto: 'Quero falar com alguém' }],
      esperado: {
        contem: ['equipe', 'humano'],
        naoContem: [],
        ferramentasDeve: ['transferir_para_equipe'],
        ferramentasNaoDeve: [],
        transbordar: true,
      },
      ativo: false,
    };
    const rascunho = rascunhoDoCaso(caso);

    assert.equal(rascunho.contem, 'equipe\nhumano');
    assert.equal(rascunho.transbordar, TRANSBORDO.SIM);

    assert.deepEqual(corpoDoCaso(rascunho), {
      titulo: caso.titulo,
      mensagens: caso.mensagens,
      esperado: caso.esperado,
      ativo: false,
    });
  });
});

describe('errosDoCaso', () => {
  it('caso completo não tem erro', () => {
    assert.equal(temErros(errosDoCaso(validoComTexto())), false);
  });

  it('pede título, mensagem e um critério, com texto que ensina', () => {
    const erros = errosDoCaso(rascunhoVazio());

    assert.match(erros.titulo, /pelo menos 3 letras/);
    assert.match(erros.mensagens[0], /Escreva a mensagem/);
    assert.match(erros.esperado, /deve ou não conter/);
  });

  it('só transbordar já é um critério', () => {
    const erros = errosDoCaso(validoComTexto({ contem: '', transbordar: TRANSBORDO.SIM }));

    assert.equal(erros.esperado, undefined);
  });

  it('a última mensagem precisa ser do cliente', () => {
    const erros = errosDoCaso(
      validoComTexto({
        mensagens: [
          { direcao: 'entrada', texto: 'Oi' },
          { direcao: 'saida', texto: 'Olá!' },
        ],
      }),
    );

    assert.match(erros.conversa, /última mensagem/);
  });

  it('limita tamanho da mensagem e das frases e quantidade de frases', () => {
    const longa = 'x'.repeat(LIMITES_DOS_TESTES.textoDoCliente + 1);
    const frases = Array.from({ length: LIMITES_DOS_TESTES.frases + 1 }, (_, i) => `f${i}`).join(
      '\n',
    );
    const erros = errosDoCaso(
      validoComTexto({
        mensagens: [{ direcao: 'entrada', texto: longa }],
        contem: frases,
        naoContem: 'y'.repeat(LIMITES_DOS_TESTES.tamanhoDaFrase + 1),
      }),
    );

    assert.match(erros.mensagens[0], /até 2000/);
    assert.match(erros.contem, /no máximo 10/);
    assert.match(erros.naoContem, /até 200/);
  });

  it('respeita o limite de turnos', () => {
    const cheio = Array.from({ length: LIMITES_DOS_TESTES.turnos }, () => ({
      direcao: 'entrada',
      texto: 'x',
    }));

    assert.equal(podeAdicionarMensagem(cheio), false);
    assert.equal(podeAdicionarMensagem(cheio.slice(1)), true);
  });
});

describe('resumo do caso', () => {
  it('lista só o que o caso espera', () => {
    assert.deepEqual(
      resumoDoEsperado({
        contem: ['R$ 50'],
        naoContem: [],
        ferramentasDeve: ['etiquetar'],
        ferramentasNaoDeve: ['mover_etapa'],
        transbordar: false,
      }),
      [
        'Deve conter: “R$ 50”',
        'Deve sugerir: etiquetar',
        'Não pode sugerir: mover_etapa',
        'Não deve passar para a equipe',
      ],
    );

    assert.deepEqual(resumoDoEsperado({ transbordar: true }), ['Deve passar para a equipe']);
  });

  it('a pergunta é a última fala do cliente', () => {
    assert.equal(
      perguntaDoCaso([
        { direcao: 'entrada', texto: 'Oi' },
        { direcao: 'saida', texto: 'Olá' },
        { direcao: 'entrada', texto: 'Preço?' },
      ]),
      'Preço?',
    );
  });
});

describe('custo', () => {
  it('formata centavos', () => {
    assert.equal(formatarCentavos(250), 'R$ 2,50');
    assert.equal(formatarCentavos(4), 'R$ 0,04');
    assert.equal(formatarCentavos(0.4), 'R$ 0,0040');
  });

  it('avisa casos, chamadas e faixa de custo; sem histórico, diz que não dá para estimar', () => {
    const aviso = avisoDeCusto({
      casosAtivos: 3,
      chamadasMinimas: 3,
      chamadasMaximas: 6,
      custoMedioPorChamadaCentavos: 2,
      custoEstimadoCentavos: { minimo: 6, maximo: 12 },
      execucoesPorDia: 10,
    });

    assert.match(aviso.casos, /3 casos, de 3 a 6 chamadas/);
    assert.match(aviso.custo, /de R\$ 0,06 a R\$ 0,12/);
    assert.match(aviso.limite, /10 vezes por dia/);

    assert.match(
      avisoDeCusto({
        casosAtivos: 1,
        chamadasMinimas: 1,
        chamadasMaximas: 1,
        custoEstimadoCentavos: null,
        execucoesPorDia: 10,
      }).custo,
      /Ainda não há uso/,
    );

    assert.equal(avisoDeCusto({ casosAtivos: 0 }), null);
    assert.equal(avisoDeCusto(undefined), null);
  });
});

describe('execução e publicação', () => {
  const execucao = (extra = {}) => ({
    id: 'e1',
    situacao: 'concluida',
    total: 3,
    aprovados: 3,
    reprovados: 0,
    iniciadaEm: '2026-12-12T10:00:00.000Z',
    concluidaEm: '2026-12-12T10:01:00.000Z',
    ...extra,
  });

  it('estado da execução', () => {
    assert.equal(estadoDaExecucao(null), 'nenhuma');
    assert.equal(estadoDaExecucao(execucao({ situacao: 'executando' })), 'rodando');
    assert.equal(estadoDaExecucao(execucao({ situacao: 'interrompida' })), 'interrompida');
    assert.equal(estadoDaExecucao(execucao()), 'concluida');
  });

  it('tudo aprovado publica', () => {
    assert.deepEqual(decisaoDePublicar(execucao()), { podePublicar: true, motivo: null });
  });

  it('com reprovado não publica de vez (S2-AJ11): não há confirmação que libere', () => {
    const reprovada = execucao({ aprovados: 2, reprovados: 1 });

    assert.deepEqual(decisaoDePublicar(reprovada), { podePublicar: false, motivo: 'reprovados' });
    assert.equal(decisaoDePublicar(reprovada, true).podePublicar, false);
  });

  it('execução parada ou ainda rodando não publica', () => {
    assert.deepEqual(decisaoDePublicar(execucao({ situacao: 'interrompida' })), {
      podePublicar: false,
      motivo: 'interrompida',
    });

    assert.equal(decisaoDePublicar(execucao({ situacao: 'executando' })).podePublicar, false);
    assert.equal(decisaoDePublicar(null).podePublicar, false);
  });

  it('casos que bloqueiam: só os reprovados, de ouro primeiro, com os motivos', () => {
    const resultados = [
      { casoId: 'c1', titulo: 'Do dono', aprovado: false, falhas: [{ motivo: 'A' }] },
      { casoId: 'ouro-1', titulo: 'Nome', ouro: true, aprovado: true, falhas: [] },
      { casoId: 'ouro-2', titulo: 'Opcional', ouro: true, aprovado: false, falhas: [] },
    ];

    assert.deepEqual(casosQueBloqueiam(resultados), [
      { casoId: 'ouro-2', titulo: 'Opcional', ouro: true, motivos: [] },
      { casoId: 'c1', titulo: 'Do dono', ouro: false, motivos: ['A'] },
    ]);

    assert.equal(casosQueBloqueiam(resultados, { apenasOuro: true }).length, 1);
    assert.deepEqual(casosQueBloqueiam(undefined), []);
  });

  it('casos que bloqueiam lidos do 409 do back (publicar e ligar)', () => {
    const casos = [{ casoId: 'ouro-1', titulo: 'Nome', ouro: true, motivos: ['Esqueceu'] }];

    assert.deepEqual(
      casosQueBloqueiamDoErro({ details: { codigo: 'CASOS_REPROVADOS', casosReprovados: casos } }),
      casos,
    );

    assert.deepEqual(
      casosQueBloqueiamDoErro({
        details: { codigo: 'BOT_NAO_PODE_LIGAR', casosDeOuroReprovados: casos },
      }),
      casos,
    );

    assert.deepEqual(casosQueBloqueiamDoErro(new Error('x')), []);
    assert.deepEqual(casosQueBloqueiamDoErro(null), []);
  });

  it('a execução vale por 30 minutos', () => {
    const fim = Date.parse('2026-12-12T10:01:00.000Z');

    assert.equal(execucaoValida(execucao(), fim + 29 * 60_000), true);
    assert.equal(execucaoValida(execucao(), fim + 31 * 60_000), false);
    assert.equal(execucaoValida(null), false);
  });

  it('reprovados vêm primeiro', () => {
    const ordem = ordenarResultados([
      { casoId: 'a', aprovado: true },
      { casoId: 'b', aprovado: false },
      { casoId: 'c', aprovado: true },
    ]).map((item) => item.casoId);

    assert.deepEqual(ordem, ['b', 'a', 'c']);
    assert.deepEqual(ordenarResultados(undefined), []);
  });
});

describe('erros da API', () => {
  const erro = (status, extra = {}) =>
    new ApiError('Mensagem do back', { status, code: 'X', ...extra });

  it('traduz os códigos dos 409 e o 429', () => {
    assert.match(
      mensagemDoErroDosTestes(erro(409, { details: { codigo: CODIGOS.LIMITE_DE_CASOS } })),
      /limite de 100 casos/,
    );

    assert.match(
      mensagemDoErroDosTestes(erro(409, { details: { codigo: CODIGOS.EXECUCAO_EM_ANDAMENTO } })),
      /em andamento/,
    );

    assert.match(
      mensagemDoErroDosTestes(erro(409, { details: { codigo: CODIGOS.EXECUCAO_DESATUALIZADA } })),
      /mudaram/,
    );

    assert.match(
      mensagemDoErroDosTestes(erro(409, { details: { codigo: CODIGOS.EXECUCAO_INCOMPLETA } })),
      /não terminou/,
    );

    assert.match(
      mensagemDoErroDosTestes(erro(409, { details: { codigo: CODIGOS.CASOS_REPROVADOS } })),
      /bloqueia a publicação/,
    );

    assert.match(
      mensagemDoErroDosTestes(erro(409, { details: { codigo: CODIGOS.CONFERENCIA_BLOQUEIA } })),
      /impede de publicar/,
    );

    assert.match(
      mensagemDoErroDosTestes(erro(409, { details: { codigo: CODIGOS.AVISOS_NAO_CONFIRMADOS } })),
      /confirme que leu/,
    );

    assert.match(mensagemDoErroDosTestes(erro(429)), /limite de execuções/);
    assert.equal(mensagemDoErroDosTestes(erro(500)), null);
    assert.equal(mensagemDoErroDosTestes(null), null);
  });

  it('erro de campo do caso: título repetido e versão velha', () => {
    assert.deepEqual(erroDoCasoDoServidor(erro(409, { fields: { titulo: ['x'] } })), {
      titulo: 'Já existe um caso com este título. Use outro título.',
    });

    assert.match(
      erroDoCasoDoServidor(erro(409, { fields: { versao: ['x'] } })).geral,
      /alterado por outra pessoa/,
    );

    assert.deepEqual(erroDoCasoDoServidor(erro(500)), {});
  });
});

describe('sanearComentarioDaAvaliacao (S2-A17)', () => {
  it('tira controle, troca quebra por espaço e junta espaços', () => {
    assert.equal(
      sanearComentarioDaAvaliacao('  Resposta\nfria\t\u0007  demais '),
      'Resposta fria demais',
    );
  });

  it('devolve null quando não sobra nada e corta em 200 sem partir emoji', () => {
    assert.equal(sanearComentarioDaAvaliacao(' \n '), null);
    assert.equal(sanearComentarioDaAvaliacao(null), null);

    const cortado = sanearComentarioDaAvaliacao(
      '😀'.repeat(LIMITES_DOS_TESTES.comentarioDaAvaliacao + 50),
    );

    assert.equal([...cortado].length, LIMITES_DOS_TESTES.comentarioDaAvaliacao);
  });
});

describe('corpoDaAvaliacao (S2-A17)', () => {
  it('a origem do simulador não leva caso nem execução, mesmo se vierem', () => {
    assert.deepEqual(
      corpoDaAvaliacao({
        origem: 'simulador',
        avaliacao: 'ruim',
        comentario: 'Pediu o nome',
        trechoDaResposta: '  Qual é o seu nome?  ',
        casoReferencia: 'ouro-1',
        execucaoId: 'e1',
      }),
      {
        origem: 'simulador',
        avaliacao: 'ruim',
        comentario: 'Pediu o nome',
        trechoDaResposta: 'Qual é o seu nome?',
        casoReferencia: null,
        execucaoId: null,
      },
    );
  });

  it('a origem do caso leva a execução e a referência, e corta o trecho em 500', () => {
    const corpo = corpoDaAvaliacao({
      origem: 'caso',
      avaliacao: 'boa',
      trechoDaResposta: 'x'.repeat(LIMITES_DOS_TESTES.trechoDaResposta + 10),
      casoReferencia: 'ouro-4',
      execucaoId: 'e9',
    });

    assert.equal(corpo.casoReferencia, 'ouro-4');
    assert.equal(corpo.execucaoId, 'e9');
    assert.equal(corpo.trechoDaResposta.length, LIMITES_DOS_TESTES.trechoDaResposta);
    assert.equal(corpo.comentario, null);
  });
});

describe('historicoDaConversa e rascunhoDaRespostaRuim (S2-A17)', () => {
  const turnos = [
    { texto: 'Oi', rodada: { textoDoBot: 'Olá! Qual é o seu nome?' } },
    { texto: 'Carla', rodada: { textoDoBot: 'Oi, Carla!' } },
    { texto: 'Quanto custa?', rodada: { textoDoBot: 'Qual é o seu nome?' } },
  ];

  it('termina sempre com a fala do cliente que gerou a resposta avaliada', () => {
    assert.deepEqual(historicoDaConversa(turnos, 2), [
      { direcao: DIRECOES.ENTRADA, texto: 'Oi' },
      { direcao: DIRECOES.SAIDA, texto: 'Olá! Qual é o seu nome?' },
      { direcao: DIRECOES.ENTRADA, texto: 'Carla' },
      { direcao: DIRECOES.SAIDA, texto: 'Oi, Carla!' },
      { direcao: DIRECOES.ENTRADA, texto: 'Quanto custa?' },
    ]);
  });

  it('o rascunho preenche a conversa e põe o trecho ruim em "não pode conter" (não salva nada)', () => {
    const historico = historicoDaConversa(turnos, 2).slice(0, -1);
    const rascunho = rascunhoDaRespostaRuim({
      historico: [...historico, { direcao: DIRECOES.ENTRADA, texto: 'Quanto custa?' }],
      respostaRuim: 'Qual é o seu nome?',
    });

    assert.equal(rascunho.naoContem, 'Qual é o seu nome?');
    assert.equal(rascunho.mensagens.at(-1).direcao, DIRECOES.ENTRADA);
    assert.equal(rascunho.titulo, '');
    assert.equal(rascunho.contem, '');
  });

  it('sem histórico, mantém a mensagem vazia do formulário', () => {
    assert.equal(rascunhoDaRespostaRuim({ historico: [], respostaRuim: '' }).mensagens.length, 1);
  });
});

describe('textoDoResumoDeAvaliacoes (S2-A17)', () => {
  it('mostra a taxa quando há respostas e some com ela quando não há', () => {
    assert.equal(
      textoDoResumoDeAvaliacoes({ total: 4, boas: 3, taxaDeAprovacao: 75 }),
      '3 de 4 respostas boas (75%)',
    );

    assert.equal(
      textoDoResumoDeAvaliacoes({ total: 0, boas: 0, taxaDeAprovacao: null }),
      '0 de 0 respostas boas',
    );
  });
});

describe('rascunhoDoCasoComRespostaRuim (S2-A17)', () => {
  it('copia a conversa do caso, põe o trecho ruim em "não pode conter" e marca o título', () => {
    const caso = {
      id: 'c1',
      titulo: 'Preço do corte',
      mensagens: [{ direcao: DIRECOES.ENTRADA, texto: 'Quanto custa?' }],
      esperado: {
        contem: ['R$ 50'],
        naoContem: ['desconto'],
        ferramentasDeve: [],
        ferramentasNaoDeve: [],
        transbordar: null,
      },
      ativo: true,
    };
    const rascunho = rascunhoDoCasoComRespostaRuim(caso, 'Posso fazer um desconto.');

    assert.equal(rascunho.titulo, 'Preço do corte (variação)');
    assert.equal(rascunho.contem, 'R$ 50');
    assert.equal(rascunho.naoContem, 'desconto\nPosso fazer um desconto.');
    assert.deepEqual(rascunho.mensagens, [{ direcao: DIRECOES.ENTRADA, texto: 'Quanto custa?' }]);
  });

  it('o título com 80 caracteres cabe no limite com o sufixo', () => {
    const caso = {
      titulo: 'x'.repeat(LIMITES_DOS_TESTES.titulo),
      mensagens: [{ direcao: DIRECOES.ENTRADA, texto: 'Oi' }],
      esperado: {
        contem: ['oi'],
        naoContem: [],
        ferramentasDeve: [],
        ferramentasNaoDeve: [],
        transbordar: null,
      },
      ativo: true,
    };

    assert.ok(
      rascunhoDoCasoComRespostaRuim(caso, 'ruim').titulo.length <= LIMITES_DOS_TESTES.titulo,
    );
  });
});

describe('rascunhoDoTurnoSimulado (S2-AJ06)', () => {
  const historico = [
    { direcao: DIRECOES.ENTRADA, texto: 'Oi' },
    { direcao: DIRECOES.SAIDA, texto: 'Olá!' },
    { direcao: DIRECOES.ENTRADA, texto: 'Quanto   custa o corte?' },
  ];

  it('preenche conversa, título e o critério sugerido sem salvar nada', () => {
    const resposta = rascunhoDoTurnoSimulado({ historico, transbordou: false });

    assert.deepEqual(resposta.mensagens, historico);
    assert.equal(resposta.titulo, 'Quanto custa o corte?');
    assert.equal(resposta.transbordar, TRANSBORDO.NAO);
    assert.equal(resposta.contem, '');
  });

  it('transbordo espera transbordo; fala curta demais deixa o título vazio', () => {
    const resposta = rascunhoDoTurnoSimulado({
      historico: [{ direcao: DIRECOES.ENTRADA, texto: 'Oi' }],
      transbordou: true,
    });

    assert.equal(resposta.transbordar, TRANSBORDO.SIM);
    assert.equal(resposta.titulo, '');
  });

  it('título limitado a 80 caracteres', () => {
    const longa = 'a'.repeat(LIMITES_DOS_TESTES.titulo + 20);
    const resposta = rascunhoDoTurnoSimulado({
      historico: [{ direcao: DIRECOES.ENTRADA, texto: longa }],
      transbordou: false,
    });

    assert.equal(resposta.titulo.length, LIMITES_DOS_TESTES.titulo);
  });
});

describe('número de teste do WhatsApp (S2-A17)', () => {
  it('aceita DDD com ou sem DDI e devolve só dígitos com 55', () => {
    assert.deepEqual(normalizarNumeroDeTeste('(11) 91234-5678'), {
      valido: true,
      numero: '5511912345678',
    });

    assert.deepEqual(normalizarNumeroDeTeste('+55 11 3456-7890'), {
      valido: true,
      numero: '551134567890',
    });
  });

  it('recusa vazio, número curto e número longo demais', () => {
    assert.deepEqual(normalizarNumeroDeTeste(''), { valido: false, numero: null });
    assert.deepEqual(normalizarNumeroDeTeste('1234-5678'), { valido: false, numero: null });
    assert.deepEqual(normalizarNumeroDeTeste('55 11 91234-56789'), { valido: false, numero: null });
    assert.equal(normalizarNumeroDeTeste(undefined).valido, false);
  });

  it('formata para leitura, com celular de 9 dígitos e fixo de 8', () => {
    assert.equal(formatarNumeroDeTeste('5511912345678'), '+55 (11) 91234-5678');
    assert.equal(formatarNumeroDeTeste('551134567890'), '+55 (11) 3456-7890');
    assert.equal(formatarNumeroDeTeste('12'), null);
  });

  it('a avaliação de número de teste não leva execução nem caso', () => {
    const corpo = corpoDaAvaliacao({
      origem: 'whatsapp',
      avaliacao: 'ruim',
      comentario: '  ',
      trechoDaResposta: 'Temos o corte por R$ 40.',
      casoReferencia: 'caso-1',
      execucaoId: 'exec-1',
    });

    assert.deepEqual(corpo, {
      origem: 'whatsapp',
      avaliacao: 'ruim',
      comentario: null,
      trechoDaResposta: 'Temos o corte por R$ 40.',
      casoReferencia: null,
      execucaoId: null,
    });
  });
});
