/**
 * @file API pública do link de autoagendamento (S3-B01) e da lista de espera por ele (S3-B02):
 * sem `Authorization` e sem cookie (`credentials: 'omit'`). O token vem da URL e não vai para
 * nenhum outro lugar. 404 = link indisponível (desligado, revogado ou inexistente, sem distinção).
 */
import { apiRequest } from '@/services/api';

/**
 * @typedef {{ id: string, nome: string, duracaoMinutos: number }} ServicoPublico
 *
 * @typedef {{
 *   empresa: { nome: string | null },
 *   escopo: { tipo: 'empresa' | 'unidade' | 'profissional', nome: string | null },
 *   fuso: string,
 *   servicos: ServicoPublico[],
 *   aviso: { versao: number, texto: string },
 *   listaDeEspera: ListaDeEsperaPublica | null,
 * }} AgendamentoPublico
 *
 * @typedef {{
 *   periodos: string[],
 *   diasMaximo: number,
 *   profissionais: { id: string, nome: string, servicoIds: string[] }[],
 *   comoFunciona: string,
 *   aviso: { versao: number, texto: string },
 * }} ListaDeEsperaPublica
 *
 * @typedef {{ inicio: string, data: string, hora: string, recursoId: string,
 *   recursoNome: string }} HorarioPublico
 */

const SEM_COOKIE = Object.freeze({ credentials: 'omit' });
const doToken = (token) => `/public/agendar/${encodeURIComponent(token)}`;

/**
 * @param {string} token
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<AgendamentoPublico>}
 */
export function obterAgendamentoPublico(token, options) {
  return apiRequest(doToken(token), { ...SEM_COOKIE, ...options });
}

/**
 * Só os horários livres do serviço, de `de` (AAAA-MM-DD) por até 7 dias.
 *
 * @param {string} token
 * @param {{ servicoId: string, de: string, dias: number }} consulta
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ fuso: string, horarios: HorarioPublico[] }>}
 */
export function listarHorariosPublicos(token, { servicoId, de, dias }, options) {
  const query = new URLSearchParams({ servicoId, de, dias: String(dias) });

  return apiRequest(`${doToken(token)}/horarios?${query}`, { ...SEM_COOKIE, ...options });
}

/**
 * 201 `{ agendado: true }`; 400 com `fields`; 409 horário tomado ou recusa genérica; 404 se o
 * link acabou; 429 com `retryAfter`.
 *
 * @param {string} token
 * @param {object} corpo
 * @returns {Promise<{ agendado: true }>}
 */
export function reservarPublico(token, corpo) {
  return apiRequest(`${doToken(token)}/reservas`, { ...SEM_COOKIE, method: 'POST', json: corpo });
}

/**
 * Entra na lista de espera pelo link. 201 `{ naLista: true }`, sempre a mesma resposta; 400 com
 * `fields`; 409 recusa genérica ou serviço fora do escopo; 404 se o link acabou; 429.
 *
 * @param {string} token
 * @param {object} corpo
 * @returns {Promise<{ naLista: true }>}
 */
export function entrarNaEsperaPublica(token, corpo) {
  return apiRequest(`${doToken(token)}/lista-de-espera`, {
    ...SEM_COOKIE,
    method: 'POST',
    json: corpo,
  });
}
