/**
 * @file Dublê da Graph API da Meta, em HTTPS local: confere a posse do número, aceita o envio e
 * guarda o que saiu. `GET /enviadas` é a janela dos testes para o que chegou "no WhatsApp".
 */
import { Buffer } from 'node:buffer';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import path from 'node:path';

/** Certificado só desta execução; o back confia nele por `NODE_EXTRA_CA_CERTS`. */
export function criarCertificado(pasta) {
  const chave = path.join(pasta, 'meta-chave.pem');
  const certificado = path.join(pasta, 'meta-certificado.pem');
  const { status, stderr } = spawnSync('openssl', [
    ...'req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 1'.split(' '),
    ...['-subj', '/CN=127.0.0.1', '-addext', 'subjectAltName=IP:127.0.0.1'],
    ...['-keyout', chave, '-out', certificado],
  ]);

  if (status !== 0) {
    throw new Error(`Não deu para criar o certificado (openssl): ${stderr}`);
  }

  return { chave, certificado };
}

async function lerCorpo(req) {
  const partes = [];

  for await (const parte of req) {
    partes.push(parte);
  }

  return partes.length > 0 ? JSON.parse(Buffer.concat(partes).toString('utf8')) : null;
}

/**
 * @param {{ chave: string, certificado: string, canais: { phoneNumberId: string, wabaId: string,
 *   token: string }[] }} opcoes
 * @returns {Promise<{ url: string, fechar: () => void }>}
 */
export async function subirMetaFalsa({ chave, certificado, canais }) {
  const enviadas = [];

  async function responder(req) {
    const [recurso, acao] = new URL(req.url, 'https://meta').pathname.split('/').slice(2);

    if (recurso === 'enviadas') {
      return [200, enviadas];
    }

    const canal = canais.find((item) => [item.phoneNumberId, item.wabaId].includes(recurso));

    if (!canal || req.headers.authorization !== `Bearer ${canal.token}`) {
      return [401, { error: { code: 190 } }];
    }

    if (req.method === 'GET' && acao === 'phone_numbers') {
      return [200, { data: [{ id: canal.phoneNumberId }] }];
    }

    if (req.method === 'GET') {
      return [200, { id: canal.phoneNumberId, quality_rating: 'GREEN' }];
    }

    const corpo = await lerCorpo(req);

    if (acao !== 'messages') {
      return [404, { error: { code: 100 } }];
    }

    // "Lida" e "digitando" não são mensagem ao cliente.
    if (corpo.status === 'read') {
      return [200, { success: true }];
    }

    const id = `wamid.E2E.${randomUUID()}`;

    enviadas.push({ id, phoneNumberId: canal.phoneNumberId, ...corpo });

    return [200, { messaging_product: 'whatsapp', messages: [{ id }] }];
  }

  const servidor = createServer(
    { key: readFileSync(chave), cert: readFileSync(certificado) },
    (req, res) => {
      responder(req)
        .catch((erro) => [500, { error: { message: erro.message } }])
        .then(([status, corpo]) => {
          res.writeHead(status, { 'content-type': 'application/json' });
          res.end(JSON.stringify(corpo));
        });
    },
  );

  await new Promise((resolver, rejeitar) => {
    servidor.once('error', rejeitar).listen(0, '127.0.0.1', resolver);
  });

  return {
    url: `https://127.0.0.1:${servidor.address().port}/v23.0`,
    fechar() {
      servidor.closeAllConnections();
      servidor.close();
    },
  };
}
