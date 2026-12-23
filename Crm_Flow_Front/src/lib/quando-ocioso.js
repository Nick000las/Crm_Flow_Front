/**
 * @file Adia um trabalho até o navegador ficar ocioso (o Safari não tem `requestIdleCallback`).
 */
const ESPERA_SEM_SUPORTE_MS = 800;

/** @param {() => void} trabalho @returns {() => void} cancela, se ainda não rodou */
export function quandoOcioso(trabalho) {
  if (typeof window.requestIdleCallback !== 'function') {
    const espera = window.setTimeout(trabalho, ESPERA_SEM_SUPORTE_MS);

    return () => window.clearTimeout(espera);
  }

  const pedido = window.requestIdleCallback(trabalho);

  return () => window.cancelIdleCallback(pedido);
}
