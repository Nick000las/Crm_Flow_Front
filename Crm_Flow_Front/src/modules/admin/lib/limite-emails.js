/**
 * @file Limite diário de e-mails escritos à mão pelo tenant (Negócio M6.4): validação e rótulo.
 * Puro.
 */
export const LIMITE_EMAILS_MAX = 100_000;

const formatar = (valor) => valor.toLocaleString('pt-BR');

export const ERRO_LIMITE_EMAILS = `Use um número inteiro de 0 a ${formatar(LIMITE_EMAILS_MAX)}.`;

/** @param {string} texto @returns {number | null} `null`: inválido */
export function lerLimiteDeEmails(texto) {
  const limpo = texto.trim();

  if (!/^\d+$/.test(limpo)) {
    return null;
  }

  const valor = Number(limpo);

  return valor <= LIMITE_EMAILS_MAX ? valor : null;
}

/** `0` bloqueia o envio. @param {number | string | null | undefined} limite */
export function descreverLimiteDeEmails(limite) {
  if (limite === null || limite === undefined || limite === '') {
    return '—';
  }

  const valor = Number(limite);

  if (!Number.isInteger(valor)) {
    return String(limite);
  }

  return valor === 0 ? 'Bloqueado' : `${formatar(valor)} por dia`;
}
