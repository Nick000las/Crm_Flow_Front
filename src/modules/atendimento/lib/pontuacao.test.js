/**
 * @file Testa as regras puras de "O que mais conta" (S2-E06): leitura de inteiros, validação de
 * pesos e faixas, corpo do PUT, ajuste das faixas, erros do back e a frase da prévia.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  chaveNovaDaFaixa,
  comFaixaNova,
  comPassoNovo,
  corpoDoFormulario,
  descreverPrevia,
  ehConflito,
  errosDoServidor,
  formularioDaRegra,
  lerInteiro,
  mesmoFormulario,
  pessoasEstao,
  semFaixa,
  semPasso,
  validarFormulario,
} from './pontuacao.js';

const INTENCOES = Object.fromEntries(
  [
    'compra',
    'orcamento',
    'agendamento',
    'duvida',
    'saudacao',
    'suporte',
    'reclamacao',
    'cancelamento',
    'falar_com_pessoa',
    'agradecimento',
    'outro',
  ].map((chave) => [chave, 5]),
);

const REGRA = Object.freeze({
  ativo: true,
  pesos: {
    base: 20,
    campos: 15,
    perguntouPreco: 10,
    pediuOrcamento: 25,
    pediuAgendamento: 25,
    respondeuRapido: 5,
    objecao: -10,
    origemAnuncio: 5,
    trocasPorMensagem: 2,
    trocasMaximo: 20,
    intencoes: INTENCOES,
    semResposta: [
      { aPartirDeDias: 0, pontos: 0 },
      { aPartirDeDias: 7, pontos: -10 },
    ],
  },
  faixas: [
    { chave: 'frio', rotulo: 'Frio', minimo: 0, cor: 'azul' },
    { chave: 'morno', rotulo: 'Morno', minimo: 40, cor: 'amarelo' },
    { chave: 'quente', rotulo: 'Quente', minimo: 70, cor: 'vermelho' },
  ],
});

const formulario = () => formularioDaRegra(REGRA);

describe('inteiros digitados', () => {
  const casos = [
    ['25', 25],
    ['-20', -20],
    ['−20', -20],
    ['+5', 5],
    [' 7 ', 7],
    ['', null],
    ['-', null],
    ['1,5', null],
    ['abc', null],
  ];

  for (const [texto, esperado] of casos) {
    it(`"${texto}" vira ${esperado}`, () => {
      assert.equal(lerInteiro(texto), esperado);
    });
  }
});

describe('validação do formulário', () => {
  it('a regra do back é válida e vira o mesmo corpo', () => {
    assert.deepEqual(validarFormulario(formulario()), { valido: true, erros: {} });
    assert.deepEqual(corpoDoFormulario(formulario()), REGRA);
  });

  const casos = [
    ['pontos acima de 50', (f) => (f.pesos.pediuOrcamento = '51'), 'pesos.pediuOrcamento'],
    ['pontos abaixo de −50', (f) => (f.pesos.objecao = '-51'), 'pesos.objecao'],
    ['pontos vazios', (f) => (f.pesos.base = ''), 'pesos.base'],
    ['intenção fora do limite', (f) => (f.pesos.intencoes.compra = '99'), 'pesos.intencoes.compra'],
    [
      'primeiro passo fora de 0',
      (f) => (f.pesos.semResposta[0].aPartirDeDias = '1'),
      'pesos.semResposta.0.aPartirDeDias',
    ],
    [
      'dias fora de ordem',
      (f) => (f.pesos.semResposta[1].aPartirDeDias = '0'),
      'pesos.semResposta.1.aPartirDeDias',
    ],
    ['faixa sem nome', (f) => (f.faixas[1].rotulo = '  '), 'faixas.1.rotulo'],
    ['nome com mais de 20 letras', (f) => (f.faixas[1].rotulo = 'x'.repeat(21)), 'faixas.1.rotulo'],
    ['primeira faixa fora de 0', (f) => (f.faixas[0].minimo = '5'), 'faixas.0.minimo'],
    ['faixas fora de ordem', (f) => (f.faixas[2].minimo = '30'), 'faixas.2.minimo'],
    ['mínimo acima de 100', (f) => (f.faixas[2].minimo = '101'), 'faixas.2.minimo'],
    ['só uma faixa', (f) => (f.faixas = f.faixas.slice(0, 1)), 'faixas'],
    ['seis faixas', (f) => (f.faixas = [...f.faixas, ...f.faixas]), 'faixas'],
  ];

  for (const [nome, mexer, caminho] of casos) {
    it(`recusa ${nome}`, () => {
      const form = formulario();

      mexer(form);

      const { valido, erros } = validarFormulario(form);

      assert.equal(valido, false);
      assert.ok(erros[caminho], `esperava erro em ${caminho}, veio ${JSON.stringify(erros)}`);
    });
  }

  it('aceita o limite exato (−50 e 50)', () => {
    const form = formulario();

    form.pesos.base = '50';
    form.pesos.objecao = '−50';

    assert.equal(validarFormulario(form).valido, true);
  });
});

describe('comparação e corpo', () => {
  it('"+5" e "5" são o mesmo valor; mudar um peso é mudar', () => {
    const outro = formulario();

    outro.pesos.respondeuRapido = '+5';

    assert.equal(mesmoFormulario(formulario(), outro), true);

    outro.pesos.respondeuRapido = '6';

    assert.equal(mesmoFormulario(formulario(), outro), false);
  });

  it('o corpo leva o nome da faixa sem espaços sobrando e números de verdade', () => {
    const form = formulario();

    form.faixas[0].rotulo = '  Gelado ';
    form.pesos.base = '−10';

    const corpo = corpoDoFormulario(form);

    assert.equal(corpo.faixas[0].rotulo, 'Gelado');
    assert.equal(corpo.pesos.base, -10);
  });
});

describe('ajuste das faixas e dos passos', () => {
  it('uma faixa nova entra acima da última, com chave única, até 5', () => {
    let faixas = formulario().faixas;

    faixas = comFaixaNova(faixas);

    assert.equal(faixas.length, 4);
    assert.equal(faixas[3].minimo, '85');
    assert.equal(new Set(faixas.map((f) => f.chave)).size, 4);
    assert.equal(comFaixaNova(comFaixaNova(faixas)).length, 5);
    assert.equal(comFaixaNova(comFaixaNova(comFaixaNova(faixas))).length, 5);
  });

  it('a chave nova não repete uma existente', () => {
    assert.equal(chaveNovaDaFaixa(['faixa_3']), 'faixa_2');
    assert.equal(chaveNovaDaFaixa(['faixa_2', 'faixa_3']), 'faixa_4');
  });

  it('não tira a primeira faixa nem passa de 2', () => {
    const faixas = formulario().faixas;

    assert.equal(semFaixa(faixas, 0).length, 3);
    assert.equal(semFaixa(faixas, 1).length, 2);
    assert.equal(semFaixa(semFaixa(faixas, 1), 1).length, 2);
  });

  it('passo novo de tempo vem 7 dias depois; o primeiro não sai', () => {
    const passos = formulario().pesos.semResposta;
    const novos = comPassoNovo(passos);

    assert.deepEqual(novos.at(-1), { aPartirDeDias: '14', pontos: '0' });
    assert.equal(semPasso(novos, 0).length, 3);
    assert.equal(semPasso(novos, 2).length, 2);
  });
});

describe('erros do back', () => {
  it('400 vira mensagem por campo, tirando o prefixo `valor.`', () => {
    const erro = {
      status: 400,
      message: 'Revise os dados enviados.',
      fields: { 'pesos.base': ['Use de −50 a 50.'], 'valor.faixas': ['Faixas sobrepostas.'] },
    };

    assert.deepEqual(errosDoServidor(erro), {
      porCampo: { 'pesos.base': 'Use de −50 a 50.', faixas: 'Faixas sobrepostas.' },
      geral: 'Revise os campos marcados antes de salvar.',
    });
  });

  it('400 sem campo mostra a mensagem do back; outro status não é erro de campo', () => {
    assert.deepEqual(errosDoServidor({ status: 400, message: 'Dados inválidos.' }), {
      porCampo: {},
      geral: 'Dados inválidos.',
    });

    assert.deepEqual(errosDoServidor({ status: 500 }), { porCampo: {}, geral: null });
    assert.deepEqual(errosDoServidor(null), { porCampo: {}, geral: null });
  });

  it('409 é conflito de versão', () => {
    assert.equal(ehConflito({ status: 409 }), true);
    assert.equal(ehConflito({ status: 400 }), false);
    assert.equal(ehConflito(null), false);
  });
});

describe('prévia', () => {
  const PREVIA = {
    total: 40,
    mudaram: 9,
    media: { atual: 52.4, previa: 58 },
    porFaixa: [
      { chave: 'frio', rotulo: 'Frio', cor: 'azul', atual: 10, previa: 5 },
      { chave: 'morno', rotulo: 'Morno', cor: 'amarelo', atual: 18, previa: 17 },
      { chave: 'quente', rotulo: 'Quente', cor: 'vermelho', atual: 12, previa: 18 },
    ],
  };

  it('a frase principal é a da faixa mais alta', () => {
    const descricao = descreverPrevia(PREVIA);

    assert.equal(descricao.vazia, false);
    assert.equal(descricao.frase, 'Hoje 12 pessoas estão em Quente; com esta mudança, 18.');
    assert.equal(descricao.linhas.length, 3);
    assert.equal(descricao.linhas[0].texto, 'Frio: 10 hoje, 5 com a mudança');
    assert.equal(descricao.resumo, '9 pessoas mudariam de nota.');
    assert.equal(descricao.media, 'Nota média: 52.4 hoje, 58 com a mudança.');
  });

  it('singular, zero e nota média ausente', () => {
    assert.equal(pessoasEstao(1), '1 pessoa está');
    assert.equal(pessoasEstao(0), 'nenhuma pessoa está');
    assert.equal(pessoasEstao(7), '7 pessoas estão');

    const descricao = descreverPrevia({
      ...PREVIA,
      mudaram: 1,
      media: { atual: null, previa: null },
      porFaixa: [{ chave: 'q', rotulo: 'Quente', cor: 'verde', atual: 1, previa: 0 }],
    });

    assert.equal(descricao.frase, 'Hoje 1 pessoa está em Quente; com esta mudança, 0.');
    assert.equal(descricao.resumo, '1 pessoa mudaria de nota.');
    assert.equal(descricao.media, 'Nota média: — hoje, — com a mudança.');

    assert.equal(
      descreverPrevia({ ...PREVIA, mudaram: 0 }).resumo,
      'Nenhuma pessoa mudaria de nota.',
    );
  });

  it('sem conversas pontuadas (total 0) ou sem resposta, a tela ensina', () => {
    assert.deepEqual(descreverPrevia({ ...PREVIA, total: 0 }), {
      vazia: true,
      frase: null,
      linhas: [],
      resumo: null,
      media: null,
    });

    assert.equal(descreverPrevia(undefined).vazia, true);
  });
});
