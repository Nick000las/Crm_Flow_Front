import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { inboxKeys } from '../query-keys.js';
import { criarMemoriaDeAvisos, queriesDoAviso } from './tempo-real.js';

const ID = 'c1';

describe('queriesDoAviso', () => {
  it('mensagem: lista, mensagens e cabeçalho (a janela reabre)', () => {
    assert.deepEqual(queriesDoAviso({ tipo: 'mensagem', conversaId: ID }), [
      inboxKeys.listas(),
      inboxKeys.mensagens(ID),
      inboxKeys.cabecalho(ID),
    ]);
  });

  it('status: lista e mensagens (os tiques)', () => {
    assert.deepEqual(queriesDoAviso({ tipo: 'status', conversaId: ID }), [
      inboxKeys.listas(),
      inboxKeys.mensagens(ID),
    ]);
  });

  it('rascunho: lista e a query reservada ao painel do rascunho', () => {
    assert.deepEqual(queriesDoAviso({ tipo: 'rascunho', conversaId: ID }), [
      inboxKeys.listas(),
      inboxKeys.rascunho(ID),
    ]);
  });

  it('conversa, transbordo, atribuição e tipo novo: a conversa inteira', () => {
    for (const tipo of ['conversa', 'transbordo', 'atribuicao', 'tipo_futuro']) {
      assert.deepEqual(queriesDoAviso({ tipo, conversaId: ID }), [
        inboxKeys.listas(),
        inboxKeys.conversa(ID),
      ]);
    }
  });

  it('aviso com código não relê nada (é só um recado na tela)', () => {
    assert.deepEqual(queriesDoAviso({ tipo: 'aviso', conversaId: ID }), []);
  });

  it('as chaves da conversa ficam sob o prefixo do inbox', () => {
    const prefixo = inboxKeys.all();

    for (const chave of [inboxKeys.mensagens(ID), inboxKeys.cabecalho(ID), inboxKeys.listas()]) {
      assert.deepEqual(chave.slice(0, prefixo.length), prefixo);
    }

    assert.deepEqual(inboxKeys.mensagens(ID).slice(0, 4), inboxKeys.conversa(ID));
  });
});

describe('criarMemoriaDeAvisos', () => {
  it('descarta o aviso repetido e esquece o mais antigo passado o limite', () => {
    const memoria = criarMemoriaDeAvisos(2);

    assert.equal(memoria.ehNovo('a'), true);
    assert.equal(memoria.ehNovo('a'), false);
    assert.equal(memoria.ehNovo('b'), true);
    assert.equal(memoria.ehNovo('c'), true);
    assert.equal(memoria.ehNovo('a'), true);
    assert.equal(memoria.ehNovo('c'), false);
  });

  it('aviso sem id passa sempre', () => {
    const memoria = criarMemoriaDeAvisos(2);

    assert.equal(memoria.ehNovo(undefined), true);
    assert.equal(memoria.ehNovo(undefined), true);
  });
});
