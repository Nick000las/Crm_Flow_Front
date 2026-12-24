/**
 * @file Tomadas do Reel "Arrastou, andou": quatro arrastes do mesmo negócio, um por tomada, até a
 * faixa Ganhou. Depois de gravar, devolva o negócio a "Novo contato".
 */
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const PESSOA = 'Larissa Campos';
const FAIXA_GANHOU = { x: 102, y: 797, width: 367, height: 56 };
const PASSOS = [
  { nome: 'e1-03-a', de: 'Novo contato', para: 'Qualificação' },
  { nome: 'e1-03-b', de: 'Qualificação', para: 'Proposta enviada' },
  { nome: 'e1-03-c', de: 'Proposta enviada', para: 'Negociação' },
  { nome: 'e1-03-d', de: 'Negociação', para: null },
];
const pedidas = process.argv[2]?.split(',') ?? PASSOS.map(({ nome }) => nome);

for (const { nome, de, para } of PASSOS.filter((passo) => pedidas.includes(passo.nome))) {
  const t = await abrirTomada({
    nome,
    url: `${APP}/crm/negocios`,
    sessao: await entrar('e1', 'marcos'),
    aparelho: 'computador',
    tamanho: { width: 960, height: 900, dpr: 3 },
  });
  const coluna = (rotulo) =>
    t.page.getByRole('heading', { name: rotulo }).first().locator('xpath=ancestor::section[1]');
  const cartaoEm = (rotulo) =>
    coluna(rotulo).locator('li[data-item-animado]').filter({ hasText: PESSOA }).first();

  // As colunas longe da vista só carregam quando aparecem
  await coluna(de).evaluate((el) => {
    const quadro = el.closest('[data-tour="crm-pipeline-board"]');

    quadro.scrollLeft += el.getBoundingClientRect().left - quadro.getBoundingClientRect().left - 60;
  });

  await cartaoEm(de).waitFor();
  await t.assentar();

  // Sem área rolável em volta, o quadro não rola sozinho quando o cartão chega perto da borda
  await cartaoEm(de).evaluate((el) => {
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    for (let pai = el.parentElement; pai; pai = pai.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(pai).overflow)) {
        pai.style.overflow = 'hidden';
      }
    }
  });

  await t.gravar();
  await t.marca('origem', cartaoEm(de));

  if (para) {
    await t.arrastar(cartaoEm(de), coluna(para), {
      segundos: 1.05,
      pausa: 0.12,
      desvio: { x: 0, y: -60 },
    });

    await t.ate(cartaoEm(para));
    await t.marca('solto', cartaoEm(para));
  } else {
    // A faixa só existe durante o arraste: o alvo é o lugar dela nesta janela
    await t.arrastar(cartaoEm(de), FAIXA_GANHOU, { segundos: 1.05, pausa: 0.2 });

    const aviso = t.page
      .getByText(/foi para Ganho/)
      .first()
      .locator('xpath=ancestor-or-self::*[.//button][1]');

    await t.ate(aviso);
    await t.esperar(0.6);
    await t.marca('aviso', aviso);
  }

  await t.esperar(1);
  await t.fim();
}
