/**
 * @file Cliente HTTP da lista de espera (S3-B02): as entradas da agenda (`/agenda/lista-de-espera`,
 * qualquer papel lê; DONO, MASTER e OPERADOR removem) e a configuração dos avisos
 * (`/atendimento/lista-de-espera/configuracao`, só o DONO, com a flag `atendimento.inbox`).
 */

/**
 * @typedef {'aguardando' | 'atendida' | 'removida' | 'expirada'} EstadoDaEntrada
 * @typedef {'manha' | 'tarde' | 'noite' | 'qualquer'} PeriodoDaEntrada
 * @typedef {{
 *   id: string, pessoaId: string, pessoaNome: string | null, conversaId: string | null,
 *   servicoId: string | null, servicoNome: string | null,
 *   recursoId: string | null, recursoNome: string | null,
 *   unidadeId: string | null, unidadeNome: string | null,
 *   dataDe: string, dataAte: string, periodo: PeriodoDaEntrada, estado: EstadoDaEntrada,
 *   origem: 'bot' | 'equipe' | 'link', expiraEm: string, avisos: number,
 *   ultimoAvisoEm: string | null, encerradaEm: string | null, reservaId: string | null,
 *   criadaEm: string,
 * }} EntradaDaLista
 * @typedef {{ fuso: string, itens: EntradaDaLista[], total: number, pagina: number,
 *   porPagina: number }} PaginaDaLista
 * @typedef {{ nome: string, idioma: string, variaveis: string[] }} TemplateDoAviso
 * @typedef {{
 *   avisosAtivos: boolean, lote: number, janelaRespostaMinutos: number, validadeDias: number,
 *   template: TemplateDoAviso | null,
 * }} ConfiguracaoDaLista  o corpo do PUT
 * @typedef {{ minimo: number, maximo: number }} Faixa
 * @typedef {{
 *   configurada: boolean,
 *   configuracao: ConfiguracaoDaLista,
 *   opcoes: { lote: Faixa, janelaRespostaMinutos: Faixa, validadeDias: Faixa, variaveis: string[] },
 *   templateSugerido: { nome: string, idioma: string, categoria: string, corpo: string,
 *     variaveis: string[], exemplo: string[] },
 * }} ConfiguracaoDaListaDoTenant
 */

/**
 * As entradas, as mais novas primeiro. Sem estado, só as que aguardam; `todas` traz as encerradas.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ estado?: EstadoDaEntrada | 'todas', pagina?: number, porPagina?: number }} filtro
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PaginaDaLista>}
 */
export function listarListaDeEspera(authApi, { estado, pagina, porPagina } = {}, options) {
  const query = new URLSearchParams();

  if (estado) {
    query.set('estado', estado);
  }

  if (pagina) {
    query.set('pagina', String(pagina));
  }

  if (porPagina) {
    query.set('porPagina', String(porPagina));
  }

  const sufixo = query.size > 0 ? `?${query}` : '';

  return authApi.get(`/agenda/lista-de-espera${sufixo}`, options);
}

/**
 * Tira a entrada da lista. Já encerrada: `mudou: false`.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} entradaId
 * @returns {Promise<{ entrada: EntradaDaLista, mudou: boolean }>}
 */
export function removerDaListaDeEspera(authApi, entradaId) {
  return authApi.post(`/agenda/lista-de-espera/${encodeURIComponent(entradaId)}/remover`, {});
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ConfiguracaoDaListaDoTenant>}
 */
export function obterConfiguracaoDaListaDeEspera(authApi, options) {
  return authApi.get('/atendimento/lista-de-espera/configuracao', options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {ConfiguracaoDaLista} corpo
 * @returns {Promise<ConfiguracaoDaListaDoTenant>}
 */
export function salvarConfiguracaoDaListaDeEspera(authApi, corpo) {
  return authApi.put('/atendimento/lista-de-espera/configuracao', corpo);
}
