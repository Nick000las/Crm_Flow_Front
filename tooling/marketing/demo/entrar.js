/**
 * @file Abre uma sessão nova na demonstração e devolve o arquivo `storageState` do Playwright. Cada
 * gravação usa a sua: a renovação troca o cookie e derrubaria quem dividisse o mesmo arquivo.
 *
 * Uso: `const sessao = await entrar('e1', 'camila')` ou `node entrar.js e1 camila`.
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';

import { request } from '@playwright/test';

import { CACHE } from '../motor/ambiente.js';
import { SENHA } from './equipe.js';

export const APP = process.env.DEMO_APP ?? 'http://127.0.0.1:4490';

const NOMES = {
  marcos: 'marcos.teixeira',
  camila: 'camila.rocha',
  rafael: 'rafael.nunes',
  bianca: 'bianca.prado',
};

/** @param {string} equipe  e1 a e8 @param {keyof typeof NOMES} quem */
export async function entrar(equipe, quem = 'marcos') {
  const contexto = await request.newContext({ baseURL: APP, extraHTTPHeaders: { origin: APP } });
  const resposta = await contexto.post('/api/auth/login/password', {
    data: { email: `${NOMES[quem]}.${equipe}@exemplo.com.br`, senha: SENHA },
  });

  if (!resposta.ok()) {
    throw new Error(`Login de ${quem} (${equipe}): ${resposta.status()} ${await resposta.text()}`);
  }

  const pasta = path.join(CACHE, 'sessoes');

  mkdirSync(pasta, { recursive: true });

  const arquivo = path.join(pasta, `${equipe}-${quem}-${randomUUID().slice(0, 8)}.json`);

  await contexto.storageState({ path: arquivo });
  await contexto.dispose();

  return arquivo;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(await entrar(process.argv[2], process.argv[3]));
}
