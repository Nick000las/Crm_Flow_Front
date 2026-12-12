/**
 * @file API pública da página de status (M4), sem sessão nem cookie: estado atual, histórico de
 * 90 dias, incidente, feed Atom e inscrição (o aviso por e-mail só começa na M6).
 */
import { API_BASE_URL, apiRequest } from '@/services/api';

const SEM_COOKIE = Object.freeze({ credentials: 'omit' });
const BASE = '/public/status';

/** URL absoluta do feed, para `<link rel="alternate">` e o link visível. */
export const URL_DO_FEED = `${API_BASE_URL}${BASE}/feed.atom`;

/** `{ geral, componentes, incidentes, manutencoes, atualizadoEm }`. */
export function obterStatus(options) {
  return apiRequest(BASE, { ...SEM_COOKIE, ...options });
}

/** `{ componentes: [{ chave, nome, disponibilidade, dias }], incidentes }`, 90 dias. */
export function obterHistorico(options) {
  return apiRequest(`${BASE}/historico`, { ...SEM_COOKIE, ...options });
}

/** Um incidente com a linha do tempo. @param {string} id */
export function obterIncidente(id, options) {
  return apiRequest(`${BASE}/incidentes/${encodeURIComponent(id)}`, { ...SEM_COOKIE, ...options });
}

/** 202 sempre: não revela se o e-mail já estava inscrito. @param {string} email */
export function inscrever(email) {
  return apiRequest(`${BASE}/inscricoes`, { ...SEM_COOKIE, method: 'POST', json: { email } });
}

/** 200 sempre. @param {string} token */
export function cancelarInscricao(token) {
  return apiRequest(`${BASE}/inscricoes/cancelar`, {
    ...SEM_COOKIE,
    method: 'POST',
    json: { token },
  });
}
