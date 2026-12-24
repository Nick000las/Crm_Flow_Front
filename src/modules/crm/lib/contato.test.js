import assert from 'node:assert/strict';
import { test } from 'node:test';

import { linksDoTelefone } from './contato.js';

test('telefone brasileiro ganha o 55, com ou sem máscara', () => {
  const esperado = { whatsapp: 'https://wa.me/5511999990000', ligar: 'tel:+5511999990000' };

  assert.deepEqual(linksDoTelefone('11999990000'), esperado);
  assert.deepEqual(linksDoTelefone('(11) 99999-0000'), esperado);
  assert.deepEqual(linksDoTelefone('+5511999990000'), esperado);
});

test('telefone de outro país mantém o código dele', () => {
  assert.equal(linksDoTelefone('+351912345678')?.whatsapp, 'https://wa.me/351912345678');
});

test('vazio ou incompleto não vira link', () => {
  assert.equal(linksDoTelefone(null), null);
  assert.equal(linksDoTelefone(''), null);
  assert.equal(linksDoTelefone('99990000'), null);
});
