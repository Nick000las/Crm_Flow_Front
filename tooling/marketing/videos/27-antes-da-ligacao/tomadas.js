/**
 * @file Tomada do Reel 27: o painel do negócio como a vendedora vê antes de ligar. Precisa do ambiente de demonstração
 * no ar, com os dados da empresa e5.
 */
import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const t = await abrirTomada({
  nome: 'e5-27-painel',
  url: `${APP}/crm/negocios`,
  aparelho: 'estreito',
  tamanho: { width: 2200, height: 1000, dpr: 1 },
  sessao: await entrar('e5', 'camila'),
});
const { page } = t;

// O endereço do negócio muda a cada demonstração: abre pelo quadro e só depois acerta o tamanho
await page.getByText('Gustavo Leal').first().click();
await page.waitForURL(/oportunidades\//);

const url = page.url();

await t.fim();

const painel = await abrirTomada({
  nome: 'e5-27-painel',
  url,
  aparelho: 'estreito',
  tamanho: { width: 480, height: 1300, dpr: 3.2 },
  sessao: await entrar('e5', 'camila'),
});
const p = painel.page;
const texto = (busca) => p.getByText(busca).filter({ visible: true }).first();

await texto('Histórico recente').waitFor();
await p.evaluate(() => document.activeElement?.blur());
await painel.gravar();
await painel.esperar(0.3);
await painel.marca('titulo', texto('Contrato anual de suprimentos'));
await painel.marca('pessoa', texto('Gustavo Leal'));
await painel.marca('valor', texto('R$ 126.000,00'));
await painel.marca('etapa', texto('Negociação'));
await painel.marca('reuniao', texto('ter, 29/12 às 10:00'));
await painel.marca('confirmado', texto('Confirmado'));
await painel.marca('telefone', texto('(11) 90000-0120'));
await painel.marca('ligar', p.getByText('Ligar', { exact: true }).first());
await painel.esperar(0.3);
await painel.fim();
