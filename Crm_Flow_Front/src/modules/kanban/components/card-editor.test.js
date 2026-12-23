import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';

import { act, createElement as h, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

let dom;
let server;
let createRoot;
let root;
let container;
let AuthContext;
let CardEditor;
let CardVinculo;
let CardExtensions;
let BoardFilters;
const originalGlobals = new Map();

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost/kanban?quadro=b-1',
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
    'localStorage',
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

  ({ AuthContext } = await server.ssrLoadModule('/src/hooks/useAuth.js'));
  ({ CardEditor } = await server.ssrLoadModule('/src/modules/kanban/components/card-editor.jsx'));
  ({ CardVinculo } = await server.ssrLoadModule('/src/modules/kanban/components/card-vinculo.jsx'));

  ({ CardExtensions } = await server.ssrLoadModule(
    '/src/modules/kanban/components/card-extensions.jsx',
  ));

  ({ BoardFilters } = await server.ssrLoadModule(
    '/src/modules/kanban/components/board-filters.jsx',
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

test('CardEditor atualiza Seguir/Seguindo pela prop card sem marcar rascunho nem perder título editado', async () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });

  function Host() {
    const [card, setCard] = useState({
      id: 'c-1',
      colunaId: 'col-1',
      titulo: 'Card inicial',
      updatedAt: '2026-01-01T10:00:00.000Z',
      dadosExtras: { seguidores: [] },
    });

    const sessao = {
      user: { id: 'u-1', role: 'DONO' },
      authApi: { get: async () => ({ itens: [] }) },
    };

    return h(
      QueryClientProvider,
      { client: queryClient },
      h(
        AuthContext.Provider,
        { value: sessao },
        h(CardEditor, {
          card,
          latestCard: card,
          columnName: 'A fazer',
          columns: [{ id: 'col-1', nome: 'A fazer' }],
          cards: [card],
          members: [],
          comments: [],
          user: { id: 'u-1', role: 'DONO' },
          authApi: { get: async () => [] },
          canLink: true,
          onFollow: (seguindo) => {
            setCard((atual) => ({
              ...atual,
              updatedAt: '2026-01-01T10:01:00.000Z',
              dadosExtras: { ...atual.dadosExtras, seguidores: seguindo ? ['u-1'] : [] },
            }));
          },
          onSave: () => {},
          onClose: () => {},
          onReload: () => {},
          onDelete: () => {},
          onComment: () => {},
          onDeleteComment: () => {},
          onChangeLink: () => {},
        }),
      ),
    );
  }

  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  await act(async () => {
    root.render(h(Host));
  });

  const botaoPorTexto = (texto) =>
    Array.from(document.querySelectorAll('button')).find((el) => el.textContent.trim() === texto);

  assert.ok(botaoPorTexto('Seguir'));
  assert.match(document.body.textContent, /Nenhuma alteração pendente/);

  await act(async () => {
    botaoPorTexto('Seguir').click();
  });

  assert.ok(botaoPorTexto('Seguindo'));
  assert.match(document.body.textContent, /Nenhuma alteração pendente/);
});

test('CardVinculo exibe salvamento automático e exige confirmação antes de remover vínculo', async () => {
  let desvinculado = 0;

  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  await act(async () => {
    root.render(
      h(CardVinculo, {
        vinculo: {
          titulo: 'Maria Souza',
          subtitulo: 'maria@exemplo.com',
          rotaFicha: '/crm/leads/1',
        },
        canLink: true,
        disabled: false,
        onLink: () => {},
        onUnlink: () => {
          desvinculado += 1;
        },
      }),
    );
  });

  assert.match(container.textContent, /Salvo automaticamente/);

  const botaoRemover = Array.from(container.querySelectorAll('button')).find((el) =>
    el.textContent.includes('Remover vínculo'),
  );

  await act(async () => {
    botaoRemover.click();
  });

  assert.equal(desvinculado, 0);
  assert.match(document.body.textContent, /Remover vínculo com esta pessoa\?/);
  assert.match(document.body.textContent, /Maria Souza/);

  await act(async () => {
    const form = document.querySelector('dialog form');

    form.dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  });

  assert.equal(desvinculado, 1);
});

test('CardExtensions oculta campo legado de UUID quando hideLegacyLead está ativo', async () => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  await act(async () => {
    root.render(
      h(CardExtensions, {
        details: { links: [], anexos: [], automacoes: [] },
        onChange: () => {},
        columns: [],
        members: [],
        authApi: { get: async () => ({}) },
        hideLegacyLead: true,
        onDraftChange: () => {},
      }),
    );
  });

  assert.equal(container.querySelector('#kb-lead'), null);
  assert.doesNotMatch(container.textContent, /Lead do CRM \(ID\)/);
});

test('BoardFilters mostra a contagem filtrada e abre "Mais filtros" para filtros fora dos atalhos', async () => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  await act(async () => {
    root.render(
      h(BoardFilters, {
        value: { query: 'urgente', priority: 'baixa', due: '', assignee: '' },
        onChange: () => {},
        members: [],
        userId: 'u-1',
        boardId: 'b-1',
        total: 10,
        visible: 2,
      }),
    );
  });

  assert.match(container.textContent, /2 de 10 cards/);
  assert.match(container.textContent, /Mais filtros \(1\)/);
  assert.ok(container.querySelector('[aria-label="Filtrar por prioridade"]'));
});
