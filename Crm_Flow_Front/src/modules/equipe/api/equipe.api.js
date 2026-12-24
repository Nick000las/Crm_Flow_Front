/**
 * @file Equipe da empresa (U1): lista, convites, papel, desativar, reativar e histórico. Só o DONO; o
 * suporte só lê.
 */

/**
 * @typedef {'ativo' | 'convidado' | 'vencido' | 'desativado'} Situacao
 *
 * @typedef {{
 *   id: string,
 *   nome: string,
 *   email: string,
 *   role: 'DONO' | 'OPERADOR',
 *   situacao: Situacao,
 *   criadoEm: string,
 *   convite: {
 *     enviadoEm: string,
 *     expiraEm: string,
 *     envio: 'pendente' | 'enviado' | 'falhou' | null,
 *     convidadoPor: { id: string, nome: string } | null,
 *   } | null,
 * }} Pessoa
 *
 * @typedef {{ email: string, nome?: string, role: string }} Convite
 * @typedef {{ email: string, resultado: string, usuarioId: string | null }} ResultadoDoConvite
 *
 * @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi
 */

const CAMINHO = '/equipe';

const daPessoa = (id) => `${CAMINHO}/${encodeURIComponent(id)}`;

/** @param {AuthApi} authApi @param {string} query @param {{ signal?: AbortSignal }} [options] */
export function listarEquipe(authApi, query, options) {
  return authApi.get(`${CAMINHO}?${query}`, options);
}

/** @param {AuthApi} authApi @param {string} query @param {{ signal?: AbortSignal }} [options] */
export function listarHistorico(authApi, query, options) {
  return authApi.get(`${CAMINHO}/historico?${query}`, options);
}

/** 200 mesmo com recusas. @param {AuthApi} authApi @param {Convite[]} convites @returns {Promise<{ resultados: ResultadoDoConvite[] }>} */
export function convidar(authApi, convites) {
  return authApi.post(`${CAMINHO}/convites`, { convites });
}

/** @param {AuthApi} authApi @param {string} id @returns {Promise<Pessoa>} */
export function reenviarConvite(authApi, id) {
  return authApi.post(`${daPessoa(id)}/convite/reenviar`);
}

/** @param {AuthApi} authApi @param {string} id @returns {Promise<{ id: string }>} */
export function cancelarConvite(authApi, id) {
  return authApi.delete(`${daPessoa(id)}/convite`);
}

/** @param {AuthApi} authApi @param {string} id @param {{ nome?: string, role?: string }} mudancas @returns {Promise<Pessoa>} */
export function editarPessoa(authApi, id, mudancas) {
  return authApi.patch(daPessoa(id), mudancas);
}

/** @param {AuthApi} authApi @param {string} id @returns {Promise<Pessoa>} */
export function desativarPessoa(authApi, id) {
  return authApi.post(`${daPessoa(id)}/desativar`);
}

/** @param {AuthApi} authApi @param {string} id @returns {Promise<Pessoa>} */
export function reativarPessoa(authApi, id) {
  return authApi.post(`${daPessoa(id)}/reativar`);
}
