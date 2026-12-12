/**
 * @file Regras puras dos exemplos prontos de rotina por segmento (S2-A13): os segmentos que o
 * dono pode escolher e o filtro da lista. Os textos dos exemplos moram no back.
 */

/** @type {readonly { chave: string, rotulo: string }[]} `todos` não filtra. */
export const SEGMENTOS_DOS_EXEMPLOS = Object.freeze([
  Object.freeze({ chave: 'todos', rotulo: 'Todos' }),
  Object.freeze({ chave: 'generico', rotulo: 'Para qualquer negócio' }),
  Object.freeze({ chave: 'clinica', rotulo: 'Clínica' }),
  Object.freeze({ chave: 'tatuagem', rotulo: 'Estúdio de tatuagem' }),
]);

/** @param {string | undefined} chave */
export const rotuloDoSegmento = (chave) =>
  SEGMENTOS_DOS_EXEMPLOS.find((item) => item.chave === chave)?.rotulo ?? 'Para qualquer negócio';

/**
 * @template {{ segmento?: string }} T
 * @param {T[]} modelos
 * @param {string} segmento  `todos` (ou vazio) devolve tudo
 * @returns {T[]}
 */
export function filtrarExemplos(modelos, segmento = 'todos') {
  if (!segmento || segmento === 'todos') {
    return modelos;
  }

  return modelos.filter((modelo) => (modelo.segmento ?? 'generico') === segmento);
}

/**
 * Só os segmentos que têm exemplo, para não oferecer filtro vazio. `todos` fica sempre que há mais
 * de um segmento.
 *
 * @param {{ segmento?: string }[]} modelos
 */
export function segmentosComExemplo(modelos) {
  const presentes = new Set(modelos.map((modelo) => modelo.segmento ?? 'generico'));
  const lista = SEGMENTOS_DOS_EXEMPLOS.filter(
    (item) => item.chave !== 'todos' && presentes.has(item.chave),
  );

  return lista.length > 1 ? [SEGMENTOS_DOS_EXEMPLOS[0], ...lista] : lista;
}
