/**
 * @file Funções puras da seção "Campos coletados" (CFG-05): rascunho sobre o que o back devolveu.
 */

/**
 * @typedef {import('../api/campos.api.js').CampoDoBot} CampoDoBot
 * @typedef {Record<string, { coletar: boolean, obrigatorio: boolean }>} Alteracoes
 */

/**
 * Os campos do back com o que o dono mexeu por cima. Alteração de campo que não veio mais
 * (revogado no CRM) é ignorada.
 *
 * @param {CampoDoBot[]} campos
 * @param {Alteracoes} alteracoes
 * @returns {CampoDoBot[]}
 */
export function aplicarAlteracoes(campos, alteracoes) {
  return campos.map((campo) => ({ ...campo, ...alteracoes[campo.chave] }));
}

/**
 * Há diferença que mude o que seria gravado? Obrigatoriedade de campo desmarcado não conta.
 *
 * @param {CampoDoBot[]} salvos
 * @param {CampoDoBot[]} rascunho
 */
export function haAlteracoes(salvos, rascunho) {
  return JSON.stringify(paraGravar(salvos)) !== JSON.stringify(paraGravar(rascunho));
}

/**
 * @param {CampoDoBot[]} rascunho
 * @returns {{ chave: string, obrigatorio: boolean }[]}
 */
export function paraGravar(rascunho) {
  return rascunho
    .filter((campo) => campo.coletar)
    .map(({ chave, obrigatorio }) => ({ chave, obrigatorio }));
}
