/**
 * @file Cliente HTTP do horário de atendimento e dos feriados (`/atendimento/configuracao/horario`).
 */

/**
 * Horário de atendimento (EQP-01). Só DONO com a flag `atendimento.ia`. O fuso é o da empresa e
 * só é lido aqui.
 *
 * @typedef {{ inicio: string, fim: string }} Intervalo
 * @typedef {{ dia: number, intervalos: Intervalo[] }} DiaDoHorario  `dia`: 0 (domingo) a 6
 * @typedef {{ data: string, nome: string, repetir: boolean }} Feriado
 * @typedef {{
 *   fuso: string,
 *   semana: DiaDoHorario[],
 *   feriados: (Feriado & { id: string })[],
 *   limites: { intervalosPorDia: number, feriados: number, nomeDoFeriado: number },
 * }} HorarioDeAtendimento
 */

const BASE = '/atendimento/configuracao/horario';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<HorarioDeAtendimento>}
 */
export function obterHorario(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Troca o horário semanal inteiro; lista vazia apaga.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {DiaDoHorario[]} semana
 * @returns {Promise<HorarioDeAtendimento>}
 */
export function salvarSemana(authApi, semana) {
  return authApi.put(BASE, { semana });
}

/**
 * Troca a lista de feriados inteira.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {Feriado[]} feriados
 * @returns {Promise<HorarioDeAtendimento>}
 */
export function salvarFeriados(authApi, feriados) {
  return authApi.put(`${BASE}/feriados`, { feriados });
}
