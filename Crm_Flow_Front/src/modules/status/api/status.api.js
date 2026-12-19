/**
 * @file API pública da página de status (M4), sem sessão nem cookie: estado atual, histórico de
 * 90 dias, incidente, feed Atom e inscrição com confirmação dupla por e-mail (M6).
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

/**
 * 202 para e-mail novo ou já inscrito (não revela qual); manda o e-mail de confirmação.
 * 503 `EMAIL_UNAVAILABLE` sem a chave dos links; 429 `RATE_LIMITED` depois de 5 por hora.
 *
 * @param {string} email
 */
export function inscrever(email) {
  return apiRequest(`${BASE}/inscricoes`, { ...SEM_COOKIE, method: 'POST', json: { email } });
}

/**
 * Link do e-mail de confirmação (vale 7 dias). `{ confirmado: false }` = link inválido, vencido ou
 * inscrição cancelada.
 *
 * @param {string} token
 * @returns {Promise<{ confirmado: boolean }>}
 */
export function confirmarInscricao(token) {
  return apiRequest(`${BASE}/inscricoes/confirmar`, {
    ...SEM_COOKIE,
    method: 'POST',
    json: { token },
  });
}

/** Descadastro pelo link do aviso: 200 `{ cancelado: true }` sempre. @param {string} token */
export function cancelarInscricao(token) {
  return apiRequest(`${BASE}/inscricoes/cancelar`, {
    ...SEM_COOKIE,
    method: 'POST',
    json: { token },
  });
}
