/**
 * @file Cliente HTTP do módulo `automacoes` (S2-F01, C15 v1): gatilhos por etapa do funil ("quando
 * o negócio entrar na etapa, criar tarefa e enviar template") e o histórico das execuções, com a
 * aprovação das ações em "Pede minha aprovação".
 */

/**
 * @typedef {'autonomo' | 'aprovacao' | 'desligado'} Autonomia
 *
 * @typedef {{ tipo: 'criar_tarefa', autonomia: Autonomia, titulo: string, notas: string | null,
 *   prazoEmDias: number, responsavelId: string | null }
 *   | { tipo: 'enviar_template', autonomia: Autonomia, templateId: string }} AcaoDoGatilho
 *
 * @typedef {{
 *   id: string,
 *   pipelineId: string,
 *   etapa: string,
 *   quando: 'entrou_na_etapa' | 'ganho' | 'sem_resposta' | 'data_do_campo' | 'sem_interacao',
 *   campo?: string,
 *   direcao?: 'antes' | 'depois',
 *   intervaloMinimoDias?: number,
 *   espera: { quantidade: number, unidade: 'horas' | 'dias' } | null,
 *   maximoDeFollowUps: number,
 *   nome: string | null,
 *   ativo: boolean,
 *   acoes: AcaoDoGatilho[],
 * }} GatilhoDeEtapa
 *
 * @typedef {{
 *   gatilhos: GatilhoDeEtapa[],
 *   mensagensPorPessoaPorDia: number,
 *   versao: number,
 *   atualizadoEm: string | null,
 *   atualizadoPor: string | null,
 *   opcoes: {
 *     funis: { id: string, nome: string, tipo: string, etapas: { chave: string, nome: string, categoria: string }[] }[],
 *     templates: { id: string, nome: string, idioma: string, categoria: string, corpo: string }[],
 *     camposDeData?: { chave: string, nome: string }[],
 *     autonomias: Autonomia[],
 *     travas: { mensagensPorPessoaTeto: number, lacoMinutos: number, aprovacaoHoras: number,
 *       esperaDoGanhoMaximaHoras: number, silencioMinimoHoras: number, silencioMaximoHoras: number,
 *       followUpsPadrao: number, followUpsTeto: number, reativacoesPorDia?: number },
 *   },
 * }} GatilhosDoFunil
 *
 * @typedef {{
 *   id: string,
 *   gatilhoId: string,
 *   acaoTipo: 'criar_tarefa' | 'enviar_template',
 *   acao: AcaoDoGatilho,
 *   pipelineId: string,
 *   etapa: string,
 *   oportunidadeId: string | null,
 *   pessoaId: string | null,
 *   quando: 'entrou_na_etapa' | 'ganho' | 'sem_resposta' | 'data_do_campo' | 'sem_interacao',
 *   campo?: string,
 *   direcao?: 'antes' | 'depois',
 *   intervaloMinimoDias?: number,
 *   executarEm: string | null,
 *   estado: 'processando' | 'agendada' | 'executada' | 'pulada' | 'falhou' | 'aguardando_aprovacao' | 'descartada',
 *   motivo: string | null,
 *   resultado: Record<string, unknown>,
 *   decididoPorId: string | null,
 *   criadaEm: string,
 *   venceEm: string | null,
 * }} ExecucaoDeAutomacao
 */

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} pipelineId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<GatilhosDoFunil>}
 */
export function obterGatilhosDoFunil(authApi, pipelineId, options) {
  return authApi.get(`/automacoes/gatilhos?pipelineId=${encodeURIComponent(pipelineId)}`, options);
}

/**
 * Troca os gatilhos do funil. `versaoAtual` é a versão lida (o back responde 409 se mudou).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} pipelineId
 * @param {{ gatilhos: object[], mensagensPorPessoaPorDia?: number, versaoAtual?: number }} corpo
 * @returns {Promise<GatilhosDoFunil>}
 */
export function salvarGatilhosDoFunil(authApi, pipelineId, corpo) {
  return authApi.put(`/automacoes/funis/${encodeURIComponent(pipelineId)}/gatilhos`, corpo);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ pipelineId?: string, estado?: string, limite?: number }} filtro
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: ExecucaoDeAutomacao[] }>}
 */
export function listarExecucoesDeAutomacao(authApi, filtro, options) {
  const busca = new URLSearchParams(
    Object.entries(filtro).filter(([, valor]) => valor !== undefined && valor !== null),
  );

  return authApi.get(`/automacoes/execucoes?${busca.toString()}`, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {'aprovar' | 'descartar'} decisao
 * @returns {Promise<ExecucaoDeAutomacao>}
 */
export function decidirExecucaoDeAutomacao(authApi, id, decisao) {
  return authApi.post(`/automacoes/execucoes/${encodeURIComponent(id)}/${decisao}`);
}
