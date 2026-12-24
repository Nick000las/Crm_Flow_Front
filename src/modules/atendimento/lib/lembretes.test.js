/**
 * @file Testes das regras puras dos lembretes da agenda (S2-B06 e S2-B07): formulário ↔ corpo,
 * validação, ordem das variáveis e a leitura da situação de cada reserva.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  alternarAntecedencia,
  antecedenciaMarcada,
  aplicarMensagemAprovada,
  aplicarModeloSugerido,
  corpoDosLembretes,
  corpoSugeridoLegivel,
  emBlocos,
  escolherNaLacuna,
  linhasDosLembretes,
  mensagemEscolhida,
  moverVariavel,
  pedacosDaMensagem,
  servicosLivres,
  situacaoDaAnamnese,
  situacaoDaPresenca,
  situacaoDoEnvio,
  totalDeLacunas,
  validarLembretes,
  valoresDosLembretes,
  variaveisLivres,
  variaveisPorLacuna,
} from './lembretes.js';

const LIMITES = { horasDaAnamnese: { minimo: 1, maximo: 720 } };
const FORM = '11111111-1111-4111-8111-111111111111';
const SERVICO = '22222222-2222-4222-8222-222222222222';

const configuracao = (extra = {}) => ({
  lembrete: '24h',
  confirmacaoAtiva: true,
  templates: { confirmacao: null, lembrete: null, anamnese: null },
  anamnese: { padrao: null, servicos: [] },
  ...extra,
});

describe('valores e corpo', () => {
  it('sem nada configurado: tudo desligado, lembrete com botões por padrão ao ligar', () => {
    const valores = valoresDosLembretes(configuracao());

    assert.equal(valores.templates.lembrete.usar, false);
    assert.equal(valores.templates.lembrete.comBotoes, true);
    assert.equal(valores.templates.anamnese.comBotoes, false);
    assert.equal(valores.anamnesePadrao.ativo, false);

    assert.deepEqual(corpoDosLembretes(valores), {
      lembrete: '24h',
      confirmacaoAtiva: true,
      templates: { confirmacao: null, lembrete: null, anamnese: null },
      anamnese: { padrao: null, servicos: [] },
    });
  });

  it('ida e volta: o que veio da API volta igual no corpo', () => {
    const entrada = configuracao({
      lembrete: '2h',
      confirmacaoAtiva: false,
      templates: {
        confirmacao: null,
        lembrete: {
          nome: 'lembrete_de_agendamento',
          idioma: 'pt_BR',
          variaveis: ['nome', 'hora'],
          comBotoes: true,
        },
        anamnese: null,
      },
      anamnese: {
        padrao: { formularioId: FORM, antecedenciaHoras: 48 },
        servicos: [{ servicoId: SERVICO, formularioId: FORM, antecedenciaHoras: 24, ativo: false }],
      },
    });

    assert.deepEqual(corpoDosLembretes(valoresDosLembretes(entrada)), entrada);
  });

  it('o nome do template é aparado e horas viram número', () => {
    const valores = valoresDosLembretes(configuracao());

    valores.templates.lembrete = {
      usar: true,
      nome: '  lembrete  ',
      idioma: 'pt_BR',
      variaveis: [],
      comBotoes: false,
    };

    valores.anamnesePadrao = { ativo: true, formularioId: FORM, horas: '72' };

    const corpo = corpoDosLembretes(valores);

    assert.equal(corpo.templates.lembrete.nome, 'lembrete');
    assert.equal(corpo.anamnese.padrao.antecedenciaHoras, 72);
  });
});

describe('validarLembretes', () => {
  it('configuração vazia é válida', () => {
    assert.deepEqual(validarLembretes(valoresDosLembretes(configuracao()), LIMITES), {});
  });

  it('template ligado exige nome no formato da Meta e idioma', () => {
    const valores = valoresDosLembretes(configuracao());

    valores.templates.lembrete = { ...valores.templates.lembrete, usar: true, nome: '' };
    assert.ok(validarLembretes(valores, LIMITES)['template.lembrete.nome']);

    valores.templates.lembrete.nome = 'Lembrete Agendamento';
    assert.match(validarLembretes(valores, LIMITES)['template.lembrete.nome'], /minúsculas/u);

    valores.templates.lembrete.nome = 'lembrete_ok';
    valores.templates.lembrete.idioma = 'portugues';
    assert.ok(validarLembretes(valores, LIMITES)['template.lembrete.idioma']);

    valores.templates.lembrete.idioma = 'pt_BR';
    assert.deepEqual(validarLembretes(valores, LIMITES), {});
  });

  it('o template da anamnese precisa da variável do link', () => {
    const valores = valoresDosLembretes(configuracao());

    valores.templates.anamnese = {
      usar: true,
      nome: 'anamnese',
      idioma: 'pt_BR',
      variaveis: ['nome'],
      comBotoes: false,
    };

    assert.ok(validarLembretes(valores, LIMITES)['template.anamnese.variaveis']);

    valores.templates.anamnese.variaveis = ['nome', 'link'];
    assert.deepEqual(validarLembretes(valores, LIMITES), {});
  });

  it('anamnese: formulário e horas inteiras dentro dos limites, serviço uma vez só', () => {
    const valores = valoresDosLembretes(configuracao());

    valores.anamnesePadrao = { ativo: true, formularioId: '', horas: '0' };

    valores.servicos = [
      { servicoId: SERVICO, formularioId: FORM, horas: '24', ativo: true },
      { servicoId: SERVICO, formularioId: '', horas: '1.5', ativo: true },
    ];

    const erros = validarLembretes(valores, LIMITES);

    assert.ok(erros['anamnese.padrao.formulario']);
    assert.ok(erros['anamnese.padrao.horas']);
    assert.ok(erros['anamnese.servico.1.formulario']);
    assert.ok(erros['anamnese.servico.1.horas']);
    assert.ok(erros['anamnese.servicos']);
    assert.equal(erros['anamnese.servico.0.horas'], undefined);
  });

  it('horas acima de 720 e em branco são recusadas', () => {
    const valores = valoresDosLembretes(configuracao());

    valores.anamnesePadrao = { ativo: true, formularioId: FORM, horas: '721' };
    assert.ok(validarLembretes(valores, LIMITES)['anamnese.padrao.horas']);

    valores.anamnesePadrao.horas = '';
    assert.ok(validarLembretes(valores, LIMITES)['anamnese.padrao.horas']);
  });
});

describe('variáveis do template', () => {
  it('mover troca de lugar e não sai dos extremos', () => {
    assert.deepEqual(moverVariavel(['a', 'b', 'c'], 0, 1), ['b', 'a', 'c']);
    assert.deepEqual(moverVariavel(['a', 'b', 'c'], 0, -1), ['a', 'b', 'c']);
    assert.deepEqual(moverVariavel(['a', 'b', 'c'], 2, 1), ['a', 'b', 'c']);
  });

  it('só oferece as que ainda não foram usadas', () => {
    assert.deepEqual(variaveisLivres(['nome', 'data', 'hora'], ['data']), ['nome', 'hora']);
  });

  it('o modelo sugerido preenche e liga o template, e o texto mostra o que cada {{n}} é', () => {
    const sugerido = {
      nome: 'lembrete_de_agendamento',
      idioma: 'pt_BR',
      corpo: 'Olá, {{1}}! Às {{2}}.',
      variaveis: ['nome', 'hora'],
      botoes: ['Confirmo', 'Quero remarcar'],
    };
    const atual = valoresDosLembretes(configuracao()).templates.lembrete;
    const novo = aplicarModeloSugerido(atual, sugerido);

    assert.deepEqual(
      { usar: novo.usar, nome: novo.nome, variaveis: novo.variaveis, comBotoes: novo.comBotoes },
      {
        usar: true,
        nome: 'lembrete_de_agendamento',
        variaveis: ['nome', 'hora'],
        comBotoes: true,
      },
    );

    assert.equal(corpoSugeridoLegivel(sugerido), 'Olá, [Nome do cliente]! Às [Hora].');
  });
});

describe('lacunas da mensagem aprovada', () => {
  const ACEITAS = ['nome', 'data', 'hora', 'link'];
  const atual = { usar: true, nome: '', idioma: 'pt_BR', variaveis: ['data'], comBotoes: true };
  const mensagem = (extra = {}) => ({
    nome: 'aviso_da_loja',
    idioma: 'pt_BR',
    corpo: 'Oi {{1}}, dia {{2}}.',
    botoes: [],
    ...extra,
  });

  it('separa o texto das lacunas e marca a repetida', () => {
    assert.deepEqual(pedacosDaMensagem('{{1}}, às {{2}}. Até, {{1}}!'), [
      { lacuna: 1, repetida: false },
      { texto: ', às ' },
      { lacuna: 2, repetida: false },
      { texto: '. Até, ' },
      { lacuna: 1, repetida: true },
      { texto: '!' },
    ]);

    assert.deepEqual(pedacosDaMensagem('Sem lacuna'), [{ texto: 'Sem lacuna' }]);
  });

  it('conta as lacunas e dá um lugar a cada uma', () => {
    assert.equal(totalDeLacunas('{{1}} {{2}} {{1}}'), 2);
    assert.equal(totalDeLacunas('nada'), 0);
    assert.deepEqual(variaveisPorLacuna(['nome'], 2), ['nome', '']);
    assert.deepEqual(variaveisPorLacuna(['nome', 'data', 'hora'], 2), ['nome', 'data']);
  });

  it('escolher a que já está em outra lacuna troca as duas', () => {
    assert.deepEqual(escolherNaLacuna(['nome', 'data'], 0, 'data'), ['data', 'nome']);
    assert.deepEqual(escolherNaLacuna(['nome', ''], 1, 'hora'), ['nome', 'hora']);
    assert.deepEqual(escolherNaLacuna(['', ''], 0, ''), ['', '']);
  });

  it('a mensagem sugerida já vem com as variáveis', () => {
    const sugerido = {
      nome: 'aviso_da_loja',
      idioma: 'pt_BR',
      variaveis: ['nome', 'data'],
      botoes: ['Confirmo'],
    };
    const opcoes = { sugerido, aceitas: ACEITAS };

    assert.deepEqual(aplicarMensagemAprovada(atual, mensagem(), opcoes).variaveis, [
      'nome',
      'data',
    ]);

    // Mesmo nome, outro texto: a sugestão não vale.
    assert.deepEqual(
      aplicarMensagemAprovada(atual, mensagem({ corpo: 'Oi {{1}}' }), opcoes).variaveis,
      [''],
    );
  });

  it('nas demais, aproveita o campo de mesmo nome e deixa o resto a escolher', () => {
    const novo = aplicarMensagemAprovada(
      atual,
      mensagem({
        variaveis: [
          { posicao: 1, campo: 'nome' },
          { posicao: 2, campo: 'empresa' },
        ],
      }),
      { aceitas: ACEITAS },
    );

    assert.deepEqual(novo.variaveis, ['nome', '']);
    assert.equal(novo.comBotoes, false);
  });

  it('sem o texto na lista, só troca o nome e o idioma', () => {
    const novo = aplicarMensagemAprovada(atual, mensagem({ corpo: undefined }), {
      aceitas: ACEITAS,
    });

    assert.deepEqual(novo, { ...atual, nome: 'aviso_da_loja' });
  });

  it('não deixa salvar com lacuna sem escolha', () => {
    const valores = valoresDosLembretes(configuracao());
    const aprovados = [mensagem()];

    valores.templates.lembrete = { ...atual, nome: 'aviso_da_loja', variaveis: ['nome'] };

    assert.equal(mensagemEscolhida(valores.templates.lembrete, aprovados), aprovados[0]);

    assert.match(
      validarLembretes(valores, LIMITES, aprovados)['template.lembrete.variaveis'],
      /cada lacuna/u,
    );

    valores.templates.lembrete.variaveis = ['nome', 'data'];
    assert.deepEqual(validarLembretes(valores, LIMITES, aprovados), {});
  });
});

describe('serviços da anamnese', () => {
  const servicos = [
    { id: 'a', nome: 'Consulta' },
    { id: 'b', nome: 'Retorno' },
  ];

  it('quem já tem regra some das outras linhas, mas fica na própria', () => {
    assert.deepEqual(
      servicosLivres(servicos, [{ servicoId: 'a' }], '').map((s) => s.id),
      ['b'],
    );

    assert.deepEqual(
      servicosLivres(servicos, [{ servicoId: 'a' }], 'a').map((s) => s.id),
      ['a', 'b'],
    );
  });
});

describe('situação na reserva', () => {
  it('envio: enviado é sucesso, falhou é erro, motivo aparece', () => {
    assert.deepEqual(situacaoDoEnvio({ estado: 'enviado', motivo: null }), {
      texto: 'enviado',
      tom: 'sucesso',
    });

    assert.equal(situacaoDoEnvio({ estado: 'falhou', motivo: 'envio_falhou' }).tom, 'erro');

    assert.match(
      situacaoDoEnvio({ estado: 'nao_enviado', motivo: 'janela_fechada' }).texto,
      /mais de 24 horas sem escrever/u,
    );

    assert.equal(situacaoDoEnvio(null), null);
  });

  it('presença: confirmou, pediu para remarcar, sem resposta ou nada', () => {
    assert.equal(
      situacaoDaPresenca({ confirmadaPeloClienteEm: '2026-12-01T10:00:00Z', lembrete: null }).tom,
      'sucesso',
    );

    assert.equal(
      situacaoDaPresenca({
        confirmadaPeloClienteEm: null,
        lembrete: { estado: 'enviado', resposta: 'quer_remarcar' },
      }).tom,
      'aviso',
    );

    assert.equal(
      situacaoDaPresenca({ confirmadaPeloClienteEm: null, lembrete: { estado: 'enviado' } }).texto,
      'sem resposta',
    );

    assert.equal(situacaoDaPresenca({ confirmadaPeloClienteEm: null, lembrete: null }), null);
  });

  it('anamnese: pendente, enviada, preenchida, ou nada se não há anamnese', () => {
    assert.equal(situacaoDaAnamnese({ situacao: 'preenchida' }).tom, 'sucesso');
    assert.equal(situacaoDaAnamnese({ situacao: 'enviada' }).texto, 'enviada');
    assert.equal(situacaoDaAnamnese({ situacao: 'pendente' }).tom, 'aviso');
    assert.equal(situacaoDaAnamnese({ situacao: null }), null);
  });

  it('ids em blocos de 50', () => {
    const ids = Array.from({ length: 120 }, (_, i) => String(i));

    assert.deepEqual(
      emBlocos(ids).map((bloco) => bloco.length),
      [50, 50, 20],
    );

    assert.deepEqual(emBlocos([]), []);
  });
});

describe('duas antecedências (S3-A04)', () => {
  it('marcar e desmarcar monta o valor do back', () => {
    assert.equal(alternarAntecedencia('24h', '2h', true), '24h_2h');
    assert.equal(alternarAntecedencia('24h_2h', '24h', false), '2h');
    assert.equal(alternarAntecedencia('2h', '2h', false), 'desligado');
    assert.equal(alternarAntecedencia('desligado', '24h', true), '24h');
    assert.equal(antecedenciaMarcada('24h_2h', '2h'), true);
    assert.equal(antecedenciaMarcada('24h', '2h'), false);
  });

  it('a presença considera a resposta ao lembrete de 2 h', () => {
    const presenca = situacaoDaPresenca({
      confirmadaPeloClienteEm: null,
      lembrete: null,
      lembreteDuasHoras: { estado: 'enviado', resposta: 'quer_remarcar' },
    });

    assert.equal(presenca.tom, 'aviso');
  });
});

it('linhasDosLembretes: estado sem envio nem anamnese não tem linha a mostrar', () => {
  assert.deepEqual(linhasDosLembretes(undefined), []);

  assert.deepEqual(
    linhasDosLembretes({
      confirmadaPeloClienteEm: null,
      confirmacao: null,
      lembrete: null,
      lembreteDuasHoras: null,
      anamnese: { situacao: null },
    }),
    [],
  );
});
