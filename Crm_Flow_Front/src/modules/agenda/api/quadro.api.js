/**
 * @file Cliente HTTP da tela da agenda (S2-B03): o quadro por período e recurso, e cancelar com
 * motivo. Agendar, remarcar e a lista de horários livres reaproveitam `reservas.api.js`.
 */

/**
 * @typedef {import('./reservas.api.js').Reserva & { pessoaNome: string | null }} ReservaDaTela
 *
 * @typedef {{ data: string, diaSemana: number, inicio: string, fim: string }} DiaDoQuadro
 *   `inicio` e `fim`: os instantes (ISO) em que o dia local do tenant começa e termina
 *
 * @typedef {{ id: string, recursoId: string | null, tipo: 'ferias' | 'feriado' | 'pontual',
 *   motivo: string | null, inicio: string, fim: string,
 *   escopo: 'recurso' | 'unidade' | 'empresa' }} BloqueioDoQuadro
 *
 * @typedef {{ id: string, tipo: 'profissional' | 'sala' | 'unidade', nome: string,
 *   unidadeId: string | null, ativo: boolean,
 *   expediente: { diaSemana: number, inicio: string, fim: string }[],
 *   bloqueios: BloqueioDoQuadro[] }} RecursoDoQuadro  `diaSemana` 0 = domingo; "HH:MM" local
 *
 * @typedef {{ fuso: string, dias: DiaDoQuadro[], recursos: RecursoDoQuadro[],
 *   reservas: ReservaDaTela[], truncado: boolean }} Quadro
 */

/**
 * Tudo o que a grade precisa numa chamada: dias com início e fim no fuso do tenant, recursos
 * ativos com expediente e bloqueios, e as reservas (todos os estados) do período (até 31 dias).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ data: string, dias: number, recursoId?: string }} filtro  `data`: `AAAA-MM-DD`
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Quadro>}
 */
export function obterQuadro(authApi, { data, dias, recursoId }, options) {
  const query = new URLSearchParams({ data, dias: String(dias) });

  if (recursoId) {
    query.set('recursoId', recursoId);
  }

  return authApi.get(`/agenda/quadro?${query}`, options);
}

/**
 * Cancela com o motivo: o cliente pediu ou a própria equipe decidiu.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} reservaId
 * @param {'cliente' | 'equipe'} motivo
 * @returns {Promise<{ reserva: import('./reservas.api.js').Reserva, mudou: boolean }>}
 */
export function cancelarComMotivo(authApi, reservaId, motivo) {
  return authApi.post(`/agenda/reservas/${encodeURIComponent(reservaId)}/cancelar`, { motivo });
}
