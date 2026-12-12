import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  atrasoDaRenovacao,
  CHAVE_ABA_DE_SUPORTE,
  expiracaoDoToken,
  impersonacaoDaAba,
  prepararAbaDeSuporte,
  urlDaAbaDeSuporte,
} from './aba-de-suporte.js';

function janela(pathname) {
  const dados = new Map();
  const historico = [];

  return {
    historico,
    location: { pathname },
    history: { replaceState: (_estado, _titulo, url) => historico.push(url) },
    sessionStorage: {
      getItem: (chave) => dados.get(chave) ?? null,
      setItem: (chave, valor) => dados.set(chave, valor),
      removeItem: (chave) => dados.delete(chave),
    },
  };
}

const ID = '5f0c2b6e-1d3a-4a8b-9c7d-0e1f2a3b4c5d';

test('a URL de entrada grava o id e vira /dashboard', () => {
  const win = janela(urlDaAbaDeSuporte(ID));

  assert.equal(prepararAbaDeSuporte(win), ID);
  assert.deepEqual(win.historico, ['/dashboard']);
  assert.equal(win.sessionStorage.getItem(CHAVE_ABA_DE_SUPORTE), ID);
});

test('aba comum não é de suporte; id inválido é ignorado', () => {
  assert.equal(prepararAbaDeSuporte(janela('/crm')), null);

  const win = janela('/sessao-suporte/%3Cscript%3E');

  assert.equal(prepararAbaDeSuporte(win), null);
  assert.deepEqual(win.historico, []);
  assert.equal(impersonacaoDaAba(janela('/')), null);
});

test('renovação pelo exp do JWT, 60 s antes', () => {
  const agora = Date.UTC(2027, 0, 10, 12, 0, 0);
  const exp = Math.floor(agora / 1000) + 15 * 60;
  const payload = btoa(JSON.stringify({ exp }))
    .replace(/=+$/, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  const token = `cabecalho.${payload}.assinatura`;

  assert.equal(expiracaoDoToken(token), exp * 1000);
  assert.equal(atrasoDaRenovacao(token, agora), 14 * 60_000);
  assert.equal(atrasoDaRenovacao('sem-jwt', agora), 12 * 60_000);
  assert.equal(expiracaoDoToken(null), null);
});
