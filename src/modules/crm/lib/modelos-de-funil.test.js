import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  corpoDoNovoFunil,
  escolherModelo,
  estadoDoLimite,
  MENSAGENS_NOVO_FUNIL,
  resumoDasEtapas,
  rotuloDoTipoDoModelo,
  searchDoFunilCriado,
  validarNovoFunil,
} from './modelos-de-funil.js';

const vendas = { id: 'vendas', nome: 'Vendas', tipo: 'vendas', etapas: [] };
const posVenda = { id: 'pos', nome: 'Pós-venda', tipo: 'atendimento', etapas: [] };
const modelos = [vendas, posVenda];

test('escolher o modelo preenche o nome e troca junto enquanto não foi editado', () => {
  const primeiro = escolherModelo({ modeloId: null, nome: '' }, vendas, modelos);

  assert.deepEqual(primeiro, { modeloId: 'vendas', nome: 'Vendas' });

  assert.deepEqual(escolherModelo(primeiro, posVenda, modelos), {
    modeloId: 'pos',
    nome: 'Pós-venda',
  });
});

test('um nome digitado pela pessoa sobrevive à troca de modelo', () => {
  const editado = { modeloId: 'vendas', nome: 'Imóveis' };

  assert.deepEqual(escolherModelo(editado, posVenda, modelos), {
    modeloId: 'pos',
    nome: 'Imóveis',
  });
});

test('nome apagado volta ao padrão do modelo escolhido', () => {
  assert.equal(
    escolherModelo({ modeloId: 'vendas', nome: '  ' }, posVenda, modelos).nome,
    'Pós-venda',
  );
});

test('validarNovoFunil exige modelo e nome', () => {
  assert.deepEqual(validarNovoFunil({ modeloId: null, nome: ' ' }), {
    modelo: MENSAGENS_NOVO_FUNIL.MODELO,
    nome: MENSAGENS_NOVO_FUNIL.NOME,
  });

  assert.deepEqual(validarNovoFunil({ modeloId: 'vendas', nome: 'Vendas' }), {});
});

test('estadoDoLimite usa limite e uso da API', () => {
  assert.deepEqual(estadoDoLimite({ limite: 5, usados: 2 }), {
    conhecido: true,
    noLimite: false,
    resumo: '2 de 5 funis',
    motivo: null,
  });

  const cheio = estadoDoLimite({ limite: 3, usados: 3 });

  assert.equal(cheio.noLimite, true);
  assert.equal(cheio.resumo, '3 de 3 funis');
  assert.match(cheio.motivo, /plano permite mais funis/);
  assert.doesNotMatch(cheio.motivo, /Vendas e Atendimento/);
});

test('estadoDoLimite não trava sem dados', () => {
  assert.equal(estadoDoLimite(undefined).noLimite, false);
  assert.equal(estadoDoLimite({}).conhecido, false);
});

test('corpoDoNovoFunil manda só nome e modeloId', () => {
  assert.deepEqual(corpoDoNovoFunil({ modeloId: 'vendas', nome: '  Vendas B2B ' }), {
    nome: 'Vendas B2B',
    modeloId: 'vendas',
  });
});

test('resumoDasEtapas mantém a ordem e a cor; rotulo do tipo', () => {
  const modelo = {
    ...vendas,
    etapas: [
      { nome: 'Novo', cor: '#111111' },
      { nome: 'Ganho', cor: '' },
    ],
  };

  assert.deepEqual(resumoDasEtapas(modelo), [
    { nome: 'Novo', cor: '#111111' },
    { nome: 'Ganho', cor: null },
  ]);

  assert.equal(rotuloDoTipoDoModelo('atendimento'), 'Atendimento');
  assert.equal(rotuloDoTipoDoModelo('vendas'), 'Vendas');
});

test('searchDoFunilCriado aponta para o editor do novo funil', () => {
  assert.equal(searchDoFunilCriado('?pipeline=p1', 'p9'), '?pipeline=p9&editar=funil');
  assert.equal(searchDoFunilCriado('', 'p9'), '?pipeline=p9&editar=funil');
});
