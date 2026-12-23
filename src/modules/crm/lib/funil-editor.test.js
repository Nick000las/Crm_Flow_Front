import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  automacoesDoFunil,
  editorAbertoNaUrl,
  podeGerirFunil,
  searchComEditor,
  searchSemEditor,
  textoDeEsfriar,
} from './funil-editor.js';

test('só DONO e MASTER veem o lápis', () => {
  assert.equal(podeGerirFunil({ role: 'DONO' }), true);
  assert.equal(podeGerirFunil({ role: 'MASTER' }), true);
  assert.equal(podeGerirFunil({ role: 'OPERADOR' }), false);
  assert.equal(podeGerirFunil(null), false);
});

test('a URL do editor preserva o resto e abre e fecha sem sobras', () => {
  assert.equal(searchComEditor(''), '?editar=funil');
  assert.equal(searchComEditor('?busca=ana&pipeline=p2'), '?busca=ana&pipeline=p2&editar=funil');
  assert.equal(searchComEditor('?editar=funil'), '?editar=funil');
  assert.equal(searchSemEditor('?editar=funil'), '');
  assert.equal(searchSemEditor('?busca=ana&editar=funil'), '?busca=ana');
  assert.equal(searchSemEditor(''), '');
  assert.equal(editorAbertoNaUrl('?x=1&editar=funil'), true);
  assert.equal(editorAbertoNaUrl('?editar=outro'), false);
  assert.equal(editorAbertoNaUrl(''), false);
});

test('dias para esfriar: ausente, nulo ou zero não aparecem', () => {
  assert.equal(textoDeEsfriar(undefined), null);
  assert.equal(textoDeEsfriar(null), null);
  assert.equal(textoDeEsfriar(0), null);
  assert.equal(textoDeEsfriar(1), 'Esfria após 1 dia');
  assert.equal(textoDeEsfriar(30), 'Esfria após 30 dias');
});

test('a automação aparece no destino (recebe) e na origem (destinos)', () => {
  const vendas = { id: 'v', automacao: { ativa: false, origemId: null } };
  const posVenda = { id: 'p', automacao: { ativa: true, origemId: 'v' } };
  const desligado = { id: 'd', automacao: { ativa: false, origemId: 'v' } };
  const todos = [vendas, posVenda, desligado];

  assert.deepEqual(automacoesDoFunil(vendas, todos), { recebe: false, destinos: [posVenda] });
  assert.deepEqual(automacoesDoFunil(posVenda, todos), { recebe: true, destinos: [] });
  assert.deepEqual(automacoesDoFunil({ id: 'x' }, todos), { recebe: false, destinos: [] });
});
