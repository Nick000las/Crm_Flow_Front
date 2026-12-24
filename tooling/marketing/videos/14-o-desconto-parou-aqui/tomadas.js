/**
 * @file Tomada do Reel "O desconto parou aqui": quem vende digita 18% no orçamento, lê o aviso do teto
 * de 10%, reduz e cria. O teto vem definido na empresa de demonstração.
 */
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const NEGOCIO = process.env.MKT_NEGOCIO ?? 'Cadeiras ergonômicas para a recepção';
const t = await abrirTomada({
  nome: 'e3-desconto',
  url: `${APP}/crm/negocios`,
  aparelho: 'celular',
  tamanho: { width: 390, height: 844, dpr: 4 },
  sessao: await entrar('e3', 'camila'),
});
const { page } = t;

await page.getByText(NEGOCIO).first().click();

const secao = page.getByTestId('orcamentos');

await secao.getByRole('button', { name: 'Novo orçamento' }).click();

const editor = page.getByTestId('orcamento-editor');

await editor.getByLabel('Buscar no catálogo').fill('cadeira');

await editor
  .getByRole('button', { name: /^Adicionar Cadeira ergonômica/ })
  .first()
  .click();

await editor.getByLabel('Quantidade').fill('8');

const desconto = editor.getByLabel('Desconto geral (%)');
const aviso = editor.getByRole('status').filter({ hasText: 'Desconto acima do teto' });
const criar = editor.getByRole('button', { name: 'Criar orçamento' });
const caixaDe = async (...alvos) => {
  const caixas = await Promise.all(alvos.map((alvo) => alvo.boundingBox()));
  const y = Math.min(...caixas.map((c) => c.y));

  return { x: 0, y, width: 390, height: Math.max(...caixas.map((c) => c.y + c.height)) - y };
};

await desconto.click();
// O campo fica no alto da área visível: sobra espaço para o aviso crescer embaixo dele.
await desconto.evaluate((el) => el.scrollIntoView({ block: 'center' }));
await t.gravar();
await t.marca('campo', desconto);
await t.marca('enquadre_campo', await caixaDe(desconto));
await t.esperar(0.55);
await t.marca('digitou');
await t.digitar('18', 60);
await t.ate(aviso);
await t.esperar(0.65);

// Rola só até o aviso caber inteiro acima do total.
const lista = editor.locator('form > .overflow-y-auto');
const [area, caixa] = [await lista.boundingBox(), await aviso.boundingBox()];

await t.rolar(caixa.y + caixa.height + 14 - area.y - area.height, 0.4, lista);
await t.esperar(0.1);
await t.marca('avisou');
await t.marca('aviso', aviso);
await t.marca('enquadre_aviso', await caixaDe(desconto, aviso));
await t.esperar(3);
await t.marca('reduz');
await t.tecla('Backspace');
await t.esperar(0.08);
await t.tecla('Backspace');
await t.esperar(0.12);
await t.digitar('10', 9);
await t.esperar(0.7);
await t.marca('enquadre_final', await caixaDe(desconto, criar));
await t.clicar(criar, { segundos: 0.5 });

const cartao = secao.getByRole('group').first();

await t.ate(cartao);

const painel = page.getByRole('dialog').filter({ has: secao });

await painel.evaluate((el) => {
  const rolavel = [el, ...el.querySelectorAll('*')].find(
    (no) => no.scrollHeight > no.clientHeight + 40 && getComputedStyle(no).overflowY === 'auto',
  );

  rolavel?.setAttribute('data-rola', '');
});

await t.esperar(0.3);
await t.rolar((await secao.boundingBox()).y - 330, 0.6, page.locator('[data-rola]'));
await t.esperar(0.2);
await t.marca('criou');
await t.esperar(1);
await t.fim();
