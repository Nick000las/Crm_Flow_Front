import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  agruparRegrasPorTipo,
  avisoSemEmailResposta,
  emailRespostaParaEnvio,
  emailValido,
  inserirVariavel,
  payloadDaRegra,
  podeCriarNoTipo,
  rotuloDaAntecedencia,
  semQuebraDeLinha,
  textoDoEnvio,
  validarRegra,
  valoresDaRegra,
} from './lembretes.js';

const regra = (id, tipoAtividade, antecedenciaMinutos, extra = {}) => ({
  id,
  tipoAtividade,
  canal: 'email',
  antecedenciaMinutos,
  assunto: 'Lembrete',
  texto: 'Oi {nome}',
  ativo: true,
  criadoEm: '2026-12-19T10:00:00.000Z',
  atualizadoEm: '2026-12-19T10:00:00.000Z',
  ...extra,
});

test('agrupa na ordem dos tipos, com o tipo desconhecido no fim e a maior antecedência primeiro', () => {
  const grupos = agruparRegrasPorTipo(
    [
      regra('1', 'reuniao', 15),
      regra('2', 'sumiu', 60),
      regra('3', 'ligacao', 60),
      regra('4', 'reuniao', 1440),
    ],
    [{ key: 'ligacao' }, { key: 'reuniao' }],
  );

  assert.deepEqual(
    grupos.map((grupo) => [grupo.tipo, grupo.regras.map((item) => item.id)]),
    [
      ['ligacao', ['3']],
      ['reuniao', ['4', '1']],
      ['sumiu', ['2']],
    ],
  );
});

test('limite de 3 regras por tipo; a regra em edição não conta contra o próprio tipo', () => {
  const regras = [
    regra('1', 'a', 15),
    regra('2', 'a', 60),
    regra('3', 'a', 120),
    regra('4', 'b', 15),
  ];

  assert.equal(podeCriarNoTipo(regras, 'a'), false);
  assert.equal(podeCriarNoTipo(regras, 'b'), true);
  assert.equal(podeCriarNoTipo(regras, 'a', '2'), true);
  assert.equal(podeCriarNoTipo(regras, 'a', '4'), false);
});

test('rótulo da antecedência vem das opções do back', () => {
  const opcoes = [{ minutos: 60, label: '1 hora' }];

  assert.equal(rotuloDaAntecedencia(opcoes, 60), '1 hora');
  assert.equal(rotuloDaAntecedencia(opcoes, 15), '15 minutos');
});

test('inserir variável troca a seleção e põe o cursor depois dela', () => {
  assert.deepEqual(inserirVariavel('Olá !', 4, 4, '{nome}'), { texto: 'Olá {nome}!', cursor: 10 });

  assert.deepEqual(inserirVariavel('Olá XX!', 4, 6, '{nome}'), {
    texto: 'Olá {nome}!',
    cursor: 10,
  });

  assert.deepEqual(inserirVariavel('Oi', null, null, '{data}'), { texto: 'Oi{data}', cursor: 8 });
  assert.deepEqual(inserirVariavel('', 9, 9, '{hora}'), { texto: '{hora}', cursor: 6 });
});

test('o assunto não guarda quebra de linha', () => {
  assert.equal(semQuebraDeLinha('a\r\nb\nc'), 'a b c');
});

test('validação de UX da regra', () => {
  assert.deepEqual(Object.keys(validarRegra(valoresDaRegra(null))), [
    'tipoAtividade',
    'antecedenciaMinutos',
    'assunto',
    'texto',
  ]);

  assert.deepEqual(validarRegra(valoresDaRegra(regra('1', 'a', 15))), {});
});

test('payload: criação leva o canal; edição só o que mudou, ou null', () => {
  const original = regra('1', 'a', 15);

  assert.deepEqual(
    payloadDaRegra(
      { ...valoresDaRegra(null, { tipo: 'a', antecedencia: 60 }), assunto: ' X\n', texto: ' Y ' },
      null,
    ),
    {
      tipoAtividade: 'a',
      antecedenciaMinutos: 60,
      assunto: 'X',
      texto: 'Y',
      ativo: true,
      canal: 'email',
    },
  );

  assert.equal(payloadDaRegra(valoresDaRegra(original), original), null);

  assert.deepEqual(payloadDaRegra({ ...valoresDaRegra(original), ativo: false }, original), {
    ativo: false,
  });
});

test('e-mail para respostas: vazio apaga e avisa quando há regra ativa', () => {
  assert.equal(emailRespostaParaEnvio('  '), null);
  assert.equal(emailRespostaParaEnvio(' Contato@Empresa.com '), 'contato@empresa.com');
  assert.equal(emailValido('contato@empresa.com'), true);
  assert.equal(emailValido('contato@'), false);
  assert.equal(avisoSemEmailResposta('', [regra('1', 'a', 15)]), true);
  assert.equal(avisoSemEmailResposta('', [regra('1', 'a', 15, { ativo: false })]), false);
  assert.equal(avisoSemEmailResposta('x@y.com', [regra('1', 'a', 15)]), false);
});

test('texto de cada envio, como na tabela do handoff', () => {
  const envio = (estado, motivo, extra = {}) => ({ estado, motivo, ...extra });

  assert.match(
    textoDoEnvio(
      envio('enviado', null, { destinatario: 'ana@x.com', enviadoEm: '2026-12-19T13:00:00.000Z' }),
    ),
    /^Lembrete enviado para ana@x\.com em .+/,
  );

  assert.equal(textoDoEnvio(envio('enviando', null)), 'Enviando…');

  assert.equal(
    textoDoEnvio(envio('ignorado', 'opt_out_email')),
    'Não enviado: o contato pediu para não receber e-mails',
  );

  assert.equal(
    textoDoEnvio(envio('ignorado', 'superada')),
    'Não enviado: há outro lembrete mais próximo da data',
  );

  assert.equal(textoDoEnvio(envio('falhou', 'sem_email')), 'Não enviado: o contato não tem e-mail');

  assert.equal(
    textoDoEnvio(envio('falhou', 'sem_email_resposta')),
    'Não enviado: configure o e-mail para respostas',
  );

  assert.equal(textoDoEnvio(envio('falhou', 'erro_smtp')), 'Não foi possível entregar o e-mail');
  assert.equal(textoDoEnvio(envio('falhou', 'novo')), 'Não foi possível enviar o lembrete');
  assert.equal(textoDoEnvio(envio('ignorado', 'novo')), 'Não enviado');
});
