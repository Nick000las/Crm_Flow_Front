import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  larguraDaColuna,
  larguraDosCampos,
  modeloDosLeads,
  modeloLembrado,
} from './modelo-dos-leads.js';

const colunas = [
  { id: 'nome', label: 'Nome', tipo: 'texto' },
  { id: 'email', label: 'E-mail', tipo: 'email' },
  { id: 'c3', label: 'Data da última visita técnica', tipo: 'data' },
];
const larguras = (modelo) => modelo.colunas.map((coluna) => coluna.largura);

test('campo da empresa: vale o tipo, e o título comprido alarga até o limite', () => {
  assert.equal(larguraDaColuna({ label: 'Data', tipo: 'data' }), 7.5);
  assert.equal(larguraDaColuna(colunas[2]), 14);
  assert.equal(larguraDaColuna({ label: 'X', tipo: 'tipo_novo' }), 11);
});

test('seleção, exclusão e ações têm lugar próprio e largura fixa', () => {
  const modelo = modeloDosLeads({ colunas, comSelecao: true, lixeira: true });

  assert.deepEqual(
    modelo.colunas.map((coluna) => coluna.id),
    [':selecao', 'nome', 'email', 'c3', ':exclusao', ':acoes'],
  );

  assert.ok(modelo.colunas[0].fixa && modelo.colunas.at(-1).fixa);
});

test('antes dos campos, as colunas da última visita ocupam o mesmo lugar', () => {
  const pronta = modeloDosLeads({ colunas, comSelecao: true });
  const lembrada = modeloLembrado(larguraDosCampos(pronta), { comSelecao: true });

  assert.deepEqual(larguras(lembrada), larguras(pronta));

  const comLayout = modeloDosLeads({ colunas: colunas.slice(1), identificador: { label: 'Nome' } });

  assert.deepEqual(larguras(modeloLembrado(larguraDosCampos(comLayout), {})), larguras(comLayout));
});

test('sem nada guardado, ou com lixo, usa as colunas padrão', () => {
  for (const guardado of [null, [], 'x', [1, 'dois'], [0]]) {
    assert.equal(modeloLembrado(guardado, {}).colunas.length, 6);
  }
});
