/**
 * @file Cliente HTTP do envio de template pelo inbox (S1-F04, INB-12): aprovados do canal da
 * conversa, prévia das variáveis e envio.
 */
/**
 * @typedef {{
 *   id: string,
 *   nome: string,
 *   idioma: string,
 *   categoria: 'marketing' | 'utility',
 *   cabecalho: string | null,
 *   corpo: string,
 *   rodape: string | null,
 *   variaveis: { posicao: number, campo: string | null }[],
 *   botoes: { indice: number, tipo: string, texto: string, url?: string }[],
 * }} TemplateParaEnvio
 *
 * @typedef {{
 *   categoria: string,
 *   valores: Record<string, string>,
 *   pendentes: number[],
 * }} PreviaDoEnvio  `valores`: posição → texto do CRM; `pendentes`: posições para digitar
 */

/** @param {string} conversaId */
const base = (conversaId) => `/atendimento/conversas/${encodeURIComponent(conversaId)}/templates`;

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<TemplateParaEnvio[]>}
 */
export function listarTemplatesDaConversa(authApi, conversaId, options) {
  return authApi.get(base(conversaId), options);
}

/**
 * Não envia nem grava. Já recusa o que o envio recusaria (422 `MARKETING_RECUSADO` no opt-out).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {string} templateId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PreviaDoEnvio>}
 */
export function obterPreviaDoTemplate(authApi, conversaId, templateId, options) {
  return authApi.get(`${base(conversaId)}/${encodeURIComponent(templateId)}/previa`, options);
}

/**
 * 201 como o envio de mensagem. 409 `envio_repetido` para o mesmo texto em menos de um minuto.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} conversaId
 * @param {string} templateId
 * @param {{ valoresManuais?: Record<string, string>, valoresDosBotoes?: Record<string, string> }} corpo
 * @returns {Promise<{ mensagemId: string, envioEstado: string | null, erroMotivo: string | null }>}
 */
export function enviarTemplateNaConversa(authApi, conversaId, templateId, corpo) {
  return authApi.post(`${base(conversaId)}/${encodeURIComponent(templateId)}/enviar`, corpo);
}
