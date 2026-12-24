/**
 * @file Tomada do Reel 29: a entrega de um pedido vendido andando no quadro da equipe. Precisa do ambiente de
 * demonstração no ar (empresa e5). Começa devolvendo o cartão para "Em rota", então pode ser repetida.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const { quadros } = JSON.parse(
  readFileSync(path.join(process.env.MKT_DEMO, 'sessoes', 'e5.json'), 'utf8'),
);
const url = `${APP}${quadros.entregas.rota}`;
const CARTAO = 'Tavares Construções: EPIs da segunda obra';
const antes = await abrirTomada({
  nome: 'e5-29-quadro',
  url,
  aparelho: 'largo',
  tamanho: { width: 2000, height: 940, dpr: 1 },
  sessao: await entrar('e5', 'rafael'),
});
const ficha = antes.page.getByRole('dialog');

const guardar = ficha.getByRole('button', { name: 'Salvar card' });
const assinatura = ficha.getByRole('checkbox', { name: /Colher a assinatura/ });
const abrirFicha = async () => {
  await antes.page.goto(url);
  await antes.page.getByText(CARTAO).first().click();
  await assinatura.waitFor();
  await antes.assentar();
};

await abrirFicha();
await ficha.getByLabel('Coluna do card').selectOption({ label: 'Em rota' });
await antes.assentar();
await abrirFicha();

for (const caixa of [assinatura, ficha.getByRole('checkbox', { name: /Entrega concluída/ })]) {
  if (await caixa.isChecked()) {
    await caixa.click();
  }
}

if (await guardar.isEnabled()) {
  await guardar.click();
  await antes.assentar();
}

await antes.fim();

const t = await abrirTomada({
  nome: 'e5-29-quadro',
  url,
  aparelho: 'largo',
  tamanho: { width: 2000, height: 940, dpr: 2.2 },
  sessao: await entrar('e5', 'rafael'),
});
const { page } = t;
const cartao = page.getByText(CARTAO).first();
const salvar = page.getByRole('button', { name: 'Salvar card' });

await cartao.waitFor();
await t.gravar();
await t.esperar(0.4);
await t.marca('cartao', cartao);

for (const [rotulo, nome] of [
  ['confirmado', 'Pedido confirmado'],
  ['rota', 'Em rota'],
  ['entregue', 'Entregue'],
]) {
  await t.marca(rotulo, page.getByText(nome, { exact: true }).first());
}

await t.clicar(cartao, { segundos: 0.6 });
await t.ate(salvar);
await t.esperar(0.7);
await t.marca('aberto');
await t.marca('responsavel', page.getByText('Responsável', { exact: true }).first());
await t.marca('prazo', page.getByText('Prazo de entrega', { exact: true }).first());
await t.marca('checklist', page.getByText('Checklist', { exact: true }).first());

const falta = page.getByRole('checkbox', { name: /Colher a assinatura/ });

await t.marca('falta', falta);
await t.clicar(falta, { segundos: 0.8 });
await t.esperar(0.7);
await t.marca('feito', falta);
await t.clicar(salvar, { segundos: 0.7 });
await t.esperar(1);
await t.marca('salvo');

const fechar = page.getByRole('button', { name: 'Fechar card' });

if (await fechar.isVisible()) {
  await t.clicar(fechar, { segundos: 0.5 });
}

await t.esperar(0.7);
await t.marca('fechou');

await t.arrastar(cartao, page.getByText('Furtado Seguros: cadeiras do escritório novo').first(), {
  segundos: 1.3,
  pausa: 0.4,
});

const concluir = page.getByRole('button', { name: 'Concluir prazo' });

await t.ate(concluir);
await t.esperar(0.8);
await t.marca('pergunta', page.getByRole('alertdialog').or(page.getByRole('dialog')));
await t.clicar(concluir, { segundos: 0.6 });
await t.esperar(1.2);
await t.marca('chegou', cartao);
await t.esperar(1);
await t.fim();
