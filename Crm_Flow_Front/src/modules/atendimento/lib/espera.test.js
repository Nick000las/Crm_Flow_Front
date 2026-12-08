/**
 * @file Testa a validação da espera para juntar mensagens.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { validarEspera } from './espera.js';

const LIMITES = { minimo: 2, maximo: 30 };

describe('validarEspera', () => {
  it('aceita inteiros dentro dos limites', () => {
    for (const valor of ['2', '8', '30']) {
      assert.equal(validarEspera(valor, LIMITES), null);
    }
  });

  it('recusa vazio, quebrado e fora da faixa', () => {
    for (const valor of ['', '  ', '1', '31', '2.5', 'abc']) {
      assert.equal(validarEspera(valor, LIMITES), 'Use um número inteiro de 2 a 30 segundos.');
    }
  });
});
