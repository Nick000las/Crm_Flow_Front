/**
 * @file Conta cancelada (Negócio M5): reconhece o 403 `TENANT_CANCELADO` e dá o aviso do login
 * quando o fim da janela de exportação derruba a sessão. No login, o texto do back já basta. Puro.
 */

export const CODIGOS_CONTA_BLOQUEADA = Object.freeze({
  CANCELADA: 'TENANT_CANCELADO',
  SUSPENSA: 'TENANT_SUSPENSO',
});

/** Motivo guardado pela sessão quando o fim da janela derruba o token. */
export const MOTIVO_CONTA_CANCELADA = 'conta-cancelada';

/** @param {unknown} erro */
export function ehContaCancelada(erro) {
  return (
    Boolean(erro) &&
    typeof erro === 'object' &&
    erro.status === 403 &&
    erro.code === CODIGOS_CONTA_BLOQUEADA.CANCELADA
  );
}

/** Aviso do login depois de um logout forçado pela sessão. @param {string | null} motivo */
export function avisoDoLogout(motivo) {
  return motivo === MOTIVO_CONTA_CANCELADA
    ? 'O prazo para baixar os dados da conta cancelada terminou.'
    : null;
}
