/**
 * @file Servidor de arquivos do palco: entrega a oficina, o cache das tomadas, as fontes e o GSAP
 * para o navegador que desenha os quadros. Só escuta na própria máquina.
 */
import { createReadStream, statSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';

import { CACHE, MODULOS, OFICINA } from './ambiente.js';

const RAIZES = { oficina: OFICINA, cache: CACHE, modulos: MODULOS };
const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

/** Sobe o servidor em porta livre. */
export function abrirServidor() {
  const servidor = http.createServer((pedido, resposta) => {
    const { pathname } = new URL(pedido.url, 'http://local');
    const [, raiz, ...resto] = decodeURIComponent(pathname).split('/');
    const base = RAIZES[raiz];
    const arquivo = base && path.join(base, ...resto);

    try {
      if (!arquivo?.startsWith(base) || !statSync(arquivo).isFile()) {
        throw new Error('fora');
      }
    } catch {
      resposta.writeHead(404).end();

      return;
    }

    resposta.writeHead(200, {
      'content-type': TIPOS[path.extname(arquivo)] ?? 'application/octet-stream',
      'cache-control': raiz === 'cache' ? 'max-age=3600' : 'no-store',
    });

    createReadStream(arquivo).pipe(resposta);
  });

  return new Promise((resolver) => {
    servidor.listen(0, '127.0.0.1', () =>
      resolver({
        url: `http://127.0.0.1:${servidor.address().port}`,
        fechar: () => servidor.close(),
      }),
    );
  });
}
