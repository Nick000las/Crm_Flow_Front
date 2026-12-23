import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';

import {
  CHAVE_LARGURA_MENU,
  larguraPorTecla,
  lerLargura,
  limitarLargura,
  salvarLargura,
} from './largura-menu.js';

afterEach(() => {
  delete globalThis.localStorage;
});

test('a largura fica entre 208 e 400; valor inválido volta ao padrão', () => {
  assert.equal(limitarLargura(100), 208);
  assert.equal(limitarLargura(900), 400);
  assert.equal(limitarLargura(300.4), 300);
  assert.equal(limitarLargura(null), 256);
  assert.equal(limitarLargura('300'), 256);
});

test('setas, Home, End e Enter pedem larguras; o resto é ignorado', () => {
  assert.equal(larguraPorTecla('ArrowRight', 256), 272);
  assert.equal(larguraPorTecla('ArrowLeft', 208), 208);
  assert.equal(larguraPorTecla('Home', 300), 208);
  assert.equal(larguraPorTecla('End', 300), 400);
  assert.equal(larguraPorTecla('Enter', 300), 256);
  assert.equal(larguraPorTecla('a', 300), null);
});

test('lembra a largura e aguenta o storage bloqueado', () => {
  const dados = new Map();

  globalThis.localStorage = {
    getItem: (chave) => dados.get(chave) ?? null,
    setItem: (chave, valor) => dados.set(chave, valor),
  };

  salvarLargura(320);
  assert.equal(dados.get(CHAVE_LARGURA_MENU), '320');
  assert.equal(lerLargura(), 320);

  globalThis.localStorage = {
    getItem: () => {
      throw new Error('bloqueado');
    },
    setItem: () => {
      throw new Error('bloqueado');
    },
  };

  assert.doesNotThrow(() => salvarLargura(300));
  assert.equal(lerLargura(), 256);
});
