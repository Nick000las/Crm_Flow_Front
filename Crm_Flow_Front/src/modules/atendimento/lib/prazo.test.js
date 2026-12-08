/**
 * @file Testes das regras puras do prazo de aprovação (S1-D02).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { corpoDoPrazo, OPCOES_DO_PRAZO, validarPrazo, valoresDoPrazo } from './prazo.js';

const LIMITES = { minutosMinimo: 5, minutosMaximo: 1440 };
const validar = (prazo, acao) => validarPrazo({ prazo, acao }, LIMITES);

describe('prazo de aprovação', () => {
  it('oferece segurar, avisar e enviar', () => {
    assert.deepEqual(
      OPCOES_DO_PRAZO.map((opcao) => opcao.valor),
      ['segurar', 'avisar', 'enviar'],
    );
  });

  it('prazo em branco é null e volta em branco', () => {
    assert.deepEqual(corpoDoPrazo({ prazo: ' ', acao: 'segurar' }), {
      prazoMinutos: null,
      acao: 'segurar',
    });

    assert.deepEqual(valoresDoPrazo({ prazoMinutos: null, acao: 'segurar' }), {
      prazo: '',
      acao: 'segurar',
    });
  });

  it('só segurar vale sem prazo', () => {
    assert.equal(validar('', 'segurar'), null);
    assert.match(validar('', 'avisar'), /Informe o prazo/);
    assert.match(validar('', 'enviar'), /Informe o prazo/);
  });

  it('aceita só inteiro dentro dos limites', () => {
    assert.equal(validar('5', 'enviar'), null);
    assert.equal(validar('1440', 'enviar'), null);

    for (const prazo of ['4', '1441', '7.5', 'abc']) {
      assert.match(validar(prazo, 'segurar'), /de 5 a 1440/, prazo);
    }
  });
});
