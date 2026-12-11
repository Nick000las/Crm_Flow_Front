import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  MENSAGEM_PADRAO,
  montarLink,
  numeroDoLink,
  TAMANHO_MAXIMO_DA_MENSAGEM,
  validarLink,
  valoresIniciaisDoLink,
} from './link-whatsapp.js';
import { TEXTOS_LINK_WHATSAPP as T } from './link-whatsapp-textos.js';

const valido = {
  numero: '+55 11 99999-0000',
  mensagem: 'Olá! Quero saber mais.',
  origem: 'site-botao',
};

test('número: só dígitos, com DDI; nacional ganha 55; fora do tamanho vira vazio', () => {
  assert.equal(numeroDoLink('+55 (11) 99999-0000'), '5511999990000');
  assert.equal(numeroDoLink('11 99999-0000'), '5511999990000');
  assert.equal(numeroDoLink('1155550000'), '551155550000');
  assert.equal(numeroDoLink('+1 415 555 0123'), '14155550123');
  assert.equal(numeroDoLink('12345'), '');
  assert.equal(numeroDoLink('1'.repeat(16)), '');
  assert.equal(numeroDoLink(null), '');
});

test('valores iniciais usam o número de exibição do canal', () => {
  assert.deepEqual(valoresIniciaisDoLink({ numeroExibicao: '+55 11 99999-0000' }), {
    numero: '5511999990000',
    mensagem: MENSAGEM_PADRAO,
    origem: '',
  });

  assert.equal(valoresIniciaisDoLink({ numeroExibicao: null }).numero, '');
  assert.equal(valoresIniciaisDoLink(null).numero, '');
});

test('valida número, mensagem e origem', () => {
  assert.deepEqual(validarLink(valido), {});

  assert.deepEqual(validarLink({ numero: '123', mensagem: '  ', origem: '' }), {
    numero: T.erroNumero,
    mensagem: T.erroMensagemVazia,
    origem: T.erroOrigemVazia,
  });

  assert.equal(
    validarLink({ ...valido, mensagem: 'x'.repeat(TAMANHO_MAXIMO_DA_MENSAGEM + 1) }).mensagem,
    T.erroMensagemLonga(TAMANHO_MAXIMO_DA_MENSAGEM),
  );

  assert.equal(validarLink({ ...valido, origem: '!!!' }).origem, T.erroOrigemInvalida);
});

test('a origem digitada é normalizada para o código', () => {
  assert.deepEqual(validarLink({ ...valido, origem: 'Feira 2026' }), {});
});

test('monta o link com a mensagem e o marcador de origem codificados', () => {
  const link = montarLink(valido);
  const url = new URL(link);

  assert.equal(url.origin + url.pathname, 'https://wa.me/5511999990000');
  assert.equal(url.searchParams.get('text'), 'Olá! Quero saber mais. [origem:site-botao]');
  assert.ok(!link.includes(' '));
});

test('monta com a origem normalizada e sem espaços sobrando na mensagem', () => {
  const url = new URL(montarLink({ ...valido, mensagem: '  Oi  ', origem: 'Bio Instagram' }));

  assert.equal(url.searchParams.get('text'), 'Oi [origem:bio-instagram]');
});

test('inválido não gera link', () => {
  assert.equal(montarLink({ ...valido, origem: '' }), null);
  assert.equal(montarLink({ ...valido, numero: '1' }), null);
  assert.equal(montarLink({ ...valido, mensagem: '' }), null);
});
