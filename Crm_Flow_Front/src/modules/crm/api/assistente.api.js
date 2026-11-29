/**
 * @file Chamadas HTTP das ações configuráveis do Assistente (`crm.assistente`, DONO/MASTER).
 *
 * @typedef {{ acao: string, label: string, permitido: boolean }} AcaoLiberavel
 * @typedef {{ acao: string, label: string }} AcaoProibida
 * @typedef {{ liberaveis: AcaoLiberavel[], proibidas: AcaoProibida[] }} AcoesDoAssistente
 */

const BASE = '/crm/configuracoes/assistente/acoes';

/**
 * `liberaveis` na ordem da tela; `permitido: false` sem linha gravada.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<AcoesDoAssistente>}
 */
export function obterAcoesDoAssistente(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Parcial: só as ações enviadas mudam (ao menos uma). 400 em
 * `acoes.<acao>` (a ação tem pontos) ou `acoes`. Responde o estado novo.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {Record<string, boolean>} acoes
 * @returns {Promise<AcoesDoAssistente>}
 */
export function salvarAcoesDoAssistente(authApi, acoes) {
  return authApi.put(BASE, { acoes });
}
