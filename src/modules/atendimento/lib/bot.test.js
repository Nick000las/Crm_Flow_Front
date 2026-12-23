/**
 * @file Testa as regras puras da chave do bot: quem responde e a aplicação otimista.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { aplicarChaveDoCanal, aplicarChaveGeral, canalResponde } from './bot.js';

const CONFIG = Object.freeze({
  ligado: false,
  canais: [
    { id: 'c1', nome: 'Vendas', estado: 'ativo', ligado: true },
    { id: 'c2', nome: 'Suporte', estado: 'inativo', ligado: false },
  ],
});

describe('canalResponde', () => {
  it('só responde com o geral e o canal ligados', () => {
    assert.equal(canalResponde({ ligado: true }, { ligado: true }), true);
    assert.equal(canalResponde({ ligado: false }, { ligado: true }), false);
    assert.equal(canalResponde({ ligado: true }, { ligado: false }), false);
    assert.equal(canalResponde({ ligado: false }, { ligado: false }), false);
  });

  it('não quebra sem configuração ou sem canal', () => {
    assert.equal(canalResponde(undefined, { ligado: true }), false);
    assert.equal(canalResponde({ ligado: true }, null), false);
  });
});

describe('aplicarChaveGeral', () => {
  it('troca só o ligado geral, sem mexer nos canais nem na original', () => {
    const proxima = aplicarChaveGeral(CONFIG, true);

    assert.equal(proxima.ligado, true);
    assert.deepEqual(proxima.canais, CONFIG.canais);
    assert.equal(CONFIG.ligado, false);
  });

  it('sem configuração carregada, devolve o que veio', () => {
    assert.equal(aplicarChaveGeral(undefined, true), undefined);
  });
});

describe('aplicarChaveDoCanal', () => {
  it('troca só o canal informado', () => {
    const proxima = aplicarChaveDoCanal(CONFIG, 'c2', true);

    assert.deepEqual(proxima.canais, [
      { id: 'c1', nome: 'Vendas', estado: 'ativo', ligado: true },
      { id: 'c2', nome: 'Suporte', estado: 'inativo', ligado: true },
    ]);

    assert.equal(proxima.ligado, false);
    assert.equal(CONFIG.canais[1].ligado, false);
  });

  it('id desconhecido não altera nenhum canal', () => {
    const proxima = aplicarChaveDoCanal(CONFIG, 'nao-existe', true);

    assert.deepEqual(proxima.canais, CONFIG.canais);
  });

  it('sem configuração carregada, devolve o que veio', () => {
    assert.equal(aplicarChaveDoCanal(undefined, 'c1', false), undefined);
  });
});
