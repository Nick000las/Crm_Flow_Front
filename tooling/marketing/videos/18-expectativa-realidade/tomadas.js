/** @file Tomada do Reel "Expectativa x realidade": o funil aberto, com um negócio andando de etapa. */
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const NEGOCIO = process.env.MKT_NEGOCIO ?? 'Descartáveis e limpeza';
const t = await abrirTomada({
  nome: 'e3-reuniao',
  url: `${APP}/crm/negocios`,
  aparelho: 'computador',
  tamanho: { width: 900, height: 860, dpr: 3 },
  sessao: await entrar('e3', 'marcos'),
});
const { page } = t;
const cartao = page.locator('li[data-item-animado]').filter({ hasText: NEGOCIO }).first();

await cartao.waitFor();

await cartao.evaluate((el) => {
  let pai = el.parentElement;

  while (pai && pai.scrollWidth <= pai.clientWidth + 40) {
    pai = pai.parentElement;
  }

  pai.scrollLeft += el.getBoundingClientRect().left - pai.getBoundingClientRect().left - 20;
});

await t.gravar();

const titulo = await page.getByRole('heading', { name: 'Qualificação' }).first().boundingBox();

await t.marca('quadro', { x: titulo.x - 12, y: titulo.y - 4, width: 540, height: 357 });
await t.marca('inicio');
await t.esperar(0.4);

await t.arrastar(cartao, page.getByRole('heading', { name: 'Proposta enviada' }).first(), {
  segundos: 0.9,
  pausa: 0.15,
  desvio: { x: 30, y: 130 },
});

await t.esperar(3);
await t.fim();
