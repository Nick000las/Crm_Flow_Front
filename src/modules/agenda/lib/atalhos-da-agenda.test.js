import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { acaoDoAtalho } from './atalhos-da-agenda.js';

describe('atalhos da agenda', () => {
  it('cada tecla simples tem sua ação, em maiúscula ou minúscula', () => {
    assert.equal(acaoDoAtalho({ key: 't' }), 'hoje');
    assert.equal(acaoDoAtalho({ key: 'J' }), 'proximo');
    assert.equal(acaoDoAtalho({ key: 'k' }), 'anterior');
    assert.equal(acaoDoAtalho({ key: 'd' }), 'dia');
    assert.equal(acaoDoAtalho({ key: 'w' }), 'semana');
    assert.equal(acaoDoAtalho({ key: 'n' }), 'novo');
  });

  it('com modificador, o atalho é do navegador ou do shell', () => {
    assert.equal(acaoDoAtalho({ key: 'n', ctrlKey: true }), null);
    assert.equal(acaoDoAtalho({ key: 'k', metaKey: true }), null);
    assert.equal(acaoDoAtalho({ key: 't', altKey: true }), null);
  });

  it('as teclas do shell ficam com ele', () => {
    for (const key of ['[', '?', '/', 'g']) {
      assert.equal(acaoDoAtalho({ key }), null, key);
    }
  });
});
