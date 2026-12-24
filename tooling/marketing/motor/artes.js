/**
 * @file Exporta as artes paradas: posts e carrosséis (1080×1350) e capas de Reel (1080×1920).
 *
 * Uso: node motor/artes.js posts/01-nome | carrosseis/01-nome | capa/01-nome-do-video [--rascunho]
 * Cada arte é um módulo com `laminas`, uma lista de funções `(ctx) => void` que montam uma lâmina.
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { parseArgs } from 'node:util';

import { chromium } from '@playwright/test';

import { CACHE, ENTREGA, FFMPEG, pasta, rodar } from './ambiente.js';
import { abrirServidor } from './servidor.js';

const { values: opcoes, positionals } = parseArgs({
  allowPositionals: true,
  options: { rascunho: { type: 'boolean' } },
});
const [tipo, nome] = (positionals[0] ?? '').split('/');
const TIPOS = {
  posts: { modulo: `artes/posts/${nome}/arte.js`, altura: 1350, destino: 'posts' },
  carrosseis: { modulo: `artes/carrosseis/${nome}/arte.js`, altura: 1350, destino: 'carrosseis' },
  capa: { modulo: `videos/${nome}/capa.js`, altura: 1920, destino: 'reels' },
};
const alvo = TIPOS[tipo];

if (!alvo || !nome) {
  console.error('Uso: node motor/artes.js posts/01-nome | carrosseis/01-nome | capa/01-nome');
  process.exit(1);
}

const servidor = await abrirServidor();
const navegador = await chromium.launch({ args: ['--font-render-hinting=none'] });

try {
  const pagina = await navegador.newPage({ viewport: { width: 1080, height: alvo.altura } });
  const erros = [];

  pagina.on('pageerror', (erro) => erros.push(erro.stack ?? erro.message));
  pagina.on('console', (linha) => linha.type() === 'error' && erros.push(linha.text()));
  await pagina.goto(`${servidor.url}/oficina/palco/arte.html?modulo=${alvo.modulo}`);

  await pagina
    .waitForFunction(() => globalThis.__laminas > 0, null, { timeout: 30_000 })
    .catch(() => erros.push('A arte não ficou pronta em 30 s'));

  if (erros.length) {
    throw new Error(erros.join('\n'));
  }

  const total = await pagina.evaluate(() => globalThis.__laminas);
  const base = opcoes.rascunho ? pasta(CACHE, 'artes') : pasta(ENTREGA, alvo.destino);
  const arquivos = [];

  for (let i = 0; i < total; i += 1) {
    const avisos = await pagina.evaluate((n) => globalThis.__lamina(n), i);

    for (const aviso of avisos) {
      console.log(`lâmina ${i + 1}: ${aviso}`);
    }

    const arquivo =
      tipo === 'carrosseis'
        ? path.join(pasta(base, nome), `${String(i + 1).padStart(2, '0')}.jpg`)
        : path.join(base, `${nome}.jpg`);

    writeFileSync(arquivo, await pagina.screenshot({ type: 'jpeg', quality: 93 }));
    arquivos.push(arquivo);
  }

  if (erros.length) {
    throw new Error(erros.join('\n'));
  }

  console.log(arquivos.join('\n'));

  if (tipo === 'carrosseis') {
    const folha = path.join(pasta(CACHE, 'artes'), `folha-${nome}.jpg`);

    await rodar(FFMPEG, [
      ...['-y', '-loglevel', 'error', '-framerate', '1'],
      ...['-i', path.join(base, nome, '%02d.jpg'), '-frames:v', '1'],
      ...['-vf', `scale=540:-1,tile=5x${Math.ceil(total / 5)}:padding=8:color=0x888888`, folha],
    ]);

    console.log(`folha: ${folha}`);
  }
} finally {
  await navegador.close();
  servidor.fechar();
}
