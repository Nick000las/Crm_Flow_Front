import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CHAVE_DA_RECARGA, criarCarregador, recarregarPorVersaoNova } from './carregador.js';

function criarJanela({ onLine = true, armazenamento = new Map() } = {}) {
  const janela = {
    recargas: 0,
    navigator: { onLine },
    location: { reload: () => (janela.recargas += 1) },
    sessionStorage: {
      getItem: (chave) => armazenamento.get(chave) ?? null,
      setItem: (chave, valor) => armazenamento.set(chave, valor),
    },
  };

  return janela;
}

test('importa uma vez só e expõe o módulo depois de carregado', async () => {
  let pedidos = 0;
  const carregador = criarCarregador(async () => ({ default: (pedidos += 1) }));

  assert.equal(carregador.modulo, null);
  await Promise.all([carregador.carregar(), carregador.carregar()]);
  assert.equal(pedidos, 1);
  assert.deepEqual(carregador.modulo, { default: 1 });
});

test('a falha não fica guardada: a próxima tentativa pede de novo', async () => {
  let pedidos = 0;
  const carregador = criarCarregador(async () => {
    pedidos += 1;

    if (pedidos === 1) {
      throw new TypeError('Failed to fetch dynamically imported module');
    }

    return 'ok';
  });

  await assert.rejects(carregador.carregar());
  assert.equal(await carregador.carregar(), 'ok');
});

test('recarrega uma vez, e de novo só bem depois', () => {
  const janela = criarJanela();
  const agora = 1_000_000;

  assert.equal(recarregarPorVersaoNova({ janela, agora }), true);
  assert.equal(recarregarPorVersaoNova({ janela, agora: agora + 5000 }), false);
  assert.equal(janela.recargas, 1);
  assert.equal(janela.sessionStorage.getItem(CHAVE_DA_RECARGA), String(agora));
  assert.equal(recarregarPorVersaoNova({ janela, agora: agora + 3_600_000 }), true);
});

test('sem internet ou sem armazenamento, não recarrega', () => {
  const offline = criarJanela({ onLine: false });
  const semArmazenamento = criarJanela();

  semArmazenamento.sessionStorage.setItem = () => {
    throw new Error('bloqueado');
  };

  assert.equal(recarregarPorVersaoNova({ janela: offline }), false);
  assert.equal(recarregarPorVersaoNova({ janela: semArmazenamento }), false);
  assert.equal(offline.recargas + semArmazenamento.recargas, 0);
});
