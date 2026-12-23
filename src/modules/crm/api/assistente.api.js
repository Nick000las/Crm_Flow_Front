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

/**
 * @typedef {{ pipelineId: string, statusKey: string, valido: boolean, causa: string | null, atualizadoEm: string }} DestinoDaAcao
 * @typedef {{ acao: string, label: string, destino: DestinoDaAcao | null }} AcaoComDestino
 * @typedef {{ acoes: AcaoComDestino[] }} DestinosDoAssistente
 */

const DESTINOS = '/crm/configuracoes/assistente/destinos';

/**
 * Destino de cada ação com destino configurável (S1-B08). `destino: null` = não configurado.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<DestinosDoAssistente>}
 */
export function obterDestinosDoAssistente(authApi, options) {
  return authApi.get(DESTINOS, options);
}

/**
 * Grava o destino de uma ação. Responde a lista inteira.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} acao
 * @param {{ pipelineId: string, statusKey: string }} corpo
 * @returns {Promise<DestinosDoAssistente>}
 */
export function salvarDestinoDoAssistente(authApi, acao, corpo) {
  return authApi.put(`${DESTINOS}/${encodeURIComponent(acao)}`, corpo);
}

/**
 * Tira o destino: a ação volta a "não configurado". Responde a lista inteira.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} acao
 * @returns {Promise<DestinosDoAssistente>}
 */
export function removerDestinoDoAssistente(authApi, acao) {
  return authApi.delete(`${DESTINOS}/${encodeURIComponent(acao)}`);
}

/**
 * @typedef {{ pipelineId: string, etapa: string }} EtapaDoAceite
 * @typedef {{
 *   chave: string, valor: { etapas: EtapaDoAceite[] }, fonte: 'tenant' | 'padrao', versao: number,
 * }} ConfiguracaoDaEtapaDoAceite
 */

/** Configuração por tenant (S2-A18, rota genérica): a etapa do aceite do orçamento (S2-D04). */
const ETAPA_DO_ACEITE = '/configuracoes/crm.orcamentos.etapa_do_aceite';

/**
 * Para onde o negócio vai quando o cliente aceita o orçamento pela conversa, por funil.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ConfiguracaoDaEtapaDoAceite>}
 */
export function obterEtapaDoAceite(authApi, options) {
  return authApi.get(ETAPA_DO_ACEITE, options);
}

/**
 * Grava a lista inteira (só DONO). 409 quando `versaoAtual` não bate; 400 com o formato.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ valor: { etapas: EtapaDoAceite[] }, versaoAtual?: number }} corpo
 * @returns {Promise<ConfiguracaoDaEtapaDoAceite>}
 */
export function salvarEtapaDoAceite(authApi, corpo) {
  return authApi.put(ETAPA_DO_ACEITE, corpo);
}
