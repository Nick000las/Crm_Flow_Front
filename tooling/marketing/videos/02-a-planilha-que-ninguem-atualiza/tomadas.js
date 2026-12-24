/**
 * @file Tomada do Reel "A planilha que ninguém atualiza": o quadro com as colunas Negociação e
 * Fechamento, e um negócio arrastado de uma para a outra. No fim, o negócio volta de etapa.
 */
import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const t = await abrirTomada({
  nome: 'e1-02-quadro',
  url: `${APP}/crm/negocios`,
  sessao: await entrar('e1', 'marcos'),
  aparelho: 'computador',
  tamanho: { width: 700, height: 1080, dpr: 2.6 },
});
const coluna = (nome) =>
  t.page.getByRole('heading', { name: nome }).first().locator('xpath=ancestor::section[1]');
const cartoes = (nome) => coluna(nome).locator('li[data-item-animado]');

// As colunas longe da vista só carregam quando aparecem
await coluna('Negociação').evaluate((el) => {
  const rolavel = el.closest('[data-tour="crm-pipeline-board"]');

  rolavel.scrollLeft += el.getBoundingClientRect().left - rolavel.getBoundingClientRect().left;
});

await cartoes('Negociação').first().waitFor();
await cartoes('Fechamento').first().waitFor();
await t.gravar();
await t.marca('coluna', coluna('Negociação'));
await t.marca('colunaFim', coluna('Fechamento'));

for (let i = 0; i < 3; i += 1) {
  await t.marca(`cartao${i}`, cartoes('Negociação').nth(i));
  console.log(i, (await cartoes('Negociação').nth(i).innerText()).replaceAll('\n', ' / '));
}

const nome = await cartoes('Negociação').first().locator('button').first().innerText();

await t.marca('origem', cartoes('Negociação').first());

await t.arrastar(cartoes('Negociação').first(), coluna('Fechamento'), {
  segundos: 1.1,
  desvio: { x: 0, y: -80 },
  pausa: 0.2,
});

await t.marca('solto');
await t.esperar(0.6);
await t.marca('destino', cartoes('Fechamento').filter({ hasText: nome }));
await t.esperar(1.5);
await t.fim();
