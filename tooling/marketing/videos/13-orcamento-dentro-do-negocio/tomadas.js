/**
 * @file Tomadas do Reel "Orçamento dentro do negócio". `orcamento`: monta com item do catálogo e baixa
 * o PDF. `versao`: com esse orçamento marcado como enviado, cria a nova versão.
 */
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const NEGOCIO = process.env.MKT_NEGOCIO ?? 'Material de limpeza da alta temporada';
const PDF = path.join(process.env.MKT_CACHE, 'fotos', 'e3-orcamento.pdf');
const LARGURA = 460;
const pedidas = process.argv.slice(2);
const filmar = (nome) => pedidas.length === 0 || pedidas.includes(nome);

async function abrirNegocio(nome) {
  const t = await abrirTomada({
    nome,
    url: `${APP}/crm/negocios`,
    aparelho: 'computador',
    tamanho: { width: LARGURA, height: 860, dpr: 3 },
    sessao: await entrar('e3', 'marcos'),
  });

  await t.page.getByText(NEGOCIO).first().click();

  const secao = t.page.getByTestId('orcamentos');

  await secao.getByRole('button', { name: 'Novo orçamento' }).waitFor();

  await secao.evaluate((el) => {
    let rolavel = el.parentElement;

    while (!['auto', 'scroll'].includes(getComputedStyle(rolavel).overflowY)) {
      rolavel = rolavel.parentElement;
    }

    rolavel.setAttribute('data-rola', '');
    el.scrollIntoView({ block: 'center' });
  });

  return { t, secao, cartoes: secao.locator('[data-testid^="orcamento-"]') };
}

if (filmar('orcamento')) {
  const { t, secao, cartoes } = await abrirNegocio('e3-orcamento');
  const editor = t.page.getByTestId('orcamento-editor');
  const busca = editor.getByLabel('Buscar no catálogo');
  const quantidade = editor.getByLabel('Quantidade');
  const criar = editor.getByRole('button', { name: 'Criar orçamento' });

  await t.gravar();
  await t.marca('inicio');
  await t.marca('secao', secao);
  await t.clicar(secao.getByRole('button', { name: 'Novo orçamento' }), { segundos: 0.5 });
  await t.ate(busca);
  await t.esperar(0.4);
  await t.marca('editor', editor);
  await t.marca('abriu');
  await t.clicar(busca, { segundos: 0.4 });
  await t.digitar('limpeza', 18);

  const achado = editor.getByRole('button', { name: /^Adicionar Kit limpeza/ });

  await t.ate(achado);
  await t.esperar(0.3);

  const campo = await busca.boundingBox();

  await t.marca('catalogo', { x: 20, y: campo.y - 40, width: LARGURA - 40, height: 170 });
  await t.clicar(achado, { segundos: 0.4 });
  await t.ate(quantidade);
  await t.esperar(0.4);
  await t.marca('item', editor.getByRole('list', { name: 'Itens do orçamento' }));
  await t.marca('adicionou');
  await t.clicar(quantidade, { segundos: 0.4 });
  await t.tecla('Control+a');
  await t.digitar('20', 10);
  await t.esperar(0.4);

  const botao = await criar.boundingBox();

  await t.marca('total', { x: 20, y: botao.y - 69, width: LARGURA - 40, height: 105 });
  await t.marca('ajustou');
  await t.clicar(criar, { segundos: 0.4 });
  await t.ate(cartoes);
  await t.esperar(0.35);
  await t.rolar((await secao.boundingBox()).y - 300, 0.45, t.page.locator('[data-rola]'));
  await t.esperar(0.2);
  await t.marca('cartao', cartoes.first());
  await t.marca('criou');

  const chega = t.page.waitForResponse(/\/pdf$/);

  await t.clicar(cartoes.first().getByRole('button', { name: /^Baixar PDF/ }), { segundos: 0.5 });
  await t.marca('baixou');
  writeFileSync(PDF, await (await chega).body());
  await t.esperar(1);
  await t.fim();
}

if (filmar('versao')) {
  const { t, secao, cartoes } = await abrirNegocio('e3-versao');
  const enviado = cartoes.first();

  if ((await cartoes.count()) === 1) {
    const marcar = enviado.getByRole('button', { name: /como enviado$/ });

    if (await marcar.isVisible()) {
      await marcar.click();
    }
  }

  const nova = secao.getByRole('button', { name: /^Criar nova versão/ }).first();

  await nova.waitFor();
  await secao.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await t.gravar();
  await t.marca('inicio');
  await t.marca('enviado', enviado);
  await t.esperar(0.4);
  await t.mover(nova, 0.6);
  await t.clicar(nova, { segundos: 0.1 });
  await t.marca('clicou');
  await t.ate(cartoes.nth(1));
  await t.esperar(0.6);
  await t.rolar((await secao.boundingBox()).y - 110, 0.6, t.page.locator('[data-rola]'));
  await t.esperar(0.1);

  const topo = (await secao.boundingBox()).y - 14;

  await t.marca('versoes', { x: 0, y: topo, width: LARGURA, height: LARGURA });
  await t.esperar(1.2);
  await t.marca('fim');
  await t.fim();
}
