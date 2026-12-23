/** @file Confere que todo passo de tutorial aponta para um `data-tour` que existe nas telas. */
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath, URL } from 'node:url';

import { TOURS } from '../src/lib/tours.js';

const SRC = fileURLToPath(new URL('../src', import.meta.url));
const NO_JSX = /data-tour=(?:"([^"]+)"|\{[^}\n]*['"]([a-z0-9-]+)['"][^}\n]*\})/g;

test('todo seletor data-tour de src/lib/tours.js existe no JSX', async () => {
  const passos = Object.values(TOURS).flatMap((tour) => tour.steps);
  const pedidos = passos
    .map(({ element }) => String(element ?? '').match(/data-tour="([^"]+)"/)?.[1])
    .filter(Boolean);
  const arquivos = (await readdir(SRC, { recursive: true })).filter(
    (nome) =>
      /\.jsx?$/.test(nome) && !nome.endsWith('.test.js') && nome !== path.join('lib', 'tours.js'),
  );
  const conteudos = await Promise.all(
    arquivos.map((nome) => readFile(path.join(SRC, nome), 'utf8')),
  );
  const achados = new Set(
    conteudos.flatMap((texto) =>
      [...texto.matchAll(NO_JSX)].map(([, literal, expressao]) => literal ?? expressao),
    ),
  );

  assert.ok(pedidos.length > 0, 'nenhum passo com data-tour');

  assert.deepEqual(
    [...new Set(pedidos)].filter((id) => !achados.has(id)),
    [],
    'data-tour ausente no JSX',
  );
});
