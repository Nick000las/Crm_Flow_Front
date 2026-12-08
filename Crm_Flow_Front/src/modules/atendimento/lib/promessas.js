/**
 * @file Regras puras das promessas proibidas: comparação sem caixa e acento, validação de um termo
 * novo e erro de campo devolvido pelo back.
 */

/** Tag HTML ou comentário; quebra de linha (o mesmo corte do schema do back). */
const PADRAO_PROIBIDO = /<\/?[a-zA-Z][^>]*>|<!--|[\r\n]/u;

/** Mesma normalização do back: "Frete grátis" e "frete  gratis" são o mesmo termo. */
export function normalizarPromessa(texto) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/gu, ' ').trim();
}

/**
 * Mensagem de erro do termo novo, ou `null`. Só retorno antes do envio; quem decide é a API.
 *
 * @param {string} texto
 * @param {string[]} lista  os termos já na lista
 * @param {{ itens: number, caracteresMin: number, caracteresMax: number }} limites
 * @returns {string | null}
 */
export function validarPromessa(texto, lista, { itens, caracteresMin, caracteresMax }) {
  const termo = texto.trim();

  if (termo.length < caracteresMin || termo.length > caracteresMax) {
    return `Cada promessa tem de ${caracteresMin} a ${caracteresMax} caracteres.`;
  }

  if (PADRAO_PROIBIDO.test(termo)) {
    return 'Use só texto numa linha, sem HTML.';
  }

  const chave = normalizarPromessa(termo);

  if (lista.some((item) => normalizarPromessa(item) === chave)) {
    return `“${termo}” já está na lista.`;
  }

  return lista.length >= itens ? `Cadastre até ${itens} promessas.` : null;
}

/** @param {string[]} a @param {string[]} b */
export function mesmasPromessas(a, b) {
  return a.length === b.length && a.every((item, indice) => item === b[indice]);
}

/**
 * Erro do 400 no campo `promessas` (lista toda ou um item, como `promessas.2`).
 *
 * @param {{ fields?: Record<string, string[]> } | null | undefined} erro
 * @returns {string | null}
 */
export function erroDasPromessas(erro) {
  const campo = Object.entries(erro?.fields ?? {}).find(([nome]) => nome.startsWith('promessas'));

  return campo?.[1]?.[0] ?? null;
}
