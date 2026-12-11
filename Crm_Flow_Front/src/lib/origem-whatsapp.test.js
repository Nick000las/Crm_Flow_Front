import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  CODIGO_DO_ANUNCIO,
  codigoDeOrigemValido,
  normalizarCodigoDeOrigem,
  ORIGENS_USUAIS,
  rotuloDaOrigem,
  textoDaOrigem,
} from './origem-whatsapp.js';

test('normaliza o texto digitado para o formato do código', () => {
  assert.equal(normalizarCodigoDeOrigem('  Site Botão '), 'site-botao');
  assert.equal(normalizarCodigoDeOrigem('Feira 2026!!'), 'feira-2026');
  assert.equal(normalizarCodigoDeOrigem('--a---b'), 'a-b');
  assert.equal(normalizarCodigoDeOrigem('[origem:x]'), 'origemx');
  assert.equal(normalizarCodigoDeOrigem(null), '');
  assert.equal(normalizarCodigoDeOrigem('a'.repeat(60)).length, 40);
});

test('valida o formato do código como o back', () => {
  for (const bom of ['site', 'site-botao', 'qr_1', '1a', 'a'.repeat(40)]) {
    assert.equal(codigoDeOrigemValido(bom), true, bom);
  }

  for (const ruim of ['', '-a', '_a', 'A', 'a b', 'a!', 'a'.repeat(41), null, 5]) {
    assert.equal(codigoDeOrigemValido(ruim), false, String(ruim));
  }
});

test('toda origem usual é um código válido', () => {
  for (const { codigo } of ORIGENS_USUAIS) {
    assert.equal(codigoDeOrigemValido(codigo), true, codigo);
  }
});

test('rótulo: anúncio, origem usual e código livre', () => {
  assert.equal(rotuloDaOrigem(CODIGO_DO_ANUNCIO), 'Anúncio');
  assert.equal(rotuloDaOrigem('qr-code'), 'QR Code');
  assert.equal(rotuloDaOrigem('feira-2026'), 'feira-2026');
  assert.equal(rotuloDaOrigem(''), null);
  assert.equal(rotuloDaOrigem(null), null);
});

test('texto da origem junta o detalhe só quando há', () => {
  assert.equal(textoDaOrigem('anuncio', ' Oferta de verão '), 'Anúncio: Oferta de verão');
  assert.equal(textoDaOrigem('site-botao', null), 'Botão do site');
  assert.equal(textoDaOrigem('site-botao', '   '), 'Botão do site');
  assert.equal(textoDaOrigem(null, 'x'), null);
});
