/** @file O que os testes com o back real dividem: entrar pela tela e o cliente no WhatsApp. */
import { createHmac, randomUUID } from 'node:crypto';
import process from 'node:process';

import { expect } from '@playwright/test';

import { SEGREDO_DO_WEBHOOK } from './infra/empresas.js';

export const URL_DA_API = process.env.E2E_API_URL;

/** Entra pela tela de login, como a pessoa. */
export async function entrar(page, { email, senha }) {
  await page.goto('/login');
  await page.getByLabel('E-mail').fill(email);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByLabel('Senha', { exact: true }).fill(senha);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

export const assinar = (corpo, segredo = SEGREDO_DO_WEBHOOK) =>
  `sha256=${createHmac('sha256', segredo).update(corpo).digest('hex')}`;

/** O payload oficial da Meta para uma mensagem de texto. */
export function mensagemDeTexto({ canal, de, nome, texto }) {
  return JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [
      {
        id: canal.wabaId,
        changes: [
          {
            field: 'messages',
            value: {
              messaging_product: 'whatsapp',
              metadata: {
                display_phone_number: '5511900000000',
                phone_number_id: canal.phoneNumberId,
              },
              contacts: [{ profile: { name: nome }, wa_id: de }],
              messages: [
                {
                  from: de,
                  id: `wamid.E2E.${randomUUID()}`,
                  timestamp: String(Math.floor(Date.now() / 1000)),
                  type: 'text',
                  text: { body: texto },
                },
              ],
            },
          },
        ],
      },
    ],
  });
}

/** Entrega o corpo no webhook, com a assinatura informada. Devolve o status HTTP. */
export async function entregarNoWebhook(corpo, assinatura = assinar(corpo)) {
  const { status } = await fetch(`${URL_DA_API}/webhooks/atendimento/whatsapp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-hub-signature-256': assinatura },
    body: corpo,
  });

  return status;
}

/** O que a empresa mandou para este cliente, visto do lado da Meta. */
export async function recebidasPeloCliente(numero) {
  const enviadas = await (await fetch(`${process.env.E2E_META_URL}/enviadas`)).json();

  return enviadas.filter(({ to }) => to === numero).map(({ text }) => text?.body);
}
