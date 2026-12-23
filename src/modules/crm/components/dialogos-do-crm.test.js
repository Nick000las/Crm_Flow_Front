import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, afterEach, before, test } from 'node:test';

import { act, createElement as h } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { JSDOM } from 'jsdom';
import { MemoryRouter } from 'react-router-dom';
import { createServer } from 'vite';

let dom;
let server;
let createRoot;
let root;
let container;
let AuthContext;
let cacheDir;
let NovoCardDialog;
let AbaAtividades;
let RegraDialog;
const originalGlobals = new Map();

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost/crm',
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

  // O jsdom não tem PointerEvent, e o Checkbox do Base UI o dispara no clique.
  dom.window.PointerEvent ??= dom.window.MouseEvent;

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

  // Cache próprio: o do projeto pode estar em uso pelo `pnpm dev`.
  cacheDir = await mkdtemp(join(tmpdir(), 'crm-dialogos-'));

  server = await createServer({
    cacheDir,
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, watch: { ignored: ['**'] } },
    appType: 'custom',
  });

  ({ AuthContext } = await server.ssrLoadModule('/src/hooks/useAuth.js'));

  ({ NovoCardDialog } = await server.ssrLoadModule(
    '/src/modules/crm/components/quadro/novo-card-dialog.jsx',
  ));

  ({ AbaAtividades } = await server.ssrLoadModule(
    '/src/modules/crm/components/atividades/aba-atividades.jsx',
  ));

  ({ RegraDialog } = await server.ssrLoadModule(
    '/src/modules/crm/components/config-regras/regra-dialog.jsx',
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

  if (cacheDir) {
    await rm(cacheDir, { recursive: true, force: true });
  }

  for (const [name, descriptor] of originalGlobals) {
    if (descriptor) {
      Object.defineProperty(globalThis, name, descriptor);
    } else {
      delete globalThis[name];
    }
  }
});

async function montar(elemento, authApi) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  const auth = { authApi, user: { userId: 'u-1', role: 'DONO', featuresAtivas: [] } };

  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  await act(async () => {
    root.render(
      h(
        MemoryRouter,
        null,
        h(AuthContext.Provider, { value: auth }, h(QueryClientProvider, { client }, elemento)),
      ),
    );
  });
}

async function esperar(condicao, descricao) {
  for (let tentativa = 0; tentativa < 100; tentativa += 1) {
    if (condicao()) {
      return;
    }

    await act(async () => new Promise((resolver) => setTimeout(resolver, 10)));
  }

  assert.fail(`Não aconteceu: ${descricao}`);
}

const botao = (texto) =>
  [...document.querySelectorAll('button')].find((item) => item.textContent.includes(texto));

async function clicar(elemento) {
  await act(async () => elemento.click());
}

async function digitar(id, valor) {
  const input = document.getElementById(id);
  const { set } = Object.getOwnPropertyDescriptor(dom.window.HTMLInputElement.prototype, 'value');

  await act(async () => {
    set.call(input, valor);
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
  });
}

async function enviar() {
  await act(async () => {
    document
      .querySelector('form')
      .dispatchEvent(new dom.window.Event('submit', { bubbles: true, cancelable: true }));
  });
}

const NEGOCIO_VAZIO = Object.freeze({
  id: 'n-1',
  leadId: 'l-1',
  pipelineId: 'p-1',
  origemId: null,
  titulo: null,
  status: 'entrada',
  categoria: 'aberto',
  valor: null,
  probabilidadeFechamento: null,
  dataPrevistaFechamento: null,
  responsavelId: null,
  arquivadaEm: null,
  atualizadaEm: '2026-01-01T10:00:00.000Z',
});

/** Back de mentira: a 1ª gravação dos dados e a 1ª mudança de etapa falham como pedido. */
function backDoQuadro({ falharDados = false, falharEtapa = false }) {
  const chamadas = [];
  let negocio = { ...NEGOCIO_VAZIO };
  let versao = 0;
  const gravar = (mudancas) => {
    versao += 1;
    negocio = { ...negocio, ...mudancas, atualizadaEm: `2026-01-01T10:0${versao}:00.000Z` };

    return { ...negocio };
  };

  return {
    chamadas,
    negocio: () => negocio,
    api: {
      get: async (url) => {
        if (url.includes('/leads/l-1/oportunidades')) {
          return [{ ...negocio }];
        }

        return [];
      },
      post: async (url, corpo) => {
        if (url === '/crm/leads/search') {
          return {
            itens: [
              { id: 'l-1', nome: 'Ana' },
              { id: 'l-2', nome: 'Bia' },
            ],
          };
        }

        chamadas.push(['POST', url, corpo]);

        return {};
      },
      put: async (url, { expectedUpdatedAt, ...mudancas }) => {
        chamadas.push(['PUT', url, mudancas]);
        assert.equal(expectedUpdatedAt, negocio.atualizadaEm);

        const gravado = gravar(mudancas);

        if (falharDados) {
          falharDados = false;

          throw new Error('sem resposta');
        }

        return gravado;
      },
      patch: async (url, { expectedUpdatedAt, ...mudancas }) => {
        chamadas.push(['PATCH', url, mudancas]);
        assert.equal(expectedUpdatedAt, negocio.atualizadaEm);

        if (falharEtapa) {
          falharEtapa = false;

          throw new Error('falhou');
        }

        return gravar(mudancas);
      },
    },
  };
}

async function abrirNovoCard(back, onSalvo) {
  await montar(
    h(NovoCardDialog, {
      coluna: { ref: 'proposta', nome: 'Proposta' },
      quadroRef: 'p-1',
      campos: [],
      onFechar: () => {},
      onSalvo,
    }),
    back.api,
  );

  await esperar(() => document.getElementById('quadro-busca-pessoa'), 'abrir o dialog');
  await digitar('quadro-busca-pessoa', 'an');
  await esperar(() => botao('Ana'), 'a busca mostrar os leads');
}

async function tentarPreencher(back, onSalvo) {
  await abrirNovoCard(back, onSalvo);
  await clicar(botao('Ana'));
  await esperar(() => botao('Preencher negócio'), 'achar o negócio sem dados');
  await digitar('oportunidade-titulo', 'Reforma');
  await enviar();
  await esperar(() => document.getElementById('quadro-novo-card-erro'), 'mostrar a falha');
}

for (const falha of ['falharEtapa', 'falharDados']) {
  test(`preencher negócio: depois de ${falha}, tentar de novo segue no mesmo negócio`, async () => {
    const back = backDoQuadro({ [falha]: true });
    const avisos = [];

    await tentarPreencher(back, (aviso) => avisos.push(aviso));
    await esperar(() => !document.querySelector('form [type=submit]').disabled, 'liberar o envio');
    await enviar();
    await esperar(() => avisos.length > 0, 'salvar na segunda tentativa');

    assert.deepEqual(avisos, ['Negócio preenchido.']);

    assert.deepEqual(
      back.chamadas.filter(([metodo]) => metodo === 'POST'),
      [],
    );

    assert.equal(back.negocio().status, 'proposta');
    assert.equal(back.negocio().titulo, 'Reforma');
  });
}

test('preencher negócio: trocar de lead depois da falha não leva o negócio do anterior', async () => {
  const back = backDoQuadro({ falharEtapa: true });
  const avisos = [];

  await tentarPreencher(back, (aviso) => avisos.push(aviso));
  await clicar(document.querySelector('[aria-label="Trocar lead selecionado"]'));
  await clicar(botao('Bia'));
  await esperar(() => botao('Criar negócio'), 'voltar a criar');
  await enviar();
  await esperar(() => avisos.length > 0, 'criar para o outro lead');

  assert.deepEqual(avisos, ['Negócio criado.']);
  assert.match(JSON.stringify(back.chamadas.at(-1)), /"POST".*"leadId":"l-2"/);
});

test('atividade manual com título "Agendamento: ..." continua em aberto', async () => {
  const atividade = {
    id: 'a-1',
    leadId: 'l-1',
    tipo: 'tarefa',
    titulo: 'Agendamento: confirmar com o cliente',
    notas: null,
    agendadaPara: null,
    concluidaEm: null,
    autor: null,
    criadoEm: '2026-01-01T10:00:00.000Z',
    atualizadoEm: '2026-01-01T10:00:00.000Z',
  };

  // `comAgendamentos` era o que ligava o filtro pelo título.
  await montar(h(AbaAtividades, { leadId: 'l-1', comAgendamentos: true }), {
    get: async (url) => (url.endsWith('/atividades') ? [atividade] : {}),
  });

  await esperar(() => !container.querySelector('[aria-busy="true"]'), 'carregar as atividades');

  assert.match(container.textContent, /Em aberto/);
  assert.match(container.textContent, /Agendamento: confirmar com o cliente/);
});

test('regra: a etapa final guardada continua na lista ao ser desmarcada', async () => {
  const opcao = (key, label, category) => ({ key, label, category, ativo: true });
  const status = {
    id: 'c-status',
    chave: 'status',
    label: 'Status',
    tipo: 'selecao',
    camada: 1,
    opcoesLista: [
      opcao('proposta', 'Proposta', 'aberto'),
      opcao('fechado', 'Fechado', 'ganho'),
      opcao('desistiu', 'Desistiu', 'perdido'),
    ],
  };
  const alvo = {
    id: 'c-valor',
    chave: 'valor_estimado',
    label: 'Valor',
    tipo: 'monetario',
    camada: 2,
  };
  const regra = {
    id: 'r-1',
    kind: 'required_from_status',
    ativo: true,
    sistema: false,
    alvo,
    condicao: { status: ['fechado'], categorias: [] },
    efeito: { obrigatorio: true },
  };

  await montar(
    h(RegraDialog, {
      open: true,
      onOpenChange: () => {},
      regra,
      campos: [status, alvo],
      onSalvo: () => {},
    }),
    {},
  );

  const rotulo = (texto) =>
    [...document.querySelectorAll('label')].find((item) => item.textContent.trim() === texto);
  const caixa = (texto) => rotulo(texto)?.querySelector('[role="checkbox"]');

  await esperar(() => caixa('Fechado'), 'abrir o dialog');
  assert.equal(caixa('Fechado').getAttribute('aria-checked'), 'true');
  await clicar(caixa('Fechado'));
  assert.equal(caixa('Fechado')?.getAttribute('aria-checked'), 'false');
  await clicar(caixa('Fechado'));
  assert.equal(caixa('Fechado')?.getAttribute('aria-checked'), 'true');
  assert.equal(rotulo('Desistiu'), undefined);
});
