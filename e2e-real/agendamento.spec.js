import process from 'node:process';

import { expect, test } from '@playwright/test';

import { entrar } from './ajuda.js';
import { ALFA } from './infra/empresas.js';

/** "quinta-feira, 24/12" → `AAAA-12-24` do próximo dia 24/12. */
function dataDoRotulo(rotulo) {
  const [dia, mes] = rotulo.split(', ')[1].split('/');
  const hoje = new Date();
  const viraOAno = Number(mes) < hoje.getMonth() + 1;

  return `${hoje.getFullYear() + (viraOAno ? 1 : 0)}-${mes}-${dia}`;
}

test('o cliente agenda pelo link público e a reserva aparece na agenda', async ({
  browser,
  page,
}) => {
  const visita = await browser.newContext();
  const publica = await visita.newPage();

  await publica.goto(process.env.E2E_LINK_ALFA);

  // O último horário do segundo dia da lista: nunca passa enquanto o teste roda.
  const segundoDia = publica.getByRole('group', { name: /, \d\d\/\d\d$/ }).nth(1);
  const rotulo = await segundoDia.getAttribute('aria-label');

  await segundoDia.getByRole('button').last().click();
  await publica.getByLabel('Nome').fill('Vera Visitante');
  await publica.getByLabel('WhatsApp com DDD').fill('(11) 91111-0002');
  await publica.getByRole('checkbox', { name: 'Li e aceito o aviso de privacidade' }).click();
  await publica.getByRole('button', { name: 'Agendar', exact: true }).click();
  await expect(publica.getByRole('heading', { name: 'Horário agendado!' })).toBeVisible();
  await expect(publica.getByText(`${ALFA.servico}, ${rotulo}`)).toBeVisible();
  await visita.close();

  await entrar(page, ALFA);
  await page.goto('/agenda');
  await page.getByRole('button', { name: 'Dia', exact: true }).click();
  await page.getByLabel('Ir para a data').fill(dataDoRotulo(rotulo));
  await page.getByRole('button', { name: /Vera Visitante/ }).click();

  const detalhe = page.getByRole('dialog');

  await expect(detalhe).toContainText(ALFA.servico);
  await expect(detalhe).toContainText(ALFA.profissional);
});
