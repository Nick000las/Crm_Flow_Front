/**
 * @file Cliente HTTP do tom e do nome do assistente no módulo Atendimento (S1-G04, RESP-01/02).
 */

/**
 * @typedef {{
 *   nomeAssistente: string,
 *   tom: 'formal' | 'neutro' | 'descontraido',
 *   limiteDoNome: number,
 *   tons: string[],
 * }} PersonaDoAssistente
 */

const BASE = '/atendimento/configuracao/persona';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PersonaDoAssistente>}
 */
export function obterPersona(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Grava nome e tom. Devolve a persona gravada.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ nomeAssistente: string, tom: string }} dados
 * @returns {Promise<PersonaDoAssistente>}
 */
export function definirPersona(authApi, dados) {
  return authApi.put(BASE, dados);
}
