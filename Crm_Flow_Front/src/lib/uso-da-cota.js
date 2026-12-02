/**
 * @file Cálculo puro de níveis (normal, aviso >=80%, cheio >=100%) e texto percentual de cotas de uso.
 */
/**
 * Uso de uma cota em %: armazenamento (B5) e IA do mês (B7). Puro.
 *
 * O `percentual` vem do back cortado em 2 casas e nunca é recalculado aqui.
 * Aviso a partir de 80, alerta a partir de 100 (a cota pode estourar).
 *
 * @typedef {'normal' | 'aviso' | 'cheio'} NivelDoUso
 */

export const LIMITE_AVISO = 80;
export const LIMITE_CHEIO = 100;

const numero = (valor) => (typeof valor === 'number' && Number.isFinite(valor) ? valor : null);

/**
 * Sem número, `normal`: nunca inventa um alerta.
 *
 * @param {unknown} percentual
 * @returns {NivelDoUso}
 */
export function nivelDoUso(percentual) {
  const valor = numero(percentual);

  if (valor === null || valor < LIMITE_AVISO) {
    return 'normal';
  }

  return valor >= LIMITE_CHEIO ? 'cheio' : 'aviso';
}

/** Largura da barra, de 0 a 100. @param {unknown} percentual */
export function larguraDaBarra(percentual) {
  const valor = numero(percentual);

  return valor === null ? 0 : Math.min(Math.max(valor, 0), 100);
}

/** "53,69%", como vem; sem número, "—". @param {unknown} percentual */
export function textoDoPercentual(percentual) {
  const valor = numero(percentual);

  return valor === null
    ? '—'
    : `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 }).format(valor)}%`;
}
