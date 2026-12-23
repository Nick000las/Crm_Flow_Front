import { expect, test } from '@playwright/test';

import {
  assinar,
  entrar,
  entregarNoWebhook,
  mensagemDeTexto,
  recebidasPeloCliente,
} from './ajuda.js';
import { ALFA } from './infra/empresas.js';

const CARLA = { de: '5511911110001', nome: 'Carla Cliente' };

test('a mensagem do cliente entra pelo webhook, aparece em Conversas e recebe a resposta', async ({
  page,
}) => {
  const primeira = mensagemDeTexto({
    canal: ALFA.canal,
    ...CARLA,
    texto: 'Oi, vocês abrem sábado?',
  });

  expect(await entregarNoWebhook(primeira, assinar(primeira, 'outro-segredo'))).toBe(401);
  expect(await entregarNoWebhook(primeira)).toBe(200);

  await entrar(page, ALFA);
  await page.goto('/atendimento/inbox');

  await page
    .getByRole('list', { name: 'Conversas' })
    .getByRole('link', { name: /Carla Cliente/ })
    .click();

  const mensagens = page.getByRole('log', { name: 'Mensagens' });

  await expect(mensagens.getByText('Oi, vocês abrem sábado?')).toBeVisible();

  // Com a conversa aberta, a próxima chega pelo tempo real, sem recarregar.
  const segunda = mensagemDeTexto({ canal: ALFA.canal, ...CARLA, texto: 'E no domingo?' });

  expect(await entregarNoWebhook(segunda)).toBe(200);
  await expect(mensagens.getByText('E no domingo?')).toBeVisible();

  await page.getByLabel('Resposta').fill('Abrimos sábado, das 9h às 13h.');
  await page.getByRole('button', { name: 'Enviar', exact: true }).click();
  await expect(mensagens.getByText('Abrimos sábado, das 9h às 13h.')).toBeVisible();

  await expect
    .poll(() => recebidasPeloCliente(CARLA.de))
    .toEqual(['Abrimos sábado, das 9h às 13h.']);
});
