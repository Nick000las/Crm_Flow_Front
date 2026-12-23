/**
 * @file Testa as regras das promessas proibidas: repetidas, limites, HTML e erro do back.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  erroDasPromessas,
  mesmasPromessas,
  normalizarPromessa,
  validarPromessa,
} from './promessas.js';

const LIMITES = { itens: 3, caracteresMin: 3, caracteresMax: 10 };

describe('validarPromessa', () => {
  it('aceita um termo novo dentro dos limites', () => {
    assert.equal(validarPromessa('  brinde  ', ['frete'], LIMITES), null);
  });

  it('recusa curto, longo e HTML', () => {
    const tamanho = 'Cada promessa tem de 3 a 10 caracteres.';

    assert.equal(validarPromessa(' ab ', [], LIMITES), tamanho);
    assert.equal(validarPromessa('x'.repeat(11), [], LIMITES), tamanho);
    assert.equal(validarPromessa('<b>oi</b>', [], LIMITES), 'Use só texto numa linha, sem HTML.');
  });

  it('recusa repetido sem diferenciar caixa e acento', () => {
    assert.equal(normalizarPromessa(' Grátis  JÁ '), 'gratis ja');
    assert.equal(validarPromessa('GRATIS', ['grátis'], LIMITES), '“GRATIS” já está na lista.');
  });

  it('recusa acima do máximo de itens', () => {
    assert.equal(
      validarPromessa('mais um', ['aaa', 'bbb', 'ccc'], LIMITES),
      'Cadastre até 3 promessas.',
    );
  });
});

describe('lista e erro do back', () => {
  it('compara a lista item a item', () => {
    assert.equal(mesmasPromessas(['a'], ['a']), true);
    assert.equal(mesmasPromessas(['a'], ['a', 'b']), false);
    assert.equal(mesmasPromessas(['a'], ['b']), false);
  });

  it('lê o erro da lista ou de um item', () => {
    assert.equal(erroDasPromessas({ fields: { promessas: ['repetida'] } }), 'repetida');
    assert.equal(erroDasPromessas({ fields: { 'promessas.1': ['curta'] } }), 'curta');
    assert.equal(erroDasPromessas({ fields: {} }), null);
    assert.equal(erroDasPromessas(null), null);
  });
});
