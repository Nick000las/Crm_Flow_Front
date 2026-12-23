import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';

import { act, createElement as h } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

import { ATENDIMENTO_FEATURES } from '../constants.js';

let dom;
let server;
let createRoot;
let root;
let container;
let AuthContext;
let ApiError;
let CanaisPage;
const originalGlobals = new Map();

const USUARIO_GESTOR = {
  id: 'u-1',
  role: 'DONO',
  modulosAtivos: ['atendimento'],
  featuresAtivas: [ATENDIMENTO_FEATURES.CANAL_WHATSAPP],
};

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost/atendimento/canais',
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

  for (const name of [
    'window',
    'document',
    'navigator',
    'HTMLElement',
    'HTMLInputElement',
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

  ({ AuthContext } = await server.ssrLoadModule('/src/hooks/useAuth.js'));
  ({ ApiError } = await server.ssrLoadModule('/src/services/api-error.js'));

  ({ default: CanaisPage } = await server.ssrLoadModule(
    '/src/modules/atendimento/pages/canais-page.jsx',
  ));
});

async function montarPagina({ get, user = USUARIO_GESTOR }) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });

  const sessao = {
    user,
    authApi: { get },
    recarregarUsuario: async () => {},
  };

  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  await act(async () => {
    root.render(
      h(
        QueryClientProvider,
        { client: queryClient },
        h(AuthContext.Provider, { value: sessao }, h(CanaisPage)),
      ),
    );
  });

  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  return { container, queryClient };
}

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

async function esperar(condicao, limiteMs = 1000) {
  const fim = Date.now() + limiteMs;

  while (!condicao() && Date.now() < fim) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  }
}

test('não quebra enquanto a lista de canais ainda está carregando', async () => {
  let resolver;
  const pendente = new Promise((resolve) => {
    resolver = resolve;
  });

  const { container: view } = await montarPagina({
    get: () => pendente,
  });

  assert.match(view.textContent, /Números de WhatsApp/);

  await act(async () => {
    resolver([]);
    await pendente;
  });

  await esperar(() => /Nenhum número conectado/.test(view.textContent));

  assert.match(view.textContent, /Nenhum número conectado/);
});

test('exibe a tabela quando há canais cadastrados', async () => {
  const { container: view } = await montarPagina({
    get: async () => [
      {
        id: 'c-1',
        tipo: 'whatsapp',
        nome: 'Comercial Principal',
        numeroExibicao: '+55 11 99999-0000',
        phoneNumberId: '123456789',
        wabaId: '987654321',
        estado: 'ativo',
        tokenConfigurado: true,
        criadoEm: '2026-01-01T00:00:00Z',
        atualizadoEm: '2026-01-01T00:00:00Z',
      },
      {
        id: 'c-2',
        tipo: 'whatsapp',
        nome: 'Suporte',
        numeroExibicao: null,
        phoneNumberId: '999888777',
        wabaId: null,
        estado: 'erro',
        tokenConfigurado: false,
        criadoEm: '2026-01-02T00:00:00Z',
        atualizadoEm: '2026-01-02T00:00:00Z',
      },
    ],
  });

  await esperar(() => /Comercial Principal/.test(view.textContent));

  assert.match(view.textContent, /Comercial Principal/);
  // O ID da Meta fica na edição; na tabela só o aviso de quem está sem token.
  assert.doesNotMatch(view.textContent, /123456789/);
  assert.match(view.textContent, /Falta o token/);
  assert.match(view.textContent, /Ativo/);
  assert.match(view.textContent, /Suporte/);
  assert.match(view.textContent, /Erro/);
});

test('exibe AcessoIndisponivel quando o backend retorna MODULE_NOT_ENABLED', async () => {
  const { container: view } = await montarPagina({
    get: async () => {
      throw new ApiError('Módulo não contratado', {
        status: 403,
        code: 'MODULE_NOT_ENABLED',
      });
    },
  });

  await esperar(() => /Módulo não contratado/.test(view.textContent));

  assert.match(view.textContent, /Módulo não contratado/);
});

test('exibe ApiErrorAlert quando a consulta falha com erro genérico', async () => {
  const { container: view } = await montarPagina({
    get: async () => {
      throw new ApiError('Serviço indisponível', { status: 503 });
    },
  });

  await esperar(() => /Serviço indisponível/.test(view.textContent));

  assert.match(view.textContent, /Serviço indisponível/);
});
