/**
 * @file Cliente HTTP da tela do dono para o link público de autoagendamento (S3-B01): listar,
 * ligar (cria na primeira vez), desligar e revogar. Só DONO e MASTER (o back confere).
 */

/**
 * @typedef {{ id: string, escopo: 'empresa' | 'unidade' | 'profissional',
 *   recurso: { id: string, nome: string, tipo: string, ativo: boolean } | null,
 *   ligado: boolean, url: string, criadoEm: string, atualizadoEm: string }} LinkDeAgendamento
 */

/** @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi */

const BASE = '/agenda/links-de-agendamento';

/**
 * @param {AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: LinkDeAgendamento[] }>}
 */
export function listarLinksDeAgendamento(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * @param {AuthApi} authApi
 * @param {{ escopo: string, recursoId?: string | null }} corpo
 * @returns {Promise<LinkDeAgendamento>}
 */
export function ligarLinkDeAgendamento(authApi, corpo) {
  return authApi.post(BASE, corpo);
}

/** @param {AuthApi} authApi @param {string} id @returns {Promise<LinkDeAgendamento>} */
export function desligarLinkDeAgendamento(authApi, id) {
  return authApi.post(`${BASE}/${encodeURIComponent(id)}/desligar`);
}

/** @param {AuthApi} authApi @param {string} id */
export function revogarLinkDeAgendamento(authApi, id) {
  return authApi.delete(`${BASE}/${encodeURIComponent(id)}`);
}
