/**
 * @file Roda DENTRO da cópia descartável do back (o `rodar.js` o copia para lá, por causa dos
 * aliases `#core/*`): cria as empresas pela mesma função do painel e dá senha aos donos.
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

registrarModulos(MODULES);

for (const empresa of JSON.parse(readFileSync(0, 'utf8'))) {
  const { tenantId, usuarioId } = await provisionarTenant({
    nome: empresa.nome,
    subdomain: empresa.subdomain,
    owner: { nome: empresa.dono, email: empresa.email },
    modulosContratados: empresa.modulos,
  });
  const features = MODULES.filter(({ key }) => empresa.modulos.includes(key)).flatMap(
    ({ featureFlags = [] }) => featureFlags,
  );

  await TenantManagement.atualizarFeaturesTenant(tenantId, features);

  await getAdminClient().usuario.update({
    where: { id: usuarioId },
    data: { senhaHash: await bcrypt.hash(empresa.senha, RODADAS_DO_HASH) },
  });
}

await encerrarCache();
await disconnectDatabase();
process.exit(0);
