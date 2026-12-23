import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { filtrarExemplos, rotuloDoSegmento, segmentosComExemplo } from './exemplos.js';

const MODELOS = [
  { chave: 'a', segmento: 'generico' },
  { chave: 'b', segmento: 'clinica' },
  { chave: 'c', segmento: 'tatuagem' },
  { chave: 'd' },
];

describe('exemplos por segmento', () => {
  it('"todos" e vazio não filtram', () => {
    assert.equal(filtrarExemplos(MODELOS).length, 4);
    assert.equal(filtrarExemplos(MODELOS, 'todos').length, 4);
  });

  it('filtra pelo segmento; modelo sem segmento conta como genérico', () => {
    assert.deepEqual(
      filtrarExemplos(MODELOS, 'generico').map((item) => item.chave),
      ['a', 'd'],
    );

    assert.deepEqual(
      filtrarExemplos(MODELOS, 'tatuagem').map((item) => item.chave),
      ['c'],
    );

    assert.deepEqual(filtrarExemplos(MODELOS, 'inexistente'), []);
  });

  it('só oferece segmentos com exemplo e "todos" quando há mais de um', () => {
    assert.deepEqual(
      segmentosComExemplo(MODELOS).map((item) => item.chave),
      ['todos', 'generico', 'clinica', 'tatuagem'],
    );

    assert.deepEqual(
      segmentosComExemplo([{ chave: 'a' }]).map((item) => item.chave),
      ['generico'],
    );
  });

  it('rotulo em português, com padrão genérico', () => {
    assert.equal(rotuloDoSegmento('clinica'), 'Clínica');
    assert.equal(rotuloDoSegmento('xyz'), 'Para qualquer negócio');
  });
});
