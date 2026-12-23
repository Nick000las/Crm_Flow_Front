import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  assuntoDaResposta,
  corpoDoEnvio,
  enderecoValido,
  LIMITES_EMAIL,
  MENSAGENS_EMAIL,
  motivoDaFalha,
  motivoDaTriagem,
  motivoDoAnexo,
  motivoSemEnvio,
  partesDoEndereco,
  podeEnviarEmail,
  podeTrocarEndereco,
  rascunhoInicial,
  resultadoIncerto,
  seloDoEstado,
  temPendencia,
  textosDoEmail,
  usoDoDia,
  validarEmail,
} from './emails.js';

test('quem envia e quem troca o endereço; o suporte não faz nenhum dos dois', () => {
  assert.equal(podeEnviarEmail({ role: 'DONO' }), true);
  assert.equal(podeEnviarEmail({ role: 'OPERADOR' }), true);
  assert.equal(podeEnviarEmail({ role: 'MASTER' }), false);
  assert.equal(podeEnviarEmail({ role: 'DONO', impersonacao: { id: 'i' } }), false);
  assert.equal(podeEnviarEmail(null), false);
  assert.equal(podeTrocarEndereco({ role: 'DONO' }), true);
  assert.equal(podeTrocarEndereco({ role: 'OPERADOR' }), false);
  assert.equal(podeTrocarEndereco({ role: 'DONO', impersonacao: { id: 'i' } }), false);
});

test('mostra a resposta e só oferece o inteiro quando há mais', () => {
  assert.deepEqual(textosDoEmail({ resposta: 'Oi', texto: 'Oi\n> antes' }), {
    principal: 'Oi',
    inteiro: 'Oi\n> antes',
  });

  assert.deepEqual(textosDoEmail({ resposta: 'Oi', texto: 'Oi\n' }), {
    principal: 'Oi',
    inteiro: null,
  });

  assert.deepEqual(textosDoEmail({ resposta: null, texto: 'Só citação' }), {
    principal: 'Só citação',
    inteiro: null,
  });

  assert.deepEqual(textosDoEmail({ resposta: null, texto: null }), {
    principal: '',
    inteiro: null,
  });
});

test('estado e motivo do envio', () => {
  assert.equal(seloDoEstado({ estado: 'recebido' }), null);
  assert.equal(seloDoEstado({ estado: 'enviado' }).rotulo, 'Enviado');
  assert.equal(motivoDaFalha({ estado: 'enviado', motivo: null }), null);

  assert.equal(
    motivoDaFalha({ estado: 'falhou', motivo: 'erro_smtp' }),
    'Não foi possível enviar.',
  );

  assert.match(motivoDaFalha({ estado: 'falhou', motivo: 'interrompido' }), /pode ter saído/);
});

test('anexo que não abre diz o porquê; sem motivo, depende de onde está', () => {
  assert.equal(motivoDoAnexo({ disponivel: true, motivo: null }), null);
  assert.equal(motivoDoAnexo({ disponivel: false, motivo: null }), 'Baixando…');

  assert.equal(
    motivoDoAnexo({ disponivel: false, motivo: null }, { naTriagem: true }),
    'Disponível depois de ligar a um lead',
  );

  assert.equal(motivoDoAnexo({ disponivel: false, motivo: 'acima_do_teto' }), 'Maior que 16 MB');
  assert.equal(motivoDoAnexo({ disponivel: false, motivo: 'motivo_novo' }), 'Indisponível');
});

test('pendência: envio em curso ou anexo baixando', () => {
  const anexo = { disponivel: false, motivo: null };

  assert.equal(temPendencia(undefined), false);
  assert.equal(temPendencia([{ estado: 'enviado', anexos: [] }]), false);
  assert.equal(temPendencia([{ estado: 'enviando', anexos: [] }]), true);
  assert.equal(temPendencia([{ estado: 'recebido', anexos: [anexo] }]), true);

  assert.equal(
    temPendencia([{ estado: 'recebido', anexos: [{ ...anexo, motivo: 'cota_estourada' }] }]),
    false,
  );
});

test('triagem: só o remetente não confirmado é suspeito', () => {
  assert.equal(motivoDaTriagem({ motivo: 'nao_autenticado' }).suspeito, true);
  assert.equal(motivoDaTriagem({ motivo: 'mais_de_um_lead' }).suspeito, false);
  assert.equal(motivoDaTriagem({ motivo: 'novo' }).rotulo, 'Precisa de conferência');
});

test('assunto da resposta não repete o Re: e cabe no limite', () => {
  assert.equal(assuntoDaResposta('Orçamento'), 'Re: Orçamento');
  assert.equal(assuntoDaResposta('RE: Orçamento'), 'RE: Orçamento');
  assert.equal(assuntoDaResposta('Linha\r\n dois'), 'Re: Linha dois');
  assert.equal(assuntoDaResposta(null), '');
  assert.equal(assuntoDaResposta('a'.repeat(300)).length, LIMITES_EMAIL.ASSUNTO);
});

test('rascunho: em branco, resposta e reenvio de um que falhou', () => {
  assert.deepEqual(rascunhoInicial(), { assunto: '', texto: '', emRespostaA: null });

  assert.deepEqual(rascunhoInicial({ responderA: { id: 'e1', assunto: 'Oi' } }), {
    assunto: 'Re: Oi',
    texto: '',
    emRespostaA: 'e1',
  });

  assert.deepEqual(
    rascunhoInicial({ reenviar: { id: 'e2', assunto: 'A', texto: 'B', emRespostaA: 'e1' } }),
    { assunto: 'A', texto: 'B', emRespostaA: 'e1' },
  );
});

test('validação e corpo do envio', () => {
  assert.deepEqual(validarEmail({ assunto: ' ', texto: '' }), {
    assunto: MENSAGENS_EMAIL.ASSUNTO_OBRIGATORIO,
    texto: MENSAGENS_EMAIL.TEXTO_OBRIGATORIO,
  });

  assert.deepEqual(validarEmail({ assunto: 'a'.repeat(201), texto: 'b'.repeat(20_001) }), {
    assunto: MENSAGENS_EMAIL.ASSUNTO_LONGO,
    texto: MENSAGENS_EMAIL.TEXTO_LONGO,
  });

  assert.deepEqual(validarEmail({ assunto: 'a', texto: 'b' }), {});

  assert.deepEqual(corpoDoEnvio('c', { assunto: ' a ', texto: ' b ', emRespostaA: null }), {
    chave: 'c',
    assunto: 'a',
    texto: 'b',
  });
});

test('resultado incerto: sem resposta ou 5xx, menos o e-mail indisponível', () => {
  assert.equal(resultadoIncerto({ status: null, code: 'NETWORK_ERROR' }), true);
  assert.equal(resultadoIncerto({ status: 502, code: 'UNKNOWN_ERROR' }), true);
  assert.equal(resultadoIncerto({ status: 503, code: 'EMAIL_UNAVAILABLE' }), false);
  assert.equal(resultadoIncerto({ status: 429, code: 'EMAIL_LIMITE_DIARIO' }), false);
});

test('por que não dá para escrever', () => {
  const lista = { destinatario: 'ana@x.com' };

  assert.equal(motivoSemEnvio({ config: { envioDisponivel: true }, lista }), null);
  assert.equal(motivoSemEnvio({ config: undefined, lista }), null);

  assert.equal(
    motivoSemEnvio({ config: { envioDisponivel: false }, lista }),
    MENSAGENS_EMAIL.ENVIO_INDISPONIVEL,
  );

  assert.equal(
    motivoSemEnvio({ config: null, lista: { destinatario: null } }),
    MENSAGENS_EMAIL.SEM_EMAIL,
  );
});

test('uso do dia; limite zero é bloqueio', () => {
  assert.deepEqual(usoDoDia({ limiteDiario: 1500, enviadosHoje: 3 }), {
    texto: '3 de 1.500 e-mails enviados hoje pela empresa.',
    esgotado: false,
  });

  assert.equal(usoDoDia({ limiteDiario: 200, enviadosHoje: 200 }).esgotado, true);
  assert.match(usoDoDia({ limiteDiario: 0, enviadosHoje: 0 }).texto, /bloqueado/);
});

test('endereço da empresa', () => {
  for (const valido of ['abc', 'sorriso-2', ' Sorriso ', 'a'.repeat(30)]) {
    assert.equal(enderecoValido(valido), true, valido);
  }

  for (const invalido of ['', 'ab', '-abc', 'abc-', 'são', 'a.b.c', 'a'.repeat(31)]) {
    assert.equal(enderecoValido(invalido), false, invalido);
  }

  assert.deepEqual(partesDoEndereco('sorriso@r.x.com'), { local: 'sorriso', dominio: 'r.x.com' });
  assert.deepEqual(partesDoEndereco(null), { local: '', dominio: '' });
});
