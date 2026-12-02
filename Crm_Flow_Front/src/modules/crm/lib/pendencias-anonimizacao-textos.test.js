import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TEXTOS_PENDENCIAS_ANONIMIZACAO } from './pendencias-anonimizacao-textos.js';

test('todo texto é string não vazia e sem espaços nas pontas', () => {
  for (const [chave, valor] of Object.entries(TEXTOS_PENDENCIAS_ANONIMIZACAO)) {
    assert.equal(typeof valor, 'string', `${chave} deve ser string`);
    assert.notEqual(valor.trim(), '', `${chave} não pode ser vazio`);
    assert.equal(valor, valor.trim(), `${chave} não pode ter espaços nas pontas`);
  }
});

test('o objeto é congelado', () => {
  assert.equal(Object.isFrozen(TEXTOS_PENDENCIAS_ANONIMIZACAO), true);
});

test('erroTecnico tem o marcador {codigo}', () => {
  assert.ok(TEXTOS_PENDENCIAS_ANONIMIZACAO.erroTecnico.includes('{codigo}'));
});
