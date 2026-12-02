import assert from 'node:assert/strict';
import { test } from 'node:test';

import { centavosDeReais, reaisDeCentavos, textoDeCentavos } from './dinheiro.js';

// O Intl separa "R$" do número com espaço não separável.
const semNbsp = (texto) => texto.replace(/\u00a0/g, ' ');

test('textoDeCentavos: arredonda só na exibição, 2 casas em reais', () => {
  assert.equal(semNbsp(textoDeCentavos(1234.5678)), 'R$ 12,35');
  assert.equal(semNbsp(textoDeCentavos(498010)), 'R$ 4.980,10');
  assert.equal(semNbsp(textoDeCentavos(0)), 'R$ 0,00');
});

test('textoDeCentavos: sem número, traço (nunca "R$ 0,00")', () => {
  for (const valor of [null, undefined, '1234', NaN]) {
    assert.equal(textoDeCentavos(valor), '—');
  }
});

test('reaisDeCentavos: texto inicial do campo', () => {
  assert.equal(reaisDeCentavos(5000), '50,00');
  assert.equal(reaisDeCentavos(123456), '1234,56');
  assert.equal(reaisDeCentavos(null), '');
});

test('centavosDeReais: aceita as formas comuns', () => {
  assert.deepEqual(centavosDeReais('50'), { valor: 5000 });
  assert.deepEqual(centavosDeReais('50,5'), { valor: 5050 });
  assert.deepEqual(centavosDeReais('1.234,56'), { valor: 123456 });
  assert.deepEqual(centavosDeReais('1234.56'), { valor: 123456 });
  assert.deepEqual(centavosDeReais('1.234'), { valor: 123400 });
  assert.deepEqual(centavosDeReais(' R$ 0,29 '), { valor: 29 });
  assert.deepEqual(centavosDeReais('0'), { valor: 0 });
  assert.deepEqual(centavosDeReais(reaisDeCentavos(123456)), { valor: 123456 });
});

test('centavosDeReais: recusa vazio, negativo e mais de 2 casas', () => {
  for (const texto of ['', '  ', '-5', '1,234', '12,345', 'abc', '1.23.4', '5,']) {
    assert.deepEqual(centavosDeReais(texto), { erro: true }, texto);
  }
});
