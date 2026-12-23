import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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
let createRoot;
let root;
let container;
let reduzir = false;
let pecas;

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost',
    pretendToBeVisual: true,
  });

  // A animação de altura guarda e devolve a rolagem; o JSDOM não tem `scrollTo`.
  dom.window.scrollTo = () => {};

  dom.window.matchMedia = (media) => ({
    media,
    matches: reduzir,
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
  ({ createRoot } = await import('react-dom/client'));

  server = await createServer({
    logLevel: 'silent',
    server: { middlewareMode: true, hmr: false, watch: { ignored: ['**'] } },
    appType: 'custom',
  });

  const modulos = await Promise.all(
    [
      'presenca.jsx',
      'recolhivel.jsx',
      'lista-animada.jsx',
      'troca-de-tema.js',
      'use-destaque.js',
      'troca-de-conteudo.jsx',
      'use-montado-ate-sair.js',
      'animacao-tokens.js',
      'motion-tokens.js',
    ].map((arquivo) => server.ssrLoadModule(`/src/components/motion/${arquivo}`)),
  );

  pecas = Object.assign({}, ...modulos);
});

afterEach(async () => {
  reduzir = false;

  if (root) {
    await act(async () => root.unmount());
    root = null;
    container.remove();
  }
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

async function render(elemento) {
  if (!root) {
    container = document.createElement('div');
    document.body.append(container);
    root = createRoot(container);
  }

  await act(async () => root.render(elemento));
}

const esperar = (ms) =>
  act(async () => {
    await new Promise((resolver) => {
      setTimeout(resolver, ms);
    });
  });

test('Presenca mantém o conteúdo sem clique nem foco até a saída terminar', async () => {
  const { Presenca } = pecas;
  const props = { id: 'aviso', role: 'status' };

  await render(h(Presenca, { ...props, visivel: true }, 'Salvo'));
  await esperar(300);

  const aviso = document.getElementById('aviso');

  assert.equal(aviso.style.opacity, '1');
  assert.equal(aviso.style.transform, 'none');
  assert.equal(aviso.hasAttribute('inert'), false);

  await render(h(Presenca, { ...props, visivel: false }, null));
  assert.equal(aviso.isConnected, true);
  assert.equal(aviso.textContent, 'Salvo');
  assert.equal(aviso.hasAttribute('inert'), true);
  assert.equal(aviso.style.pointerEvents, 'none');

  await esperar(300);
  assert.equal(aviso.isConnected, false);
});

test('PresencaDeItens não anima a primeira carga, só o item que chega depois', async () => {
  const { ItemPresente, PresencaDeItens } = pecas;
  const lista = (ids) =>
    h(
      'ul',
      null,
      h(
        PresencaDeItens,
        null,
        ids.map((id) => h(ItemPresente, { as: 'li', id, key: id }, id)),
      ),
    );

  await render(lista(['a']));
  assert.equal(document.getElementById('a').style.opacity, '1');

  await render(lista(['a', 'b']));
  assert.notEqual(document.getElementById('b').style.opacity, '1');
  assert.equal(document.getElementById('a').style.opacity, '1');

  await esperar(300);
  assert.equal(document.getElementById('b').style.opacity, '1');
});

test('Recolhivel aberto na montagem não anima e some ao fechar', async () => {
  const { Recolhivel } = pecas;

  await render(h(Recolhivel, { aberto: true, id: 'painel' }, 'Filtros'));

  const painel = document.getElementById('painel');

  assert.equal(painel.style.height, 'auto');

  await render(h(Recolhivel, { aberto: false, id: 'painel' }, 'Filtros'));
  assert.equal(painel.hasAttribute('inert'), true);
  await esperar(300);
  assert.equal(document.getElementById('painel'), null);
});

/** Cada item ocupa 10 px na ordem do DOM; devolve as animações pedidas. */
function simularLayout() {
  const pedidas = [];

  dom.window.Element.prototype.getBoundingClientRect = function medir() {
    const irmaos = [...document.querySelectorAll('[data-item-animado]')];
    const top = irmaos.indexOf(this) * 10;

    return { left: 0, top, bottom: top + 10 };
  };

  dom.window.Element.prototype.animate = function animar(quadros) {
    pedidas.push([this.dataset.itemAnimado ?? 'bloco', quadros[0]]);

    return { cancel() {} };
  };

  return pedidas;
}

const listaAnimada = (ids, props) =>
  h(
    pecas.ListaAnimada,
    { ...props, ordem: ids },
    ids.map((id) => h('li', { 'data-item-animado': id, key: id }, id)),
  );

test('ListaAnimada desliza quem mudou de lugar e dá entrada a quem chegou', async () => {
  const pedidas = simularLayout();

  await render(listaAnimada(['a', 'b', 'c']));
  await render(listaAnimada(['a', 'b', 'c']));
  assert.deepEqual(pedidas, []);

  await render(listaAnimada(['c', 'a', 'b']));

  assert.deepEqual(pedidas.splice(0), [
    ['c', { transform: 'translate(0px, 20px)' }],
    ['a', { transform: 'translate(0px, -10px)' }],
    ['b', { transform: 'translate(0px, -10px)' }],
  ]);

  await render(listaAnimada(['c', 'a', 'b', 'd'], { subir: false }));
  assert.deepEqual(pedidas, [['d', { opacity: 0 }]]);
});

test('ListaAnimada não se move com movimento reduzido', async () => {
  const pedidas = simularLayout();

  reduzir = true;
  await render(listaAnimada(['a', 'b']));
  await render(listaAnimada(['b', 'a', 'c']));
  assert.deepEqual(pedidas, []);
});

test('aplicarTema só anima a troca de verdade e respeita movimento reduzido', async () => {
  const { aplicarTema } = pecas;
  const { classList } = document.documentElement;

  aplicarTema('light');
  assert.equal(classList.contains('tema-trocando'), false);

  aplicarTema('dark');
  assert.equal(classList.contains('dark'), true);
  assert.equal(classList.contains('tema-trocando'), true);
  await esperar(300);
  assert.equal(classList.contains('tema-trocando'), false);

  reduzir = true;
  aplicarTema('light');
  assert.equal(classList.contains('dark'), false);
  assert.equal(classList.contains('tema-trocando'), false);
});

test('useDestaque marca o item e solta sozinho', async () => {
  function Exemplo() {
    const [destacado, pedir] = pecas.useDestaque();

    return h('button', { onClick: () => pedir('x') }, destacado ?? 'nenhum');
  }

  await render(h(Exemplo));

  const botao = container.querySelector('button');

  await act(async () => botao.click());
  assert.equal(botao.textContent, 'x');
  await esperar(pecas.DURACAO_DESTAQUE_MS + 100);
  assert.equal(botao.textContent, 'nenhum');
});

test('TrocaDeConteudo anima só a troca e mantém os filhos montados', async () => {
  const { TrocaDeConteudo } = pecas;
  const pedidas = simularLayout();
  const passo = (chave) => h(TrocaDeConteudo, { chave, deslocar: false }, h('input'));

  await render(passo(1));

  const campo = container.querySelector('input');

  await render(passo(1));
  assert.deepEqual(pedidas, []);

  await render(passo(2));
  assert.deepEqual(pedidas.splice(0), [['bloco', { opacity: 0 }]]);
  assert.equal(container.querySelector('input'), campo);

  reduzir = true;
  await render(passo(3));
  assert.deepEqual(pedidas, []);
});

test('useMontadoAteSair segura o modal até o fim da saída', async () => {
  function Exemplo({ aberto }) {
    return pecas.useMontadoAteSair(aberto) ? h('p', null, aberto ? 'aberto' : 'saindo') : null;
  }

  await render(h(Exemplo, { aberto: false }));
  assert.equal(container.textContent, '');
  await render(h(Exemplo, { aberto: true }));
  assert.equal(container.textContent, 'aberto');
  await render(h(Exemplo, { aberto: false }));
  assert.equal(container.textContent, 'saindo');
  await esperar(300);
  assert.equal(container.textContent, '');
});

test('tokens do JavaScript e do CSS andam juntos', async () => {
  const ler = (nome) => readFile(new URL(`../../styles/${nome}`, import.meta.url), 'utf8');
  const css = (await ler('motion.css')) + (await ler('animacoes.css'));
  const ms = (segundos) => `${Math.round(segundos * 1000)}ms`;

  for (const [token, valor] of [
    ['--motion-duration-fast', ms(pecas.MOTION_DURATION.fast)],
    ['--motion-duration-standard', ms(pecas.MOTION_DURATION.standard)],
    ['--motion-duration-exit', ms(pecas.DURACAO_SAIDA)],
    ['--motion-duration-destaque', `${pecas.DURACAO_DESTAQUE_MS}ms`],
    ['--motion-content-offset', `${pecas.DESLOCAMENTO_PX}px`],
    ['--motion-ease-standard', pecas.OPCOES_WAAPI.easing],
  ]) {
    assert.ok(css.includes(`${token}: ${valor};`), `${token} deveria ser ${valor}`);
  }
});
