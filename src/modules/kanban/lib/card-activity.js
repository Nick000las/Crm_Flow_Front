/**
 * @file Regras do histórico do card: o que é reordenação e como agrupar eventos repetidos.
 */

// Reordenações seguidas da mesma pessoa em poucos minutos viram uma linha só.
const JANELA_AGRUPAR_MS = 10 * 60 * 1000;

/**
 * `card.move` com `novaOrdem` é reordenação dentro da mesma coluna; sem ela, troca de etapa.
 *
 * @param {{ action: string, details?: { novaOrdem?: number } | null }} row
 */
export const reordenou = (row) =>
  row.action === 'card.move' && row.details?.novaOrdem !== undefined;

/**
 * Junta reordenações consecutivas da mesma pessoa; o resto fica como veio (mais recente primeiro).
 *
 * @template {{ action: string, autor?: string | null, createdAt: string, details?: object | null }} T
 * @param {T[]} rows
 * @returns {{ row: T, vezes: number, ultimo: string }[]}
 */
export function agruparAtividades(rows) {
  return rows.reduce((grupos, row) => {
    const anterior = grupos.at(-1);

    if (
      anterior &&
      reordenou(row) &&
      reordenou(anterior.row) &&
      anterior.row.autor === row.autor &&
      new Date(anterior.ultimo).getTime() - new Date(row.createdAt).getTime() <= JANELA_AGRUPAR_MS
    ) {
      anterior.vezes += 1;
      anterior.ultimo = row.createdAt;

      return grupos;
    }

    grupos.push({ row, vezes: 1, ultimo: row.createdAt });

    return grupos;
  }, []);
}
