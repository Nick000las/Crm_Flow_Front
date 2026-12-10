import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';

import { buscarPreferencias, salvarPreferencias } from '../api/preferencias.api.js';
import {
  aplicarMenuNoCache,
  CHAVE_MENU_GRUPOS_ABERTOS,
  CHAVE_MENU_RECOLHIDO,
  lerMenuLocal,
  mesclarComServidor,
  montarCorpoDoMenu,
  normalizarMenu,
  salvarMenuLocal,
} from './preferencias-menu.js';

const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
let armazenado;

beforeEach(() => {
  armazenado = new Map();

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (chave) => armazenado.get(chave) ?? null,
      setItem: (chave, valor) => armazenado.set(chave, String(valor)),
    },
  });
});

afterEach(() => {
  if (original) {
    Object.defineProperty(globalThis, 'localStorage', original);
  } else {
    delete globalThis.localStorage;
  }
});

describe('normalizarMenu', () => {
  it('devolve o padrão para lixo', () => {
    assert.deepEqual(normalizarMenu(null), { recolhido: false, gruposAbertos: [] });

    assert.deepEqual(normalizarMenu({ recolhido: 'sim', gruposAbertos: 'x' }), {
      recolhido: false,
      gruposAbertos: [],
    });
  });

  it('respeita os limites do back em gruposAbertos', () => {
    const muitos = Array.from({ length: 40 }, (_, i) => `g${i}`);
    const menu = normalizarMenu({
      recolhido: true,
      gruposAbertos: ['', 'a'.repeat(41), 7, 'ok', 'ok', ...muitos],
    });

    assert.equal(menu.recolhido, true);
    assert.equal(menu.gruposAbertos.length, 30);
    assert.equal(menu.gruposAbertos[0], 'ok');
  });
});

describe('estado inicial local', () => {
  it('lê o cache local sem servidor', () => {
    armazenado.set(CHAVE_MENU_RECOLHIDO, 'true');
    armazenado.set(CHAVE_MENU_GRUPOS_ABERTOS, '["crm"]');

    assert.deepEqual(lerMenuLocal(), { recolhido: true, gruposAbertos: ['crm'] });
  });

  it('sem nada salvo, usa o padrão', () => {
    assert.deepEqual(lerMenuLocal(), { recolhido: false, gruposAbertos: [] });
  });
});

describe('mesclarComServidor', () => {
  const local = { recolhido: true, gruposAbertos: ['a'] };

  it('o servidor vence o local', () => {
    const resposta = { menu: { recolhido: false, gruposAbertos: ['b'] } };

    assert.deepEqual(mesclarComServidor(local, resposta), {
      recolhido: false,
      gruposAbertos: ['b'],
    });
  });

  it('resposta ausente ou inesperada mantém o local', () => {
    assert.equal(mesclarComServidor(local, null), local);
    assert.equal(mesclarComServidor(local, { menu: {} }), local);
  });
});

describe('montarCorpoDoMenu', () => {
  it('envia só o que mudou', () => {
    assert.deepEqual(montarCorpoDoMenu({ recolhido: true }), { menu: { recolhido: true } });

    assert.deepEqual(montarCorpoDoMenu({ gruposAbertos: ['x', 'x'] }), {
      menu: { gruposAbertos: ['x'] },
    });
  });

  it('sem campo válido não há corpo', () => {
    assert.equal(montarCorpoDoMenu({}), null);
    assert.equal(montarCorpoDoMenu({ recolhido: 'x' }), null);
  });
});

describe('aplicarMenuNoCache', () => {
  it('mescla o parcial sem perder o resto', () => {
    const cache = { menu: { recolhido: false, gruposAbertos: ['a'] } };

    assert.deepEqual(aplicarMenuNoCache(cache, { recolhido: true }).menu, {
      recolhido: true,
      gruposAbertos: ['a'],
    });
  });
});

describe('API de preferências', () => {
  it('GET e PUT usam a rota certa', async () => {
    const chamadas = [];
    const authApi = {
      get: async (caminho, opcoes) => chamadas.push(['get', caminho, opcoes]),
      put: async (caminho, corpo) => chamadas.push(['put', caminho, corpo]),
    };

    await buscarPreferencias(authApi, { signal: 's' });
    await salvarPreferencias(authApi, { menu: { recolhido: true } });

    assert.deepEqual(chamadas, [
      ['get', '/auth/preferencias', { signal: 's' }],
      ['put', '/auth/preferencias', { menu: { recolhido: true } }],
    ]);
  });
});

describe('falha de rede', () => {
  it('o localStorage mantém a escolha mesmo se o PUT falhar', async () => {
    const authApi = {
      put: async () => {
        throw new TypeError('Failed to fetch');
      },
    };

    salvarMenuLocal({ recolhido: true });

    await assert.rejects(salvarPreferencias(authApi, { menu: { recolhido: true } }));
    assert.equal(lerMenuLocal().recolhido, true);
  });

  it('o GET falhar mantém o estado local', async () => {
    salvarMenuLocal({ recolhido: true });

    const authApi = {
      get: async () => {
        throw new TypeError('Failed to fetch');
      },
    };

    await assert.rejects(buscarPreferencias(authApi));
    assert.deepEqual(mesclarComServidor(lerMenuLocal(), undefined), lerMenuLocal());
    assert.equal(lerMenuLocal().recolhido, true);
  });

  it('resposta do servidor atualiza o cache local', () => {
    salvarMenuLocal({ recolhido: true });

    salvarMenuLocal(
      mesclarComServidor(lerMenuLocal(), { menu: { recolhido: false, gruposAbertos: [] } }),
    );

    assert.equal(lerMenuLocal().recolhido, false);
  });
});
