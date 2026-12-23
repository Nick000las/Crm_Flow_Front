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

/** O CRM nunca deixa o bot gravar estes, mesmo liberados (espelha o back). */
const FORA_DA_COLETA = Object.freeze([
  'tags',
  'status',
  'funilEstagioId',
  'optOutMarketing',
  'usuarioResponsavelId',
  'leadScore',
  'primeiroNome',
]);

/**
 * Campos do CRM que o bot ainda não pode gravar, para liberar aqui mesmo. Sem a matriz (CRM fora
 * ou sem a coluna do bot), lista vazia.
 *
 * @param {{ papeis?: string[], campos?: { id: string, chave: string, label: string,
 *   acessos: Record<string, string> }[] } | undefined} permissoes
 * @param {{ chave: string }[]} liberados
 */
export function camposParaLiberar(permissoes, liberados) {
  if (!permissoes?.papeis?.includes('BOT')) {
    return [];
  }

  const jaNaLista = new Set(liberados.map((campo) => campo.chave));

  return permissoes.campos.filter(
    (campo) =>
      campo.acessos.BOT !== 'edit' &&
      !jaNaLista.has(campo.chave) &&
      !FORA_DA_COLETA.includes(campo.chave),
  );
}

/**
 * O mapa inteiro do bot (o PUT substitui o papel) com mais este campo para editar.
 *
 * @param {{ campos: { id: string, acessos: Record<string, string> }[] }} permissoes
 * @param {string} campoId
 */
export function liberacaoDoCampo(permissoes, campoId) {
  return Object.fromEntries(
    permissoes.campos.map((campo) => [campo.id, campo.id === campoId ? 'edit' : campo.acessos.BOT]),
  );
}
