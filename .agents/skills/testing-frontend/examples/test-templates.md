# Templates de Testes — Flow CRM Frontend

## 1. Teste unitário puro (`src/lib/*.test.js` ou `src/modules/*/lib/*.test.js`)

```js
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { minhaFuncao } from './minha-lib.js';

describe('minhaFuncao', () => {
  it('retorna o valor normalizado para entrada válida', () => {
    assert.equal(minhaFuncao('  Flow  '), 'flow');
  });

  it('retorna fallback seguro quando entrada é nula', () => {
    assert.equal(minhaFuncao(null), '');
  });
});
```

## 2. Teste de componente DOM com `jsdom` + Vite (`*.test.js`)

Baseado em `src/components/ui/components.test.js`: restaura os globais no `after()` para não vazar
`window`/`document` para outras suítes no mesmo processo Node.

```js
import assert from 'node:assert/strict';
import { after, afterEach, before, test } from 'node:test';
import { act, createElement as h } from 'react';
import { JSDOM } from 'jsdom';
import { createServer } from 'vite';

const originalGlobals = new Map();
let dom;
let server;
let createRoot;
let root;
let container;
let MeuComponente;

function setGlobal(name, value) {
  originalGlobals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
}

before(async () => {
  dom = new JSDOM('<!doctype html><html><body></body></html>', {
    url: 'http://localhost',
    pretendToBeVisual: true,
  });

  setGlobal('window', dom.window);
  setGlobal('document', dom.window.document);
  setGlobal('HTMLElement', dom.window.HTMLElement);
  setGlobal('Node', dom.window.Node);
  setGlobal('IS_REACT_ACT_ENVIRONMENT', true);

  ({ createRoot } = await import('react-dom/client'));
  server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  ({ MeuComponente } = await server.ssrLoadModule('/src/components/meu-componente.jsx'));
});

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
});

after(async () => {
  await server?.close();
  dom?.window.close();

  for (const [name, descriptor] of originalGlobals.entries()) {
    if (descriptor) {
      Object.defineProperty(globalThis, name, descriptor);
    } else {
      delete globalThis[name];
    }
  }
});

test('renderiza estado inicial acessível', () => {
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);

  act(() => root.render(h(MeuComponente, { titulo: 'Exemplo' })));
  assert.match(container.textContent, /Exemplo/);
});
```
