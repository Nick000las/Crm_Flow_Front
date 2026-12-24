/**
 * @file O lado da Meta que fala com o back: monta e assina os avisos do WhatsApp fictício. O segredo
 * e os números só existem na demonstração local.
 */
import { createHmac, randomUUID } from 'node:crypto';
import process from 'node:process';

const SEGREDO = 'segredo-falso-da-demo';
const MS_POR_SEGUNDO = 1_000;

/**
 * O número de cada empresa (`e1`, `e2`…). O id na Meta é único no banco inteiro e diz ao back de quem
 * é a mensagem; o número que aparece na tela é o mesmo em todas.
 */
export function canalDa(equipe = '') {
  const grupo = equipe.replace(/\D/gu, '').padStart(2, '0');

  return Object.freeze({
    phoneNumberId: `900000100900${grupo}1`,
    wabaId: `900000200900${grupo}2`,
    numero: '+55 11 90000-0100',
    nome: 'WhatsApp da Aurora',
  });
}

/** O canal dono de um id da Meta (do número ou da conta): o grupo vem antes do último dígito. */
export const canalDoId = (id) => canalDa(id.slice(-3, -1));

export const CANAL = canalDa(process.env.DEMO_EQUIPE);

const emSegundos = (data) => String(Math.floor(data.getTime() / MS_POR_SEGUNDO));

/** Entrega um aviso ao back, com a mesma assinatura que a Meta usa. */
export async function avisar(api, canal, campo, valor) {
  if (new URL(api).hostname !== '127.0.0.1') {
    throw new Error('O WhatsApp fictício só fala com a API desta máquina.');
  }

  const corpo = JSON.stringify({
    object: 'whatsapp_business_account',
    entry: [{ id: canal.wabaId, changes: [{ field: campo, value: valor }] }],
  });
  const assinatura = createHmac('sha256', SEGREDO).update(corpo).digest('hex');
  const resposta = await fetch(`${api}/webhooks/atendimento/whatsapp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-hub-signature-256': `sha256=${assinatura}` },
    body: corpo,
  });

  if (!resposta.ok) {
    throw new Error(`Webhook recusado: ${resposta.status} ${await resposta.text()}`);
  }
}

const doNumero = (canal) => ({
  messaging_product: 'whatsapp',
  metadata: {
    display_phone_number: canal.numero.replace(/\D/gu, ''),
    phone_number_id: canal.phoneNumberId,
  },
});

/** A mensagem de um cliente chegando. Devolve o id dela no WhatsApp. */
export async function avisarMensagem(
  api,
  { canal = CANAL, telefone, nome, texto, em = new Date() },
) {
  const id = `wamid.${randomUUID()}`;

  await avisar(api, canal, 'messages', {
    ...doNumero(canal),
    contacts: [{ wa_id: telefone, profile: { name: nome } }],
    messages: [
      { id, from: telefone, timestamp: emSegundos(em), type: 'text', text: { body: texto } },
    ],
  });

  return id;
}

/** O visto da mensagem enviada: `sent`, `delivered` ou `read`. */
export const avisarStatus = (api, { canal = CANAL, id, telefone, status, rastreio }) =>
  avisar(api, canal, 'messages', {
    ...doNumero(canal),
    statuses: [
      {
        id,
        status,
        timestamp: emSegundos(new Date()),
        recipient_id: telefone,
        ...(rastreio ? { biz_opaque_callback_data: rastreio } : {}),
      },
    ],
  });
