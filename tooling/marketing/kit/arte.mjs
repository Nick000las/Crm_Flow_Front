/**
 * Exporta cada `.lamina` de uma página para JPG (capas, posts e carrosséis).
 * Uso: node kit/arte.mjs pagina.html pasta-de-saida prefixo [--folha]
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// O Playwright é o dos testes do front.
const require = createRequire(new URL('../../../package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const [pagina, saida, prefixo] = process.argv.slice(2);
const navegador = await chromium.launch({
  channel: 'chromium',
  args: ['--allow-file-access-from-files'],
});
const page = await navegador.newPage({ viewport: { width: 1080, height: 1920 } });
const erros = [];

page.on('pageerror', (e) => erros.push(e.message));
page.on('requestfailed', (r) => erros.push(`não carregou: ${r.url()}`));
await page.goto(pathToFileURL(path.resolve(pagina)).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(150);
mkdirSync(saida, { recursive: true });

const laminas = await page.locator('.lamina').all();

for (const [i, lamina] of laminas.entries()) {
  const nome =
    laminas.length > 1 ? `${prefixo}-${String(i + 1).padStart(2, '0')}.jpg` : `${prefixo}.jpg`;
  const { cortados, tamanho } = await lamina.evaluate((el) => {
    const c = el.getBoundingClientRect();
    const fora = [...el.querySelectorAll('.titulo, .apoio, [data-texto]')].filter((t) => {
      const r = t.getBoundingClientRect();

      return (
        r.left < c.left + 40 ||
        r.right > c.right - 40 ||
        r.top < c.top + 40 ||
        r.bottom > c.bottom - 40 ||
        t.scrollWidth > t.clientWidth + 2
      );
    });

    return {
      cortados: fora.map((t) => t.textContent.trim().slice(0, 40)),
      tamanho: `${c.width}x${c.height}`,
    };
  });

  await lamina.screenshot({ path: path.join(saida, nome), type: 'jpeg', quality: 92 });
  console.log(nome, tamanho, cortados.length ? `TEXTO NA BORDA: ${cortados.join(' | ')}` : 'ok');
}

await navegador.close();

if (erros.length) {
  console.error(erros.join('\n'));
  process.exit(1);
}
