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
  previaDoTemplate,
  rotuloDaAntecedencia,
  rotuloDoCanal,
  semQuebraDeLinha,
  templateDaRegra,
  textoDoEnvio,
  tituloDaRegra,
  validarRegra,
  valoresDaRegra,
  valoresIniciais,
  variaveisDoTemplate,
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

const template = {
  id: 't-1',
  canalId: 'c-1',
  nome: 'lembrete_reuniao',
  categoria: 'UTILITY',
  corpo: 'Oi {{1}}, sua reunião é em {{2}} às {{3}}.',
  posicoes: [1, 2, 3],
  posicoesComCampo: [1],
};

const regraWhatsapp = (extra = {}) =>
  regra('w-1', 'reuniao', 60, {
    canal: 'whatsapp',
    assunto: null,
    texto: null,
    templateId: 't-1',
    variaveis: { 2: 'data', 3: 'hora' },
    ...extra,
  });

test('WhatsApp: exige o template e o valor das posições sem campo do template', () => {
  const base = {
    ...valoresDaRegra(null, { tipo: 'reuniao', antecedencia: 60 }),
    canal: 'whatsapp',
  };

  assert.deepEqual(validarRegra(base, null), { templateId: 'Escolha o template.' });

  assert.deepEqual(
    validarRegra({ ...base, templateId: 't-1', variaveis: { 2: 'data' } }, template),
    {
      'variaveis.3': 'Escolha o valor desta variável.',
    },
  );

  assert.deepEqual(validarRegra(valoresDaRegra(regraWhatsapp()), template), {});
});

test('WhatsApp: criação leva canal e template, sem assunto nem texto; edição compara o mapeamento', () => {
  const valores = valoresDaRegra(regraWhatsapp());

  assert.deepEqual(payloadDaRegra(valores, null), {
    tipoAtividade: 'reuniao',
    antecedenciaMinutos: 60,
    canal: 'whatsapp',
    templateId: 't-1',
    variaveis: { 2: 'data', 3: 'hora' },
    ativo: true,
  });

  const original = regraWhatsapp();

  assert.equal(payloadDaRegra(valoresDaRegra(original), original), null);

  assert.deepEqual(
    payloadDaRegra(
      { ...valoresDaRegra(original), variaveis: { 2: 'data', 3: 'hora', 1: 'nome' } },
      original,
    ),
    { variaveis: { 1: 'nome', 2: 'data', 3: 'hora' } },
  );

  // Regra de e-mail nunca leva os campos do WhatsApp.
  assert.equal(
    Object.hasOwn(payloadDaRegra(valoresDaRegra(regra('1', 'a', 15)), null), 'templateId'),
    false,
  );
});

test('trocar de template descarta as posições que ele não tem', () => {
  assert.deepEqual(variaveisDoTemplate({ 1: 'nome', 4: 'data', 2: '' }, template), { 1: 'nome' });
});

test('prévia do template: valor escolhido, campo da pessoa e posição sem valor', () => {
  assert.equal(
    previaDoTemplate(template, { 2: 'data' }),
    'Oi [campo da pessoa], sua reunião é em [Data da tarefa] às [{{3}}?].',
  );
});

test('título da regra: assunto, nome do template ou o genérico sem a lista', () => {
  assert.equal(tituloDaRegra(regra('1', 'a', 15), []), 'Lembrete');
  assert.equal(tituloDaRegra(regraWhatsapp(), [template]), 'lembrete_reuniao');
  assert.equal(tituloDaRegra(regraWhatsapp(), []), 'Template do WhatsApp');
  assert.equal(templateDaRegra(regraWhatsapp({ templateId: 'sumiu' }), [template]), null);
});

test('o aviso de e-mail para respostas ignora as regras de WhatsApp', () => {
  assert.equal(avisoSemEmailResposta('', [regraWhatsapp()]), false);
  assert.equal(rotuloDoCanal([{ key: 'whatsapp', label: 'WhatsApp' }], 'whatsapp'), 'WhatsApp');
  assert.equal(rotuloDoCanal(undefined, 'email'), 'E-mail');
});

test('texto dos envios de WhatsApp, como na tabela do handoff', () => {
  const envio = (estado, motivo, extra = {}) => ({ canal: 'whatsapp', estado, motivo, ...extra });

  assert.match(
    textoDoEnvio(
      envio('enviado', null, {
        destinatario: '+5511999990000',
        enviadoEm: '2026-12-19T13:00:00.000Z',
      }),
    ),
    /^Lembrete enviado pelo WhatsApp para \+5511999990000 em .+/,
  );

  const tabela = {
    opt_out_marketing: 'Não enviado: o contato pediu para não receber mensagens de marketing',
    sem_telefone: 'Não enviado: o contato não tem um telefone válido',
    template_indisponivel: 'Não enviado: o template não está mais disponível',
    canal_indisponivel: 'Não enviado: o canal de WhatsApp não está ativo',
    sem_valor: 'Não enviado: faltou um valor para preencher o template',
    contato_de_outra_pessoa: 'Não enviado: o número já está ligado a outra pessoa no WhatsApp',
    erro_whatsapp: 'Não foi possível entregar o lembrete pelo WhatsApp',
  };

  for (const [motivo, texto] of Object.entries(tabela)) {
    const estado = motivo === 'opt_out_marketing' ? 'ignorado' : 'falhou';

    assert.equal(textoDoEnvio(envio(estado, motivo)), texto);
  }
});

test('ajustar a alteração do assistente: abre com o proposto e salva só o que mudou', () => {
  const original = regra('r1', 'reuniao', 60, { ativo: true, variaveis: {}, templateId: null });
  const valores = valoresIniciais(original, { dados: { antecedenciaMinutos: 1440 } });

  assert.equal(valores.assunto, 'Lembrete');
  assert.equal(valores.antecedenciaMinutos, 1440);
  assert.deepEqual(payloadDaRegra(valores, original), { antecedenciaMinutos: 1440 });
});

test('ajustar a regra nova do assistente respeita o `ativo` proposto', () => {
  const dados = {
    canal: 'email',
    tipoAtividade: 'reuniao',
    antecedenciaMinutos: 60,
    assunto: 'A',
    texto: 'T',
    ativo: false,
  };

  const valores = valoresIniciais(null, { dados }, { temEmailResposta: true });

  assert.deepEqual(payloadDaRegra(valores, null), dados);
  assert.equal(valoresIniciais(null, null, { temEmailResposta: true }).ativo, true);
  assert.equal(valoresIniciais(null, null, { temEmailResposta: false }).ativo, false);
});

test('template que sumiu começa vazio, menos quando o assistente já propôs outro', () => {
  const original = regra('r2', 'reuniao', 60, { canal: 'whatsapp', templateId: 'velho' });
  const templates = [{ id: 'novo', posicoes: [], posicoesComCampo: [], corpo: 'Oi' }];
  const sugestao = { dados: { templateId: 'novo', variaveis: {} } };

  assert.equal(valoresIniciais(original, null, { templates }).templateId, '');
  assert.equal(valoresIniciais(original, sugestao, { templates }).templateId, 'novo');
});
