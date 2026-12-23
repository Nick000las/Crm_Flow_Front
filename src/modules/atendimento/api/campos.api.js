/**
 * @file Cliente HTTP dos campos que o bot coleta (`/atendimento/configuracao/campos`, CFG-05).
 */

/**
 * Só vêm campos liberados ao Assistente no CRM. `motivo` explica a lista vazia
 * (`assistente_desligado` ou `crm_indisponivel`); `podeGravar` é a ação "Editar pessoas".
 *
 * @typedef {{ chave: string, rotulo: string, tipo: string, sensivel: boolean,
 *   coletar: boolean, obrigatorio: boolean }} CampoDoBot
 * @typedef {{ motivo: string | null, podeGravar: boolean, limite: number,
 *   campos: CampoDoBot[] }} CamposDoBot
 */

const BASE = '/atendimento/configuracao/campos';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<CamposDoBot>}
 */
export function obterCamposDoBot(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Substitui a lista inteira; vazia = o bot não coleta nada.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ chave: string, obrigatorio: boolean }[]} campos
 * @returns {Promise<CamposDoBot>}
 */
export function salvarCamposDoBot(authApi, campos) {
  return authApi.put(BASE, { campos });
}
