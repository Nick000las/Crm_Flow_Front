/**
 * @file Faz chegar, ao vivo, a mensagem de um cliente fictício no inbox. Uso:
 * `node mensagem-recebida.js --api http://127.0.0.1:3490 --equipe e1 --de helena "Oi, tudo bem?"`. `--de` aceita a
 * chave de uma pessoa do `crm-dados.js` ou um telefone novo (com `--nome "Nome Sobrenome"`).
 */
import process from 'node:process';
import { parseArgs } from 'node:util';

import { avisarMensagem, canalDa } from './atendimento-webhook.js';
import { PESSOAS } from './crm-dados.js';

const PRIMEIRO_TELEFONE = 5511900000101;

/** O telefone que o `crm.js` dá a cada pessoa, pela posição na lista. */
export const telefoneDaPosicao = (posicao) => String(PRIMEIRO_TELEFONE + posicao);

function remetente(de, nome) {
  const posicao = PESSOAS.findIndex(({ chave }) => chave === de);

  if (posicao >= 0) {
    return { telefone: telefoneDaPosicao(posicao), nome: PESSOAS[posicao].nome };
  }

  const telefone = String(de ?? '').replace(/\D/gu, '');

  if (telefone.length < 12 || !nome) {
    throw new Error(
      'Informe --de com a chave de uma pessoa, ou um telefone com 55 e DDD e --nome.',
    );
  }

  return { telefone, nome };
}

if (import.meta.filename === process.argv[1]) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      api: { type: 'string', default: 'http://127.0.0.1:3490' },
      equipe: { type: 'string', default: process.env.DEMO_EQUIPE },
      de: { type: 'string' },
      nome: { type: 'string' },
    },
  });
  const quem = remetente(values.de, values.nome);

  for (const texto of positionals) {
    await avisarMensagem(values.api, { ...quem, texto, canal: canalDa(values.equipe) });
    console.log(`${quem.nome}: ${texto}`);
  }
}
