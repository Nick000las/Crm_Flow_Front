/**
 * @file Cliente HTTP da integração Google Calendar da agenda (`/agenda/google/*`). A conexão é por
 * usuário; a gravação de vínculo segue o papel (DONO/MASTER qualquer recurso, OPERADOR só o seu).
 */

/**
 * @typedef {{ pendentes: number, falhas: number }} SincronizacaoGoogle
 * @typedef {{
 *   id: string, recursoId: string, recursoNome: string, calendarioId: string,
 *   calendarioNome: string | null, sincronizacao: SincronizacaoGoogle,
 *   leitura: 'ok' | 'google_indisponivel' | null, lidoEm: string | null,
 * }} VinculoGoogle
 * @typedef {{
 *   configurado: boolean, mensagem: string | null,
 *   conexao: null | {
 *     estado: 'conectada' | 'reautorizar', contaGoogle: string | null,
 *     conectadaEm: string, ultimoErro: string | null,
 *   },
 *   vinculos: VinculoGoogle[],
 * }} EstadoGoogle
 * @typedef {{ id: string, nome: string, principal: boolean }} CalendarioGoogle
 */

const BASE = '/agenda/google';

/** @param {import('@/hooks/create-auth-session').AuthApi} authApi @returns {Promise<EstadoGoogle>} */
export function obterEstadoGoogle(authApi, options) {
  return authApi.get(`${BASE}/estado`, options);
}

/** Devolve `{ url }` da tela de autorização do Google. */
export function iniciarConexaoGoogle(authApi) {
  return authApi.post(`${BASE}/conectar`);
}

export function desconectarGoogle(authApi) {
  return authApi.delete(`${BASE}/conexao`);
}

/** @returns {Promise<{ calendarios: CalendarioGoogle[] }>} */
export function listarCalendariosGoogle(authApi, options) {
  return authApi.get(`${BASE}/calendarios`, options);
}

/** Recursos ativos da agenda (já existe no back). */
export function listarRecursosDaAgenda(authApi, options) {
  return authApi.get('/agenda/recursos?ativo=true&porPagina=100', options);
}

/** @returns {Promise<VinculoGoogle>} */
export function vincularCalendario(authApi, recursoId, calendarioId) {
  return authApi.put(`${BASE}/vinculos/${encodeURIComponent(recursoId)}`, { calendarioId });
}

export function desvincularCalendario(authApi, recursoId) {
  return authApi.delete(`${BASE}/vinculos/${encodeURIComponent(recursoId)}`);
}

/** @returns {Promise<{ reprocessadas: number }>} */
export function reprocessarSincronizacao(authApi) {
  return authApi.post(`${BASE}/sincronizacao/reprocessar`);
}
