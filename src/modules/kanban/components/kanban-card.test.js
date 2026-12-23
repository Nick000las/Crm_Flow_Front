import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';

import { act, createElement as h } from 'react';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

const GLOBAIS = [
  'window',
  'document',
  'navigator',
  'HTMLElement',
  'SVGElement',
  'Element',
  'Node',
  'getComputedStyle',
  'requestAnimationFrame',
  'cancelAnimationFrame',
];

const originais = new Map();
let dom;
let server;
let root;
let container;
let pecas;

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost',
    pretendToBeVisual: true,
  });

  dom.window.matchMedia = (media) => ({
    media,
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  });

  for (const nome of [...GLOBAIS, 'IS_REACT_ACT_ENVIRONMENT']) {
    originais.set(nome, Object.getOwnPropertyDescriptor(globalThis, nome));
  }

  for (const nome of GLOBAIS) {
    const valor = nome === 'window' ? dom.window : dom.window[nome];

    Object.defineProperty(globalThis, nome, {
      configurable: true,
      writable: true,
      value: nome.endsWith('AnimationFrame') ? valor.bind(dom.window) : valor,
    });
  }

  globalThis.IS_REACT_ACT_ENVIRONMENT = true;

  const { createRoot } = await import('react-dom/client');

  server = await createServer({
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, watch: { ignored: ['**'] } },
    appType: 'custom',
  });

  const modulos = await Promise.all(
    [
      '/src/modules/kanban/components/kanban-card.jsx',
      '/src/components/motion/lista-animada.jsx',
      '/src/components/motion/presenca.jsx',
    ].map((arquivo) => server.ssrLoadModule(arquivo)),
  );

  pecas = Object.assign({ createRoot }, ...modulos);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  root = null;
});

after(async () => {
  await server?.close();
  dom?.window.close();

  for (const [nome, descritor] of originais) {
    if (descritor) {
      Object.defineProperty(globalThis, nome, descritor);
    } else {
      delete globalThis[nome];
    }
  }
});

/** `colunas`: cards visíveis por coluna; `noQuadro`: todos os que continuam no quadro. */
async function render(colunas, noQuadro = Object.values(colunas).flat()) {
  const { CardsDoQuadro, createRoot, ListaAnimada, LugarDoCard, PresencaDeItens } = pecas;

  if (!root) {
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  }

  await act(async () =>
    root.render(
      h(
        CardsDoQuadro,
        { chaves: new Set(noQuadro) },
        Object.entries(colunas).map(([coluna, ids]) =>
          h(
            ListaAnimada,
            { key: coluna, id: coluna, as: 'div', ordem: ids, entrar: false },
            h(
              PresencaDeItens,
              null,
              ids.map((id) => h(LugarDoCard, { key: id, chave: id, 'data-item-animado': id }, id)),
            ),
          ),
        ),
      ),
    ),
  );
}

const esperar = (ms) =>
  act(async () => {
    await new Promise((resolver) => {
      setTimeout(resolver, ms);
    });
  });

const cards = (coluna) =>
  [...document.getElementById(coluna).children].map((item) =>
    item.hasAttribute('inert') ? `${item.textContent} (saindo)` : item.textContent,
  );

test('card que muda de coluna não deixa cópia na origem e pode voltar', async () => {
  await render({ a: ['1', '2'], b: ['3'] });
  await render({ a: ['2'], b: ['3', '1'] });

  assert.deepEqual(cards('a'), ['2']);
  assert.deepEqual(cards('b'), ['3', '1']);

  await render({ a: ['1', '2'], b: ['3'] });

  assert.deepEqual(cards('a'), ['1', '2']);
  assert.deepEqual(cards('b'), ['3']);

  await esperar(300);

  assert.deepEqual(cards('a'), ['1', '2']);
  assert.deepEqual(cards('b'), ['3']);
});

test('card arquivado esmaece sem receber clique e depois sai', async () => {
  await render({ a: ['1', '2'] });
  await render({ a: ['2'] });

  assert.deepEqual(cards('a'), ['1 (saindo)', '2']);

  await esperar(300);

  assert.deepEqual(cards('a'), ['2']);
});

test('card escondido pelo filtro some na hora e volta ao limpar', async () => {
  await render({ a: ['1', '2'] });
  await render({ a: ['2'] }, ['1', '2']);

  assert.deepEqual(cards('a'), ['2']);

  await render({ a: ['1', '2'] });

  assert.deepEqual(cards('a'), ['1', '2']);
});
