import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  adicionarItem,
  MENSAGENS_CATALOGO,
  payloadDoItem,
  removerItem,
  substituirItem,
  textoDoPreco,
  validarItem,
  valoresDoItem,
} from './catalogo.js';

const item = (extra = {}) => ({
  id: 'i1',
  nome: 'Consultoria',
  descricao: 'Hora técnica',
  preco: { centavos: 15000, aPartirDe: true },
  ativo: true,
  criadoEm: '2026-12-01T10:00:00.000Z',
  atualizadoEm: '2026-12-01T10:00:00.000Z',
  ...extra,
});

describe('form do item', () => {
  test('novo começa vazio; edição traz o preço em reais', () => {
    assert.deepEqual(valoresDoItem(), { nome: '', descricao: '', preco: '', aPartirDe: false });

    assert.deepEqual(valoresDoItem(item()), {
      nome: 'Consultoria',
      descricao: 'Hora técnica',
      preco: '150,00',
      aPartirDe: true,
    });

    assert.deepEqual(valoresDoItem(item({ descricao: null, preco: null })), {
      nome: 'Consultoria',
      descricao: '',
      preco: '',
      aPartirDe: false,
    });
  });

  test('validação: nome, tamanhos e preço', () => {
    const base = { nome: 'A', descricao: '', preco: '', aPartirDe: false };

    assert.deepEqual(validarItem(base), {});
    assert.deepEqual(validarItem({ ...base, preco: '1.234,50' }), {});
    assert.equal(validarItem({ ...base, nome: '  ' }).nome, MENSAGENS_CATALOGO.NOME);

    assert.equal(
      validarItem({ ...base, nome: 'x'.repeat(121) }).nome,
      MENSAGENS_CATALOGO.NOME_LONGO,
    );

    assert.equal(
      validarItem({ ...base, descricao: 'x'.repeat(2001) }).descricao,
      MENSAGENS_CATALOGO.DESCRICAO_LONGA,
    );

    assert.equal(validarItem({ ...base, preco: 'abc' }).preco, MENSAGENS_CATALOGO.PRECO);
    assert.equal(validarItem({ ...base, preco: '-5' }).preco, MENSAGENS_CATALOGO.PRECO);

    assert.equal(
      validarItem({ ...base, preco: '99999999999' }).preco,
      MENSAGENS_CATALOGO.PRECO_MAXIMO,
    );

    assert.deepEqual(validarItem({ ...base, preco: '21474836,47' }), {});
  });
});

describe('payload', () => {
  test('criar manda tudo; vazio vira null', () => {
    assert.deepEqual(
      payloadDoItem({ nome: ' Plano ', descricao: ' ', preco: '99,9', aPartirDe: true }),
      { nome: 'Plano', descricao: null, preco: { centavos: 9990, aPartirDe: true } },
    );

    assert.deepEqual(payloadDoItem({ nome: 'X', descricao: '', preco: '', aPartirDe: true }), {
      nome: 'X',
      descricao: null,
      preco: null,
    });
  });

  test('editar manda só o que mudou; nada mudou = null', () => {
    const atual = item();

    assert.equal(payloadDoItem(valoresDoItem(atual), atual), null);

    assert.deepEqual(payloadDoItem({ ...valoresDoItem(atual), nome: 'Outro' }, atual), {
      nome: 'Outro',
    });

    assert.deepEqual(payloadDoItem({ ...valoresDoItem(atual), aPartirDe: false }, atual), {
      preco: { centavos: 15000, aPartirDe: false },
    });

    assert.deepEqual(payloadDoItem({ ...valoresDoItem(atual), preco: '', descricao: '' }, atual), {
      descricao: null,
      preco: null,
    });
  });
});

describe('exibição e cache', () => {
  test('texto do preço', () => {
    assert.match(textoDoPreco({ centavos: 15000, aPartirDe: false }), /^R\$\s150,00$/);
    assert.match(textoDoPreco({ centavos: 15000, aPartirDe: true }), /^a partir de R\$\s150,00$/);
    assert.equal(textoDoPreco(null), 'Sob consulta');
  });

  test('adicionar, substituir e remover mantêm a ordem por nome', () => {
    const base = { itens: [item({ id: 'a', nome: 'Beta' })], truncado: false };
    const comNovo = adicionarItem(base, item({ id: 'b', nome: 'Alfa' }));

    assert.deepEqual(
      comNovo.itens.map((i) => i.id),
      ['b', 'a'],
    );

    const renomeado = substituirItem(comNovo, item({ id: 'b', nome: 'Zeta' }));

    assert.deepEqual(
      renomeado.itens.map((i) => i.id),
      ['a', 'b'],
    );

    assert.deepEqual(
      removerItem(renomeado, 'a').itens.map((i) => i.id),
      ['b'],
    );

    assert.equal(base.itens.length, 1);
  });
});
