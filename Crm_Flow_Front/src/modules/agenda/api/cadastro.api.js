/**
 * @file Cliente HTTP do cadastro da agenda (S3-A01): recursos, serviços (e quem os atende),
 * expediente semanal, bloqueios e as regras de antecedência e limite por dia (AG-06). Leitura é
 * de qualquer papel da equipe; escrever é do DONO e do MASTER (o back confere).
 */

/**
 * @typedef {{ id: string, tipo: 'profissional' | 'sala' | 'unidade', nome: string,
 *   descricao: string | null, usuarioId: string | null, unidadeId: string | null,
 *   ativo: boolean, criadoEm: string, atualizadoEm: string }} RecursoCadastrado
 *
 * @typedef {{ id: string, nome: string, descricao: string | null, duracaoMinutos: number,
 *   intervaloMinutos: number, ativo: boolean, recursoIds: string[], criadoEm: string,
 *   atualizadoEm: string }} ServicoCadastrado
 *
 * @typedef {{ id: string, recursoId: string | null, tipo: 'ferias' | 'feriado' | 'pontual',
 *   motivo: string | null, inicio: string, fim: string }} BloqueioCadastrado
 *
 * @typedef {{ antecedenciaMinimaMinutos: number, antecedenciaMaximaDias: number | null,
 *   limitePorDia: number | null }} RegraDeAgendamento
 *
 * @typedef {{ padrao: RegraDeAgendamento, padraoDoSistema: boolean,
 *   porRecurso: (RegraDeAgendamento & { recursoId: string })[] }} RegrasDaAgenda
 *
 * @typedef {{ itens: any[], total: number, pagina: number, porPagina: number }} Pagina
 */

/** @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi */

const id = encodeURIComponent;

/* ---------------------------------------------------------------- recursos */

/**
 * Todos os recursos (ativos e inativos), por tipo e nome.
 *
 * @param {AuthApi} authApi
 * @param {{ porPagina: number }} paginacao
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Pagina & { itens: RecursoCadastrado[] }>}
 */
export function listarRecursosDoCadastro(authApi, { porPagina }, options) {
  return authApi.get(`/agenda/recursos?porPagina=${porPagina}`, options);
}

/** @param {AuthApi} authApi @param {object} corpo  `{ tipo, nome, descricao, unidadeId, ativo }` */
export function criarRecurso(authApi, corpo) {
  return authApi.post('/agenda/recursos', corpo);
}

/** @param {AuthApi} authApi @param {string} recursoId @param {object} corpo  só o que muda */
export function editarRecurso(authApi, recursoId, corpo) {
  return authApi.patch(`/agenda/recursos/${id(recursoId)}`, corpo);
}

/** Recusa com 409 se o recurso já tem reservas (a saída é desativar). */
export function excluirRecurso(authApi, recursoId) {
  return authApi.delete(`/agenda/recursos/${id(recursoId)}`);
}

/* ---------------------------------------------------------------- serviços */

/**
 * @param {AuthApi} authApi
 * @param {{ porPagina: number }} paginacao
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Pagina & { itens: ServicoCadastrado[] }>}
 */
export function listarServicosDoCadastro(authApi, { porPagina }, options) {
  return authApi.get(`/agenda/servicos?porPagina=${porPagina}`, options);
}

/** @param {AuthApi} authApi @param {object} corpo  `{ nome, descricao, duracaoMinutos, intervaloMinutos, ativo }` */
export function criarServico(authApi, corpo) {
  return authApi.post('/agenda/servicos', corpo);
}

/** @param {AuthApi} authApi @param {string} servicoId @param {object} corpo */
export function editarServico(authApi, servicoId, corpo) {
  return authApi.patch(`/agenda/servicos/${id(servicoId)}`, corpo);
}

export function excluirServico(authApi, servicoId) {
  return authApi.delete(`/agenda/servicos/${id(servicoId)}`);
}

/** Troca a lista inteira de quem atende o serviço. */
export function definirRecursosDoServico(authApi, servicoId, recursoIds) {
  return authApi.put(`/agenda/servicos/${id(servicoId)}/recursos`, { recursoIds });
}

/* -------------------------------------------------------------- expediente */

/**
 * @param {AuthApi} authApi
 * @param {string} recursoId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ intervalos: { diaSemana: number, inicio: string, fim: string }[] }>}
 */
export function obterExpediente(authApi, recursoId, options) {
  return authApi.get(`/agenda/recursos/${id(recursoId)}/expediente`, options);
}

/** Troca o expediente inteiro. @param {{ intervalos: object[] }} corpo */
export function definirExpediente(authApi, recursoId, corpo) {
  return authApi.put(`/agenda/recursos/${id(recursoId)}/expediente`, corpo);
}

/* --------------------------------------------------------------- bloqueios */

/**
 * Bloqueios do mais recente ao mais antigo. `de` (ISO) traz só os que ainda não terminaram.
 *
 * @param {AuthApi} authApi
 * @param {{ recursoId?: string, de?: string, porPagina: number }} filtro
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<Pagina & { itens: BloqueioCadastrado[] }>}
 */
export function listarBloqueios(authApi, { recursoId, de, porPagina }, options) {
  const query = new URLSearchParams({ porPagina: String(porPagina) });

  if (recursoId) {
    query.set('recursoId', recursoId);
  }

  if (de) {
    query.set('de', de);
  }

  return authApi.get(`/agenda/bloqueios?${query}`, options);
}

/** @param {AuthApi} authApi @param {object} corpo  `{ recursoId, tipo, motivo, inicio, fim }` */
export function criarBloqueio(authApi, corpo) {
  return authApi.post('/agenda/bloqueios', corpo);
}

export function excluirBloqueio(authApi, bloqueioId) {
  return authApi.delete(`/agenda/bloqueios/${id(bloqueioId)}`);
}

/* ------------------------------------------------------------------ regras */

/**
 * A regra da empresa e as exceções por recurso.
 *
 * @param {AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<RegrasDaAgenda>}
 */
export function obterRegras(authApi, options) {
  return authApi.get('/agenda/regras', options);
}

/** @param {AuthApi} authApi @param {RegraDeAgendamento} regra */
export function definirRegraDaEmpresa(authApi, regra) {
  return authApi.put('/agenda/regras', regra);
}

export function definirRegraDoRecurso(authApi, recursoId, regra) {
  return authApi.put(`/agenda/recursos/${id(recursoId)}/regras`, regra);
}

export function removerRegraDoRecurso(authApi, recursoId) {
  return authApi.delete(`/agenda/recursos/${id(recursoId)}/regras`);
}
