import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  conversaVizinha,
  podeDispararAtalhoSimples,
  rotuloDoModificador,
  teclasDoAtalho,
  temModificadorPrincipal,
} from './atalhos.js';

const TECLA = Object.freeze({
  key: 'j',
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  repeat: false,
  defaultPrevented: false,
});

const com = (campos) => ({ ...TECLA, ...campos });

describe('atalhos do inbox', () => {
  it('mostra ⌘ no Mac e Ctrl no resto', () => {
    assert.equal(rotuloDoModificador(true), '⌘');
    assert.equal(rotuloDoModificador(false), 'Ctrl');
    assert.deepEqual(teclasDoAtalho(['Mod', 'E'], true), ['⌘', 'E']);
    assert.deepEqual(teclasDoAtalho(['Mod', 'E'], false), ['Ctrl', 'E']);
    assert.deepEqual(teclasDoAtalho(['J'], false), ['J']);
  });

  it('o modificador principal é ⌘ no Mac e Ctrl no Windows/Linux, nunca os dois', () => {
    assert.equal(temModificadorPrincipal(com({ metaKey: true }), true), true);
    assert.equal(temModificadorPrincipal(com({ ctrlKey: true }), false), true);

    // Ctrl+E no Mac é "fim da linha" do texto: não pode virar "focar resposta".
    assert.equal(temModificadorPrincipal(com({ ctrlKey: true }), true), false);
    assert.equal(temModificadorPrincipal(com({ metaKey: true }), false), false);

    assert.equal(temModificadorPrincipal(com({ metaKey: true, altKey: true }), true), false);
    assert.equal(temModificadorPrincipal(com({ metaKey: true, shiftKey: true }), true), false);
    assert.equal(temModificadorPrincipal(com({}), true), false);
  });

  it('pode disparar J/K: tecla simples, fora de campo e sem diálogo ou menu aberto', () => {
    assert.equal(
      podeDispararAtalhoSimples({
        event: com({}),
        alvoEditavel: false,
        sobreposicaoAberta: false,
      }),
      true,
    );
  });

  it('não dispara J/K dentro de campo de texto, com overlay aberto ou com modificador', () => {
    const livre = { alvoEditavel: false, sobreposicaoAberta: false };

    assert.equal(
      podeDispararAtalhoSimples({ event: com({}), alvoEditavel: true, sobreposicaoAberta: false }),
      false,
    );

    assert.equal(
      podeDispararAtalhoSimples({ event: com({}), alvoEditavel: false, sobreposicaoAberta: true }),
      false,
    );

    for (const campos of [
      { metaKey: true },
      { ctrlKey: true },
      { altKey: true },
      { shiftKey: true },
    ]) {
      assert.equal(podeDispararAtalhoSimples({ event: com(campos), ...livre }), false, campos);
    }
  });

  it('ignora tecla repetida, já tratada ou em composição de teclado (IME)', () => {
    const livre = { alvoEditavel: false, sobreposicaoAberta: false };

    assert.equal(podeDispararAtalhoSimples({ event: com({ repeat: true }), ...livre }), false);

    assert.equal(
      podeDispararAtalhoSimples({ event: com({ defaultPrevented: true }), ...livre }),
      false,
    );

    assert.equal(podeDispararAtalhoSimples({ event: com({ isComposing: true }), ...livre }), false);
    assert.equal(podeDispararAtalhoSimples({ event: com({ keyCode: 229 }), ...livre }), false);
  });

  it('J leva à próxima conversa e K à anterior, sem dar a volta no fim da lista', () => {
    const ids = ['a', 'b', 'c'];

    assert.equal(conversaVizinha(ids, 'a', 1), 'b');
    assert.equal(conversaVizinha(ids, 'b', -1), 'a');
    assert.equal(conversaVizinha(ids, 'c', 1), 'c');
    assert.equal(conversaVizinha(ids, 'a', -1), 'a');
  });

  it('sem conversa aberta, ou com uma que saiu da lista, a primeira é o alvo', () => {
    const ids = ['a', 'b'];

    assert.equal(conversaVizinha(ids, null, 1), 'a');
    assert.equal(conversaVizinha(ids, undefined, -1), 'a');
    assert.equal(conversaVizinha(ids, 'sumiu', 1), 'a');
    assert.equal(conversaVizinha([], 'a', 1), null);
  });
});
