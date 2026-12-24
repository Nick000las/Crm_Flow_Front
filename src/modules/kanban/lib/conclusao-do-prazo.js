/**
 * @file Quando oferecer "Concluir também o prazo?": o card chegou à última coluna, ou a uma de nome
 * "Concluído", com o prazo ainda em aberto.
 */
import { getCardDetails } from './card-details.js';

const NOME_DE_CONCLUIDO = /^(conclu[ií]d[oa]s?|finalizad[oa]s?|feit[oa]s?|pront[oa]s?)$/iu;

export const TEXTOS_DA_CONCLUSAO = Object.freeze({
  titulo: 'Concluir também o prazo?',
  descricao: (card, coluna, prazo) =>
    `“${card}” foi para ${coluna}, mas o prazo de ${prazo} continua em aberto. Sem concluir, o card pode aparecer como atrasado.`,
  confirmar: 'Concluir prazo',
  confirmando: 'Concluindo…',
  manter: 'Deixar em aberto',
  sucesso: 'Prazo concluído.',
});

/**
 * @param {{ id: string, nome: string }[]} colunas na ordem do quadro
 * @param {string} colunaId
 */
function ehColunaFinal(colunas, colunaId) {
  const coluna = colunas.find(({ id }) => id === colunaId);

  return Boolean(
    coluna &&
    colunas.length > 1 &&
    (colunas.at(-1) === coluna || NOME_DE_CONCLUIDO.test(coluna.nome.trim())),
  );
}

/**
 * @param {object} card como o back o devolveu depois de mover (a coluna pode já concluir sozinha)
 * @param {{ colunas: { id: string, nome: string }[], de: string, para: string }} movimento
 */
export function pedeConclusaoDoPrazo(card, { colunas, de, para }) {
  const { prazo, prazoConcluido } = getCardDetails(card);

  return (
    Boolean(prazo) && !prazoConcluido && ehColunaFinal(colunas, para) && !ehColunaFinal(colunas, de)
  );
}
