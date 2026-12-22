/**
 * @file Cliente HTTP dos lembretes da agenda (S2-B06 e S2-B07): a configuração
 * (`/atendimento/lembretes/configuracao`, só o DONO) e o estado dos lembretes e da anamnese de cada
 * reserva (`/atendimento/lembretes/reservas`, DONO e OPERADOR). Exige a flag `atendimento.inbox`.
 */

/**
 * @typedef {{
 *   nome: string, idioma: string, variaveis: string[], comBotoes: boolean,
 * }} TemplateDosLembretes
 * @typedef {{ formularioId: string, antecedenciaHoras: number }} AnamnesePadrao
 * @typedef {AnamnesePadrao & { servicoId: string, ativo: boolean }} AnamnesePorServico
 * @typedef {{
 *   lembrete: '24h' | '2h' | '24h_2h' | 'desligado',
 *   confirmacaoAtiva: boolean,
 *   templates: {
 *     confirmacao: TemplateDosLembretes | null,
 *     lembrete: TemplateDosLembretes | null,
 *     anamnese: TemplateDosLembretes | null,
 *   },
 *   anamnese: { padrao: AnamnesePadrao | null, servicos: AnamnesePorServico[] },
 * }} ConfiguracaoDosLembretes  o corpo do PUT
 * @typedef {{
 *   nome: string, idioma: string, categoria: string, corpo: string,
 *   variaveis: string[], botoes: string[], exemplo: string[],
 * }} TemplateSugerido
 * @typedef {{
 *   configurada: boolean,
 *   configuracao: ConfiguracaoDosLembretes,
 *   opcoes: {
 *     antecedencias: string[],
 *     variaveisPorTipo: Record<string, string[]>,
 *     horasDaAnamnese: { minimo: number, maximo: number },
 *   },
 *   templatesSugeridos: Record<'confirmacao' | 'lembrete' | 'anamnese', TemplateSugerido>,
 * }} LembretesDoTenant
 * @typedef {{
 *   estado: string, motivo: string | null, forma: string | null, enviadoEm: string | null,
 *   resposta: 'confirmou' | 'quer_remarcar' | null, respondidoEm: string | null,
 * }} EnvioDoLembrete
 * @typedef {{
 *   reservaId: string,
 *   confirmacao: EnvioDoLembrete | null,
 *   lembrete: EnvioDoLembrete | null,
 *   lembreteDuasHoras: EnvioDoLembrete | null,
 *   confirmadaPeloClienteEm: string | null,
 *   anamnese: { situacao: 'pendente' | 'enviada' | 'preenchida' | null, motivo: string | null },
 * }} EstadoDosLembretesDaReserva
 */

const BASE = '/atendimento/lembretes';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<LembretesDoTenant>}
 */
export function obterLembretes(authApi, options) {
  return authApi.get(`${BASE}/configuracao`, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {ConfiguracaoDosLembretes} corpo
 * @returns {Promise<LembretesDoTenant>}
 */
export function salvarLembretes(authApi, corpo) {
  return authApi.put(`${BASE}/configuracao`, corpo);
}

/**
 * Estado de até 50 reservas.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string[]} reservaIds
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<EstadoDosLembretesDaReserva[]>}
 */
export function listarEstadoDosLembretes(authApi, reservaIds, options) {
  const ids = reservaIds.map(encodeURIComponent).join(',');

  return authApi.get(`${BASE}/reservas?ids=${ids}`, options);
}
