import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';

import { act, createElement as h, useState } from 'react';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

let dom;
let server;
let createRoot;
let root;
let container;
let RascunhoConfigProvider;
let useRascunhoConfig;
let useRegistrarRascunhoConfig;
const originalGlobals = new Map();

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost/crm/configuracoes/layout',
    pretendToBeVisual: true,
  });

  dom.window.matchMedia = () => ({
    matches: true,
    media: '',
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });

  if (dom.window.HTMLDialogElement) {
    dom.window.HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true;
    };

    dom.window.HTMLDialogElement.prototype.close = function close() {
      this.open = false;
    };
  }

  for (const name of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'HTMLInputElement',
    'HTMLDialogElement',
    'Node',
    'Element',
    'Event',
    'MouseEvent',
    'KeyboardEvent',
    'MutationObserver',
    'getComputedStyle',
    'CustomEvent',
    'FocusEvent',
    'ShadowRoot',
    'DocumentFragment',
    'requestAnimationFrame',
    'cancelAnimationFrame',
    'matchMedia',
  ]) {
    originalGlobals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));

    const value = name === 'window' ? dom.window : dom.window[name];

    Object.defineProperty(globalThis, name, {
      configurable: true,
      writable: true,
      value:
        typeof value === 'function' && (name.endsWith('AnimationFrame') || name === 'matchMedia')
          ? value.bind(dom.window)
          : value,
    });
  }

  originalGlobals.set(
    'IS_REACT_ACT_ENVIRONMENT',
    Object.getOwnPropertyDescriptor(globalThis, 'IS_REACT_ACT_ENVIRONMENT'),
  );

  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  ({ createRoot } = await import('react-dom/client'));

  server = await createServer({
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, watch: { ignored: ['**'] } },
    appType: 'custom',
  });

  ({ RascunhoConfigProvider } = await server.ssrLoadModule(
    '/src/modules/crm/components/rascunho-config-provider.jsx',
  ));

  ({ useRascunhoConfig, useRegistrarRascunhoConfig } = await server.ssrLoadModule(
    '/src/modules/crm/hooks/use-rascunho-config.js',
  ));
});

afterEach(async () => {
  if (root) {
    await act(async () => root.unmount());
    root = null;
    container.remove();
  }
});

after(async () => {
  await server?.close();
  dom?.window.close();

  for (const [name, descriptor] of originalGlobals) {
    if (descriptor) {
      Object.defineProperty(globalThis, name, descriptor);
    } else {
      delete globalThis[name];
    }
  }
});

test('RascunhoConfigProvider bloqueia troca com confirmação quando há rascunho e libera após confirmar', async () => {
  function Demo() {
    const [sujo, setSujo] = useState(false);
    const [aba, setAba] = useState('layout');
    const { confirmarDescarte } = useRascunhoConfig();

    useRegistrarRascunhoConfig(sujo);

    return h(
      'div',
      null,
      h('span', { 'data-testid': 'aba' }, aba),
      h('button', { type: 'button', onClick: () => setSujo(true) }, 'Editar rascunho'),
      h(
        'button',
        { type: 'button', onClick: () => confirmarDescarte(() => setAba('inatividade')) },
        'Trocar seção',
      ),
    );
  }

  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  await act(async () => {
    root.render(h(RascunhoConfigProvider, null, h(Demo)));
  });

  const botao = (texto) =>
    Array.from(document.querySelectorAll('button')).find((el) => el.textContent.trim() === texto);

  // Sem rascunho: troca imediatamente sem abrir confirmação.
  await act(async () => {
    botao('Editar rascunho').click();
  });

  await act(async () => {
    botao('Trocar seção').click();
  });

  assert.equal(container.querySelector('[data-testid="aba"]').textContent, 'layout');
  assert.match(document.body.textContent, /Descartar alterações não salvas\?/);

  // Cancelar mantém na seção atual.
  await act(async () => {
    botao('Continuar editando').click();
  });

  assert.equal(container.querySelector('[data-testid="aba"]').textContent, 'layout');

  // Confirmar descarta e conclui a troca.
  await act(async () => {
    botao('Trocar seção').click();
  });

  await act(async () => {
    const form = document.querySelector('dialog form');

    form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  });

  assert.equal(container.querySelector('[data-testid="aba"]').textContent, 'inatividade');
});
