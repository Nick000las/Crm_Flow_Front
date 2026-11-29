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
