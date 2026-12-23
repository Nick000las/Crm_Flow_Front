/**
 * @file Cliente HTTP da agenda usado pela ficha e pelo painel da conversa (S2-B08): os
 * agendamentos de uma pessoa, agendar, remarcar, cancelar e as listas de apoio (recursos,
 * serviços e horários livres). Rotas finas sobre o C14 no back; módulo `agenda` e flag
 * `agenda.base`.
 */
/**
 * @typedef {{
 *   id: string,
 *   recursoId: string,
 *   recursoNome: string,
 *   servicoId: string | null,
 *   servicoNome: string | null,
 *   pessoaId: string | null,
 *   inicio: string,
 *   fim: string,
 *   estado: 'pendente_confirmacao' | 'confirmada' | 'cancelada',
 *   expiraEm: string | null,
 *   origem: 'bot' | 'equipe' | 'automacao' | 'link',
 *   criadoPorId: string | null,
 *   canceladaEm: string | null,
 *   motivoCancelamento: 'cliente' | 'equipe' | 'expirada' | null,
 * }} Reserva  `inicio` e `fim` em ISO 8601 UTC; mostrar no `fuso` do tenant
 *
 * @typedef {{ fuso: string, proximas: Reserva[], passadas: Reserva[] }} ReservasDaPessoa
 *
 * @typedef {{ id: string, nome: string, tipo: string, ativo: boolean }} RecursoDaAgenda
 *
 * @typedef {{ id: string, nome: string, duracaoMinutos: number, ativo: boolean,
 *   recursoIds: string[] }} ServicoDaAgenda
 *
 * @typedef {{ inicio: string, fim: string, data: string }} HorarioLivre  `data`: `AAAA-MM-DD` no
 *   fuso do tenant
 */

const pessoa = (id) => `/agenda/pessoas/${encodeURIComponent(id)}/reservas`;
const reserva = (id) => `/agenda/reservas/${encodeURIComponent(id)}`;

/**
 * Próximas (a mais próxima primeiro) e histórico (o mais recente primeiro). Pessoa oculta ao
 * papel ou de outro tenant é 404.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} pessoaId
 * @param {{ limite?: number }} [filtro]
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ReservasDaPessoa>}
 */
export function listarReservasDaPessoa(authApi, pessoaId, { limite } = {}, options) {
  return authApi.get(limite ? `${pessoa(pessoaId)}?limite=${limite}` : pessoa(pessoaId), options);
}

/**
 * As reservas vinculadas a um negócio, no mesmo formato da lista da pessoa (S3-A02). Negócio
 * oculto ao papel ou de outro tenant é 404.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} oportunidadeId
 * @param {{ limite?: number }} [filtro]
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ReservasDaPessoa>}
 */
export function listarReservasDaOportunidade(authApi, oportunidadeId, { limite } = {}, options) {
  const rota = `/agenda/oportunidades/${encodeURIComponent(oportunidadeId)}/reservas`;

  return authApi.get(limite ? `${rota}?limite=${limite}` : rota, options);
}

/**
 * Reserva CONFIRMADA pela equipe (201; 200 se a chave repetiu). 409 com `error.details.motivo`
 * quando o horário não está mais livre (`ocupado`, `fora_do_expediente`, `bloqueado`…).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ pessoaId: string, recursoId: string, servicoId: string, inicio: string,
 *   oportunidadeId?: string, chaveDeIdempotencia: string }} corpo
 * @returns {Promise<{ reserva: Reserva, criada: boolean, atividadeRegistrada: boolean }>}
 */
export function agendar(authApi, corpo) {
  return authApi.post('/agenda/reservas', corpo);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} reservaId
 * @returns {Promise<{ reserva: Reserva, mudou: boolean, atividadeRegistrada: boolean }>}
 */
export function cancelarReserva(authApi, reservaId) {
  return authApi.post(`${reserva(reservaId)}/cancelar`, {});
}

/**
 * Muda o início no mesmo recurso, mantendo a duração.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} reservaId
 * @param {string} inicio  ISO 8601 com fuso
 * @returns {Promise<{ reserva: Reserva, mudou: boolean, atividadeRegistrada: boolean }>}
 */
export function remarcarReserva(authApi, reservaId, inicio) {
  return authApi.post(`${reserva(reservaId)}/remarcar`, { inicio });
}

/**
 * Recursos ativos (profissional, sala ou unidade), por nome.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ porPagina: number }} filtro
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: RecursoDaAgenda[], total: number }>}
 */
export function listarRecursos(authApi, { porPagina }, options) {
  return authApi.get(`/agenda/recursos?ativo=true&porPagina=${porPagina}`, options);
}

/**
 * Serviços ativos, cada um com os `recursoIds` que o atendem.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ porPagina: number }} filtro
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: ServicoDaAgenda[], total: number }>}
 */
export function listarServicos(authApi, { porPagina }, options) {
  return authApi.get(`/agenda/servicos?ativo=true&porPagina=${porPagina}`, options);
}

/**
 * Horários livres do recurso para o serviço na janela `[de, ate)` (até 62 dias).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} recursoId
 * @param {{ servicoId: string, de: string, ate: string }} filtro
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ fuso: string, horarios: HorarioLivre[] }>}
 */
export function listarHorariosLivres(authApi, recursoId, { servicoId, de, ate }, options) {
  const query = new URLSearchParams({ servicoId, de, ate });

  return authApi.get(
    `/agenda/recursos/${encodeURIComponent(recursoId)}/horarios-livres?${query}`,
    options,
  );
}
