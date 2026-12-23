import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ehAssistente } from './autoria.js';

test('o Assistente é o autor com papel BOT', () => {
  assert.equal(ehAssistente({ id: 'u-bot', nome: 'Assistente', papel: 'BOT' }), true);
});

test('pelo papel, nunca pelo nome', () => {
  assert.equal(ehAssistente({ id: 'u-1', nome: 'Assistente', papel: 'OPERADOR' }), false);
  assert.equal(ehAssistente({ id: 'u-2', nome: 'Ana', papel: 'DONO' }), false);
});

test('sem autor ou sem papel (resposta antiga), não é o Assistente', () => {
  assert.equal(ehAssistente(null), false);
  assert.equal(ehAssistente(undefined), false);
  assert.equal(ehAssistente({ id: 'u-3', nome: 'Assistente' }), false);
});
