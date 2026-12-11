/**
 * @file Origem da cobrança do tenant (`manual` | `asaas`), como o backend grava; o front só
 * traduz o rótulo.
 */

const ORIGEM_LABELS = {
  manual: 'Manual',
  asaas: 'Asaas',
};

export const ORIGENS_COBRANCA = Object.keys(ORIGEM_LABELS);

/** Valor desconhecido aparece cru, em vez de sumir. @param {string | null | undefined} origem */
export function getOrigemCobrancaLabel(origem) {
  if (!origem) {
    return '—';
  }

  return ORIGEM_LABELS[origem] ?? origem;
}

/** Só há duas origens: a troca vai sempre para a outra. @param {string | null | undefined} atual */
export function outraOrigem(atual) {
  return atual === 'asaas' ? 'manual' : 'asaas';
}
