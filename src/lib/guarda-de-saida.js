/**
 * @file Guarda de saída da tela. A casca (busca rápida, atalhos, notificações, menu da conta) navega
 * por código e não conhece a tela aberta: a tela com alteração por salvar registra aqui quem pede a
 * confirmação, e a casca passa por ela antes de sair.
 */

/** @typedef {(acao: () => unknown, textos?: { confirmLabel?: string, pendingLabel?: string }) => void} Guarda */

/** @type {Set<Guarda>} */
const guardas = new Set();

/**
 * @param {Guarda} guarda recebe a ação e só a executa se a pessoa confirmar
 * @returns {() => void} desfaz o registro
 */
export function registrarGuardaDeSaida(guarda) {
  guardas.add(guarda);

  return () => guardas.delete(guarda);
}

/** Há uma tela aberta com alteração por salvar. */
export const temGuardaDeSaida = () => guardas.size > 0;

/**
 * Executa a ação já, ou depois da confirmação da tela que tem alteração por salvar.
 *
 * @type {Guarda}
 */
export function sairComGuarda(acao, textos) {
  const guarda = [...guardas].at(-1);

  if (guarda) {
    guarda(acao, textos);
  } else {
    acao();
  }
}
