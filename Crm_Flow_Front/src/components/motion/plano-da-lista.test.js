import assert from 'node:assert/strict';
import { test } from 'node:test';

import { MAXIMO_DE_TROCAS, planejarLista } from './plano-da-lista.js';

const muitos = Array.from({ length: MAXIMO_DE_TROCAS + 1 }, (_, indice) => `n${indice}`);

test('primeira carga e lista esvaziada não animam item a item', () => {
  const nada = { bloco: false, entram: [], ficam: [] };

  assert.deepEqual(planejarLista([], ['a']), nada);
  assert.deepEqual(planejarLista(['a'], []), nada);
});

test('item novo entra e os conhecidos podem deslizar', () => {
  assert.deepEqual(planejarLista(['a', 'b'], ['c', 'b', 'a']), {
    bloco: false,
    entram: ['c'],
    ficam: ['b', 'a'],
  });

  assert.deepEqual(planejarLista(['a'], ['a', 'b'], { entrar: false }).entram, []);
});

test('no modo "fim", o que foi carregado no topo não anima', () => {
  assert.deepEqual(planejarLista(['b', 'c'], ['a', 'b', 'c', 'd'], { entrar: 'fim' }).entram, [
    'd',
  ]);

  assert.deepEqual(planejarLista(['z'], [...muitos, 'z'], { entrar: 'fim' }), {
    bloco: false,
    entram: [],
    ficam: ['z'],
  });
});

test('muita troca de uma vez, ou lista toda nova, esmaece em bloco', () => {
  assert.equal(planejarLista(['a'], ['a', ...muitos]).bloco, true);
  assert.equal(planejarLista(['a', ...muitos], ['a']).bloco, true);
  assert.equal(planejarLista(['a'], ['b']).bloco, true);
});

test('sem entrada, muita troca de uma vez não esmaece nem desliza', () => {
  const nada = { bloco: false, entram: [], ficam: [] };

  assert.deepEqual(planejarLista(['a'], ['a', ...muitos], { entrar: false }), nada);
  assert.deepEqual(planejarLista(['a', ...muitos], ['a'], { entrar: false }), nada);
  assert.deepEqual(planejarLista(['a'], ['b'], { entrar: false }), nada);
});
