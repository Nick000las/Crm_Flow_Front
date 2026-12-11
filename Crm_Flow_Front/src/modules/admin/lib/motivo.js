/**
 * @file Regra do motivo exigido ao trocar o status ou a origem da cobrança de um tenant
 * (10 a 500 caracteres, contados sem os espaços das pontas, como o backend).
 */

export const MOTIVO_MIN = 10;
export const MOTIVO_MAX = 500;

/**
 * @param {string} texto
 * @returns {{ motivo: string } | { erro: string }}
 */
export function validarMotivo(texto) {
  const motivo = String(texto ?? '').trim();

  if (motivo.length < MOTIVO_MIN) {
    return { erro: `Escreva o motivo com pelo menos ${MOTIVO_MIN} caracteres.` };
  }

  if (motivo.length > MOTIVO_MAX) {
    return { erro: `O motivo pode ter no máximo ${MOTIVO_MAX} caracteres.` };
  }

  return { motivo };
}
