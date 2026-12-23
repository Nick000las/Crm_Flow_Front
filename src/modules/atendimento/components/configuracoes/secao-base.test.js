import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';

import { act, createElement as h } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

import { ATENDIMENTO_FEATURES } from '../../constants.js';

let dom;
let server;
let createRoot;
let root;
let container;
let AuthContext;
let ApiError;
let SecaoBase;
const originalGlobals = new Map();

const USUARIO_GESTOR = {
  id: 'u-1',
  role: 'DONO',
  modulosAtivos: ['atendimento'],
  featuresAtivas: [ATENDIMENTO_FEATURES.IA],
};

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost/atendimento/configuracoes/base',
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

  // jsdom não implementa <dialog> modal; o ConfirmationDialog usa showModal/close.
  dom.window.HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '');
  };

  dom.window.HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open');
  };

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

  ({ SecaoBase } = await server.ssrLoadModule(
    '/src/modules/atendimento/components/configuracoes/secao-base.jsx',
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

async function esperar(condicao, limiteMs = 1000) {
  const fim = Date.now() + limiteMs;

  while (!condicao() && Date.now() < fim) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  }
}

async function montarSecao(authApi, user = USUARIO_GESTOR) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false, gcTime: 0 },
    },
  });

  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  await act(async () => {
    root.render(
      h(
        QueryClientProvider,
        { client: queryClient },
        h(
          AuthContext.Provider,
          { value: { user, authApi, recarregarUsuario: async () => {} } },
          h(SecaoBase),
        ),
      ),
    );
  });

  return container;
}

const LIMITES = {
  FAQ_ITENS: 100,
  FAQ_PERGUNTA: 300,
  FAQ_RESPOSTA: 1500,
  DADOS_FIXOS_ITENS: 30,
  DADOS_FIXOS_ROTULO: 60,
  DADOS_FIXOS_VALOR: 500,
};

/** API em memória no formato do back: GET devolve a base; POST, PUT e DELETE mexem nela. */
function criarApiFalsa(inicial) {
  const base = { faq: [], dadosFixos: [], limites: LIMITES, ...inicial };
  const chamadas = [];
  let proximo = 0;
  const lista = (caminho) => (caminho.includes('/faq') ? base.faq : base.dadosFixos);

  return {
    base,
    chamadas,
    get: async () => structuredClone(base),
    post: async (caminho, corpo) => {
      chamadas.push(['POST', caminho, corpo]);
      proximo += 1;

      const item = { id: `novo-${proximo}`, ...corpo };

      lista(caminho).push(item);

      return item;
    },
    put: async (caminho, corpo) => {
      chamadas.push(['PUT', caminho, corpo]);

      const id = caminho.split('/').at(-1);
      const item = lista(caminho).find((i) => i.id === id);

      Object.assign(item, corpo);

      return item;
    },
    delete: async (caminho) => {
      chamadas.push(['DELETE', caminho]);

      const id = caminho.split('/').at(-1);
      const itens = lista(caminho);

      itens.splice(
        itens.findIndex((i) => i.id === id),
        1,
      );

      return { id };
    },
  };
}

function digitar(elemento, valor) {
  const proto = Object.getPrototypeOf(elemento);

  Object.getOwnPropertyDescriptor(proto, 'value').set.call(elemento, valor);
  elemento.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
}

const porRotulo = (rotulo) =>
  [...document.querySelectorAll('label')].find((l) => l.textContent.trim() === rotulo);
const campo = (rotulo) => document.getElementById(porRotulo(rotulo).htmlFor);
const botao = (nome, raiz = document) =>
  [...raiz.querySelectorAll('button')].find((b) => b.textContent.trim() === nome);

async function clicar(elemento) {
  await act(async () => {
    elemento.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
  });
}

async function abrirMenu(nomeAcoes) {
  const gatilho = document.querySelector(`[aria-label="${nomeAcoes}"]`);

  await act(async () => {
    gatilho.dispatchEvent(new dom.window.MouseEvent('mousedown', { bubbles: true }));
    gatilho.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
  });

  await esperar(() => document.querySelector('[role="menuitem"]'));
}

const itemDoMenu = (nome) =>
  [...document.querySelectorAll('[role="menuitem"]')].find((i) => i.textContent.trim() === nome);

test('base vazia mostra os dois estados vazios com o botão de criar', async () => {
  const view = await montarSecao(criarApiFalsa());

  await esperar(() => /Nenhuma pergunta cadastrada/.test(view.textContent));

  assert.match(view.textContent, /Nenhuma pergunta cadastrada/);
  assert.match(view.textContent, /Nenhuma informação cadastrada/);
});

test('carregando: mostra o esqueleto até a base chegar', async () => {
  let liberar;
  const pendente = new Promise((resolve) => {
    liberar = resolve;
  });
  const api = criarApiFalsa();
  const view = await montarSecao({ ...api, get: () => pendente });

  assert.doesNotMatch(view.textContent, /Nenhuma pergunta cadastrada/);

  await act(async () => liberar(structuredClone(api.base)));
  await esperar(() => /Nenhuma pergunta cadastrada/.test(view.textContent));

  assert.match(view.textContent, /Nenhuma pergunta cadastrada/);
});

test('erro da consulta aparece no alerta', async () => {
  const view = await montarSecao({
    get: async () => {
      throw new ApiError('Serviço indisponível', { status: 503 });
    },
  });

  await esperar(() => /Serviço indisponível/.test(view.textContent));

  assert.match(view.textContent, /Serviço indisponível/);
});

test('CRUD da FAQ: criar, editar e excluir pelo menu', async () => {
  const api = criarApiFalsa();
  const view = await montarSecao(api);

  await esperar(() => botao('Nova pergunta', view));

  await clicar(botao('Nova pergunta', view));
  await esperar(() => porRotulo('Pergunta'));

  // Validação no cliente: vazio não chama a API.
  await clicar(botao('Salvar', document));
  assert.equal(api.chamadas.length, 0);
  assert.match(document.body.textContent, /Informe pergunta\./);

  await act(async () => {
    digitar(campo('Pergunta'), 'Aceita pix?');
    digitar(campo('Resposta'), 'Sim, sem taxa.');
  });

  await clicar(botao('Salvar', document));
  await esperar(() => /Aceita pix\?/.test(view.textContent));

  assert.deepEqual(api.chamadas[0], [
    'POST',
    '/atendimento/conhecimento/faq',
    { pergunta: 'Aceita pix?', resposta: 'Sim, sem taxa.', ativo: true },
  ]);

  assert.match(view.textContent, /Sim, sem taxa\./);

  await abrirMenu('Ações da pergunta Aceita pix?');
  await clicar(itemDoMenu('Editar'));
  await esperar(() => porRotulo('Resposta'));

  await act(async () => digitar(campo('Resposta'), 'Sim, e cartão também.'));
  await clicar(botao('Salvar', document));
  await esperar(() => /e cartão também/.test(view.textContent));

  assert.deepEqual(api.chamadas[1], [
    'PUT',
    '/atendimento/conhecimento/faq/novo-1',
    { pergunta: 'Aceita pix?', resposta: 'Sim, e cartão também.', ativo: true },
  ]);

  await abrirMenu('Ações da pergunta Aceita pix?');
  await clicar(itemDoMenu('Excluir'));
  await esperar(() => botao('Excluir pergunta', document));
  assert.equal(api.chamadas.length, 2, 'abrir a confirmação não exclui');

  await clicar(botao('Excluir pergunta', document));
  await esperar(() => /Nenhuma pergunta cadastrada/.test(view.textContent));

  assert.deepEqual(api.chamadas[2], ['DELETE', '/atendimento/conhecimento/faq/novo-1']);
});

test('dados fixos: criar envia rótulo e valor, sem `ativo`', async () => {
  const api = criarApiFalsa();
  const view = await montarSecao(api);

  await esperar(() => botao('Nova informação', view));
  await clicar(botao('Nova informação', view));
  await esperar(() => porRotulo('Nome'));

  await act(async () => {
    digitar(campo('Nome'), 'Endereço');
    digitar(campo('Informação'), 'Rua A, 10');
  });

  await clicar(botao('Salvar', document));
  await esperar(() => /Rua A, 10/.test(view.textContent));

  assert.deepEqual(api.chamadas[0], [
    'POST',
    '/atendimento/conhecimento/dados-fixos',
    { rotulo: 'Endereço', valor: 'Rua A, 10' },
  ]);
});

test('erro do back em um campo aparece no campo e o diálogo continua aberto', async () => {
  const api = criarApiFalsa();

  api.post = async () => {
    throw new ApiError('Inválido', {
      status: 400,
      fields: { resposta: ['Resposta longa demais'] },
    });
  };

  const view = await montarSecao(api);

  await esperar(() => botao('Nova pergunta', view));
  await clicar(botao('Nova pergunta', view));
  await esperar(() => porRotulo('Pergunta'));

  await act(async () => {
    digitar(campo('Pergunta'), 'P');
    digitar(campo('Resposta'), 'R');
  });

  await clicar(botao('Salvar', document));
  await esperar(() => /Resposta longa demais/.test(document.body.textContent));

  assert.match(document.body.textContent, /Resposta longa demais/);
});

test('FAQ inativa leva o selo "Inativa"', async () => {
  const view = await montarSecao(
    criarApiFalsa({ faq: [{ id: 'f1', pergunta: 'P', resposta: 'R', ativo: false }] }),
  );

  await esperar(() => /Inativa/.test(view.textContent));

  assert.match(view.textContent, /Inativa/);
});
