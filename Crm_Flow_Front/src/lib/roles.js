/**
 * @file Espelho de `ROLES` do back (`Back/src/shared/constants/index.js`).
 */
/** Espelho de `ROLES` do back (`Back/src/shared/constants/index.js`). */
export const ROLES = Object.freeze({
  MASTER: 'MASTER',
  DONO: 'DONO',
  OPERADOR: 'OPERADOR',
  // Usuário técnico do Assistente (B2): não entra no sistema; só aparece
  // como autor (`autor.papel`) e como coluna em Permissões por campo.
  BOT: 'BOT',
});

const ROTULOS_ROLE = Object.freeze({
  [ROLES.MASTER]: 'Administrador da plataforma',
  [ROLES.DONO]: 'Proprietário',
  [ROLES.OPERADOR]: 'Operador',
  [ROLES.BOT]: 'Assistente',
});

/** Nome legível do papel para exibir ao usuário (nunca o código cru do back). */
export function rotuloDoRole(role) {
  return role ? (ROTULOS_ROLE[role] ?? String(role)) : '';
}
