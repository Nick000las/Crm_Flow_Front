/**
 * @file Roda DENTRO da cópia local do back (o `demonstracao.sh` o copia para lá, por causa dos
 * aliases `#core/*`): cria a empresa pela mesma função do painel, liga todos os recursos e cria a
 * equipe, que não tem rota própria. Lê `{ empresa, equipe, senha }` da entrada padrão.
 */
import { readFileSync } from 'node:fs';
import process from 'node:process';

import bcrypt from 'bcryptjs';

import { MODULES } from '#api/modules.js';
import { encerrarCache } from '#core/cache/cache.js';
import { disconnectDatabase, getAdminClient } from '#core/db/tenantClient.js';
import { registrarModulos } from '#core/registry/modules.js';
import { TenantManagement } from '#core/tenant/management.js';
import { provisionarTenant } from '#core/tenant/provisioning.js';

const RODADAS_DO_HASH = 4;

if (new URL(process.env.DATABASE_URL).hostname !== '127.0.0.1') {
  throw new Error('A demonstração só roda em banco desta máquina.');
}

registrarModulos(MODULES);

const { empresa, equipe, senha } = JSON.parse(readFileSync(0, 'utf8'));
const [dono, ...operadores] = equipe;
const senhaHash = await bcrypt.hash(senha, RODADAS_DO_HASH);
const { tenantId, usuarioId } = await provisionarTenant({
  nome: empresa.nome,
  subdomain: empresa.subdomain,
  owner: { nome: dono.nome, email: dono.email },
  modulosContratados: empresa.modulos,
});
const features = MODULES.filter(({ key }) => empresa.modulos.includes(key)).flatMap(
  ({ featureFlags = [] }) => featureFlags,
);
const banco = getAdminClient();

await TenantManagement.atualizarFeaturesTenant(tenantId, features);
await banco.tenant.update({ where: { id: tenantId }, data: { fusoHorario: 'America/Sao_Paulo' } });
await banco.usuario.update({ where: { id: usuarioId }, data: { senhaHash } });

const usuarios = { [dono.chave]: usuarioId };

for (const { chave, nome, email, papel } of operadores) {
  const { id } = await banco.usuario.create({
    data: { tenantId, nome, email, role: papel, ativo: true, senhaHash },
  });

  usuarios[chave] = id;
}

process.stdout.write(`${JSON.stringify({ tenantId, usuarios })}\n`);
await encerrarCache();
await disconnectDatabase();
process.exit(0);
