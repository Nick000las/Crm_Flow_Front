/**
 * @file Tomada do Reel "Por que a gente perde": arrasta o negócio para "Perdeu" e escolhe o motivo.
 * Os motivos com as palavras da empresa são criados antes, na lista de Configurações.
 */
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const NEGOCIO = process.env.MKT_NEGOCIO ?? 'EPIs para a obra da Vila Nova';
const t = await abrirTomada({
  nome: 'e3-perdeu',
  url: `${APP}/crm/negocios`,
  aparelho: 'computador',
  tamanho: { width: 560, height: 741, dpr: 3 },
  sessao: await entrar('e3', 'marcos'),
});
const { page } = t;
const cartao = page.locator('li[data-item-animado]').filter({ hasText: NEGOCIO }).first();
const faixa = page.locator('[data-faixa="perdeu"]');
const dialogo = page.getByRole('dialog', { name: 'Por que perdeu?' });

await cartao.waitFor();

await cartao.evaluate((el) => {
  let pai = el.parentElement;

  while (pai && pai.scrollWidth <= pai.clientWidth + 40) {
    pai = pai.parentElement;
  }

  pai.scrollLeft += el.getBoundingClientRect().left - pai.getBoundingClientRect().left - 60;
  el.scrollIntoView({ block: 'center', inline: 'nearest' });
});

await t.gravar();
await t.marca('cartao', cartao);
await t.marca('faixa', faixa);
await t.mover(cartao, 0.3, { x: -30, y: -10 });
await t.marca('pega');

// Segura o cartão pela borda de baixo: ao chegar na faixa, o nome "Perdeu" continua à vista.
const caixa = await cartao.boundingBox();
const borda = { x: caixa.x + 90, y: caixa.y + caixa.height - 12 };

await t.arrastar(borda, faixa, { segundos: 1.1, pausa: 0.35, desvio: { x: 0, y: -20 } });
await t.marca('soltou');
await t.ate(dialogo);
await t.esperar(0.5);
await t.marca('abriu');

const janela = await dialogo.boundingBox();

await t.marca('dialogo', { ...janela, width: 390, height: 470 });
await t.marca('rodape', { ...janela, y: janela.y + janela.height - 480, width: 390, height: 470 });
await t.esperar(0.6);
await t.clicar(dialogo.getByText('Prazo de entrega'), { segundos: 0.6 });
await t.esperar(0.5);
await t.marca('escolheu');
await t.clicar(dialogo.getByRole('button', { name: 'Confirmar' }), { segundos: 0.5 });
await t.marca('confirmou');
await t.esperar(1.2);
await t.fim();
