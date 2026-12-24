/**
 * @file Enche a empresa fictícia da demonstração, já criada por `criar-empresa.js`. Uso:
 * `node semear.js http://127.0.0.1:3490 empresa.json saida.json [partes]`. `partes` (ex.:
 * `crm,agenda`) limita o que roda; o CRM vem sempre, porque os outros partem dele. Com
 * `DEMO_CONTINUAR=1`, retoma o que a rodada anterior guardou e só acrescenta as partes pedidas.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import process from 'node:process';

import { clienteDaApi } from './api.js';
import { semearCrm } from './crm.js';
import { EQUIPE, SENHA } from './equipe.js';

const PARTES = {
  comercial: () => import('./comercial.js'),
  configuracoes: () => import('./comercial-b.js'),
  kanban: () => import('./kanban.js'),
  agenda: () => import('./agenda.js'),
  atendimento: () => import('./atendimento.js'),
  acabamento: () => import('./acabamento.js'),
};

const [base, empresa, saida, pedidas] = process.argv.slice(2);
const cliente = clienteDaApi(base);
const { tenantId, usuarios } = JSON.parse(readFileSync(empresa, 'utf8'));
const api = {};

for (const { chave, email } of EQUIPE) {
  api[chave] = await cliente.entrar(email, SENHA);
}

const memoria = `${saida}.contexto.json`;
const continuar = process.env.DEMO_CONTINUAR === '1';
const anterior = continuar ? JSON.parse(readFileSync(memoria, 'utf8')) : {};
const contexto = {
  ...anterior.contexto,
  base,
  publica: cliente.publica,
  api,
  tenantId,
  usuarios,
};

/** Ids e links que a gravação usa: cada parte acrescenta os seus. */
const uteis = { ...anterior.uteis };

async function rodar(nome, semear) {
  const inicio = Date.now();

  Object.assign(contexto, await semear(contexto, uteis));
  console.log(`${nome}: ${((Date.now() - inicio) / 1000).toFixed(1)} s`);
}

if (!continuar) {
  await rodar('crm', semearCrm);
}

for (const [nome, carregar] of Object.entries(PARTES)) {
  if (!pedidas || pedidas.split(',').includes(nome)) {
    await rodar(nome, (await carregar()).semear);
  }
}

writeFileSync(saida, `${JSON.stringify({ tenantId, usuarios, ...uteis }, null, 2)}\n`);

// Sessões e funções não vão para o arquivo: a próxima rodada cria as dela.
const guardar = { ...contexto, api: undefined, base: undefined };

writeFileSync(memoria, JSON.stringify({ contexto: guardar, uteis }));
