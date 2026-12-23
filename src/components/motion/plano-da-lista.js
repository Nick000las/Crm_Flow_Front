/**
 * @file Decide o que anima quando a ordem de uma lista muda. Sem DOM, para ser testável.
 */

/** Acima disto entrando ou saindo de uma vez (filtro, página, recarga), o bloco inteiro esmaece. */
export const MAXIMO_DE_TROCAS = 10;

/**
 * @param {string[]} antes
 * @param {string[]} depois
 * @param {{ entrar?: 'todos' | 'fim' | false }} [opcoes] `fim`: só o que chegou depois do último item
 *   conhecido (mensagens antigas carregadas no topo não animam); `false`: ninguém entra, nem em bloco
 * @returns {{ bloco: boolean, entram: string[], ficam: string[] }}
 */
export function planejarLista(antes, depois, { entrar = 'todos' } = {}) {
  const nada = { bloco: false, entram: [], ficam: [] };

  // Primeira carga e lista que esvaziou: quem anima é a tela.
  if (antes.length === 0 || depois.length === 0) {
    return nada;
  }

  const conhecidos = new Set(antes);
  const atuais = new Set(depois);
  const ficam = depois.filter((id) => conhecidos.has(id));
  const sairam = antes.filter((id) => !atuais.has(id)).length;
  const ultimoConhecido = depois.findLastIndex((id) => conhecidos.has(id));
  const novos = depois.filter(
    (id, indice) => !conhecidos.has(id) && (entrar !== 'fim' || indice > ultimoConhecido),
  );

  if (ficam.length === 0 || novos.length > MAXIMO_DE_TROCAS || sairam > MAXIMO_DE_TROCAS) {
    // Sem entrada própria, os itens já esmaecem sozinhos: o bloco somaria outra por cima.
    return { ...nada, bloco: entrar !== false };
  }

  return { bloco: false, entram: entrar ? novos : [], ficam };
}
