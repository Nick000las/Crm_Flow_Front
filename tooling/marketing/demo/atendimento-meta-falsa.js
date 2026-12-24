/**
 * @file Dublê da Graph API da Meta (HTTPS local): confirma o número, aceita templates, mídia e
 * mensagens, e devolve os vistos (enviada, entregue, lida) pelo webhook, como no WhatsApp real.
 */
import { Buffer } from 'node:buffer';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import path from 'node:path';
import { setTimeout as esperar } from 'node:timers/promises';

import { avisarStatus, canalDoId } from './atendimento-webhook.js';

/** Depois do envio: quanto esperar antes de cada visto. */
const VISTOS = [
  ['sent', 250],
  ['delivered', 900],
  ['read', 2_200],
];

/** Fica "em análise" na Meta; os outros são aprovados na hora. */
export const TEMPLATE_EM_ANALISE = 'novidades_do_mes';

async function lerCorpo(req) {
  const partes = [];

  for await (const parte of req) {
    partes.push(parte);
  }

  const texto = Buffer.concat(partes).toString('utf8');

  return req.headers['content-type']?.includes('json') && texto ? JSON.parse(texto) : {};
}

async function darVistos(api, canal, id, { to: telefone, biz_opaque_callback_data: rastreio }) {
  for (const [status, espera] of VISTOS) {
    await esperar(espera);
    await avisarStatus(api, { canal, id, telefone, status, rastreio });
  }
}

const dadosDoNumero = (canal) => ({
  id: canal.phoneNumberId,
  display_phone_number: canal.numero,
  verified_name: 'Aurora Distribuidora',
  quality_rating: 'GREEN',
  messaging_limit_tier: 'TIER_1K',
});

function responderEnvio(api, canal, corpo) {
  // "Lida" e "digitando" não são mensagem ao cliente.
  if (corpo.status === 'read') {
    return { success: true };
  }

  const id = `wamid.${randomUUID()}`;

  darVistos(api, canal, id, corpo).catch((erro) =>
    console.error(`visto não entregue: ${erro.message}`),
  );

  return {
    messaging_product: 'whatsapp',
    contacts: [{ input: corpo.to, wa_id: corpo.to }],
    messages: [{ id }],
  };
}

async function responder(req, api) {
  const [recurso, acao] = new URL(req.url, 'https://meta').pathname.split('/').slice(2);

  if (req.method === 'GET') {
    const numero = dadosDoNumero(canalDoId(recurso));

    return acao === 'phone_numbers' ? { data: [numero] } : numero;
  }

  const corpo = await lerCorpo(req);

  if (acao === 'messages') {
    return responderEnvio(api, canalDoId(recurso), corpo);
  }

  if (acao === 'media') {
    return { id: String(Date.now()) };
  }

  const emAnalise = corpo.name === TEMPLATE_EM_ANALISE;

  return {
    success: true,
    id: acao === 'message_templates' ? String(Date.now()) : recurso,
    status: emAnalise ? 'PENDING' : 'APPROVED',
  };
}

/** @param {{ porta: number, api: string, certificados: string }} opcoes */
export function subirMetaFalsa({ porta, api, certificados }) {
  createServer(
    {
      key: readFileSync(path.join(certificados, 'meta-chave.pem')),
      cert: readFileSync(path.join(certificados, 'meta-certificado.pem')),
    },
    (req, res) => {
      responder(req, api)
        .then((corpo) => [200, corpo])
        .catch((erro) => [500, { error: { code: 1, message: erro.message } }])
        .then(([status, corpo]) => {
          res.writeHead(status, { 'content-type': 'application/json' });
          res.end(JSON.stringify(corpo));
        });
    },
  ).listen(porta, '127.0.0.1');
}
