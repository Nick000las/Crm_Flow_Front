/**
 * @file Cliente HTTP dos testes do bot (`/atendimento/configuracao/testes-do-bot`): casos com
 * resposta esperada, execução no simulador e publicação (S2-A16). Só DONO com a flag
 * `atendimento.ia`.
 */

/**
 * @typedef {{ direcao: 'entrada' | 'saida', texto: string }} MensagemDoCaso
 * @typedef {{
 *   contem: string[], naoContem: string[], ferramentasDeve: string[],
 *   ferramentasNaoDeve: string[], transbordar: boolean | null,
 * }} EsperadoDoCaso
 * @typedef {{
 *   id: string, titulo: string, mensagens: MensagemDoCaso[], esperado: EsperadoDoCaso,
 *   ativo: boolean, versao: number, atualizadoEm: string, atualizadoPorNome: string | null,
 * }} CasoDeTeste
 * @typedef {{ itens: CasoDeTeste[], limite: number, limiteDeTurnos: number }} ListaDeCasos
 * @typedef {{
 *   criterio: string, esperado: string, obtido: string, motivo: string,
 * }} FalhaDoCaso
 * @typedef {{
 *   casoId: string, titulo: string, aprovado: boolean, falhas: FalhaDoCaso[], ouro?: boolean,
 *   trecho: string | null, decisao: string | null, ferramentas: string[],
 * }} ResultadoDoCaso
 * @typedef {{
 *   id: string, tipo: 'manual' | 'publicacao', situacao: 'executando' | 'concluida' | 'interrompida',
 *   motivoInterrompida: string | null, total: number, aprovados: number, reprovados: number,
 *   chamadasIa: number, custoCentavos: number | null, resultados?: ResultadoDoCaso[],
 *   iniciadaEm: string, concluidaEm: string | null, iniciadaPorNome: string | null,
 * }} ExecucaoDeTeste
 * @typedef {{
 *   regra: string, severidade: 'bloqueia' | 'avisa', chave: string, titulo: string,
 *   oQue: string, porQue: string, comoCorrigir: string,
 *   onde: { tela: string, itemId: string | null, itemNome: string | null },
 * }} InconsistenciaDaConfiguracao
 * @typedef {{
 *   inconsistencias: InconsistenciaDaConfiguracao[], bloqueios: number, avisos: number,
 *   tudoCerto: boolean,
 * }} ConferenciaDaConfiguracao
 * @typedef {{
 *   id: string, execucaoId: string, total: number, aprovados: number, reprovados: number,
 *   confirmouReprovados: boolean, observacao: string | null, publicadaEm: string,
 *   publicadaPorNome: string | null,
 *   conferencia?: { bloqueios: number, avisos: number, confirmouAvisos: boolean,
 *     regras: string[] } | null,
 * }} PublicacaoDoBot
 * @typedef {{
 *   ultimaExecucao: ExecucaoDeTeste | null, execucoes: ExecucaoDeTeste[],
 *   publicacoes: PublicacaoDoBot[], totalDeCasos: number, emAndamento: boolean,
 * }} SituacaoDosTestes
 * @typedef {{
 *   id: string, titulo: string, porQue: string, mensagens: MensagemDoCaso[],
 *   esperado: EsperadoDoCaso, ouro: true,
 *   ativo: boolean, atualizadoEm: string | null, atualizadoPorNome: string | null,
 * }} CasoDeOuro
 * @typedef {{
 *   id: string, origem: 'simulador' | 'caso' | 'whatsapp', avaliacao: 'boa' | 'ruim', comentario: string | null,
 *   trechoDaResposta: string, casoReferencia: string | null, execucaoId: string | null,
 *   criadaEm: string, avaliadaPorNome: string | null,
 * }} AvaliacaoDeResposta
 * @typedef {{
 *   resumo: { total: number, boas: number, ruins: number, taxaDeAprovacao: number | null },
 *   ultimas: AvaliacaoDeResposta[],
 * }} AvaliacoesDosTestes
 * @typedef {{
 *   casosAtivos: number, casosDeOuro?: number, chamadasMinimas: number, chamadasMaximas: number,
 *   custoMedioPorChamadaCentavos: number | null,
 *   custoEstimadoCentavos: { minimo: number, maximo: number } | null, execucoesPorDia: number,
 * }} EstimativaDosTestes
 */

const BASE = '/atendimento/configuracao/testes-do-bot';

/** @param {string} id */
const caminhoDoCaso = (id) => `${BASE}/casos/${encodeURIComponent(id)}`;

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<SituacaoDosTestes>}
 */
export function obterSituacaoDosTestes(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<EstimativaDosTestes>}
 */
export function obterEstimativaDosTestes(authApi, options) {
  return authApi.get(`${BASE}/estimativa`, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ListaDeCasos>}
 */
export function listarCasosDeTeste(authApi, options) {
  return authApi.get(`${BASE}/casos`, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {object} corpo  `{ titulo, mensagens, esperado, ativo }`
 * @returns {Promise<CasoDeTeste>}
 */
export function criarCasoDeTeste(authApi, corpo) {
  return authApi.post(`${BASE}/casos`, corpo);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {object} corpo  o mesmo do POST mais `versao` (o back responde 409 se mudou)
 * @returns {Promise<CasoDeTeste>}
 */
export function editarCasoDeTeste(authApi, id, corpo) {
  return authApi.put(caminhoDoCaso(id), corpo);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {boolean} ativo
 * @returns {Promise<CasoDeTeste>}
 */
export function definirCasoAtivo(authApi, id, ativo) {
  return authApi.put(`${caminhoDoCaso(id)}/ativo`, { ativo });
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 */
export function apagarCasoDeTeste(authApi, id) {
  return authApi.delete(caminhoDoCaso(id));
}

/**
 * Abre a execução (roda em segundo plano) e devolve a execução `executando`. Gasta IA: só com
 * `confirmaCusto: true`, depois de o dono ver a estimativa.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ tipo?: 'manual' | 'publicacao' }} [opcoes]
 * @returns {Promise<ExecucaoDeTeste>}
 */
export function executarCasosDeTeste(authApi, { tipo = 'manual' } = {}) {
  return authApi.post(`${BASE}/execucoes`, { confirmaCusto: true, tipo });
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ExecucaoDeTeste>}
 */
export function obterExecucaoDeTeste(authApi, id, options) {
  return authApi.get(`${BASE}/execucoes/${encodeURIComponent(id)}`, options);
}

/**
 * "Verificar agora" (S2-AJ10): a conferência da configuração do bot. Não usa IA e não grava nada.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ConferenciaDaConfiguracao>}
 */
export function obterConferenciaDaConfiguracao(authApi, options) {
  return authApi.get(`${BASE}/conferencia`, options);
}

/**
 * `confirmarAvisos` é o "li os avisos" da conferência (S2-AJ10); o back recalcula a conferência e
 * recusa (409) se houver bloqueio ou aviso sem confirmação. Caso reprovado recusa de vez (409
 * `CASOS_REPROVADOS`, S2-AJ11): não há "publicar mesmo assim".
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ execucaoId: string, confirmarAvisos?: boolean, observacao?: string | null }} corpo
 * @returns {Promise<PublicacaoDoBot>}
 */
export function publicarBot(authApi, corpo) {
  return authApi.post(`${BASE}/publicacoes`, corpo);
}

/**
 * Os casos de ouro (do código) com o estado do tenant: ligado ou desligado.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<CasoDeOuro[]>}
 */
export function listarCasosDeOuro(authApi, options) {
  return authApi.get(`${BASE}/casos-de-ouro`, options);
}

/**
 * Liga ou desliga um caso de ouro. Desligar exige `confirmaDesligar: true`; sem ele o back
 * responde 409 com a explicação.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {{ ativo: boolean, confirmaDesligar?: boolean }} corpo
 * @returns {Promise<{ id: string, ativo: boolean, atualizadoEm: string }>}
 */
export function definirCasoDeOuro(authApi, id, { ativo, confirmaDesligar = false }) {
  return authApi.put(`${BASE}/casos-de-ouro/${encodeURIComponent(id)}/ativo`, {
    ativo,
    confirmaDesligar,
  });
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<AvaliacoesDosTestes>}
 */
export function obterAvaliacoesDosTestes(authApi, options) {
  return authApi.get(`${BASE}/avaliacoes`, options);
}

/**
 * O 👍/👎 de uma resposta (`corpoDaAvaliacao` monta o corpo).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {object} corpo
 * @returns {Promise<AvaliacaoDeResposta>}
 */
export function registrarAvaliacao(authApi, corpo) {
  return authApi.post(`${BASE}/avaliacoes`, corpo);
}

/**
 * O número de teste do dono no WhatsApp (S2-A17). Contrato NOVO, ainda não existe no back: o
 * back deve gravar a conversa desse número como teste (sem enviar ao cliente e sem gravar no CRM).
 *
 * @typedef {{ numero: string | null, cadastradoEm: string | null, cadastradoPorNome: string | null }} NumeroDeTeste
 * @typedef {{
 *   id: string, trechoDaResposta: string, recebidaEm: string,
 *   avaliacao: 'boa' | 'ruim' | null,
 * }} RespostaDoWhatsappDeTeste
 */

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<NumeroDeTeste>}
 */
export function obterNumeroDeTeste(authApi, options) {
  return authApi.get(`${BASE}/whatsapp-de-teste`, options);
}

/**
 * Cadastra (ou troca) o número de teste. `numero` vai só com dígitos e DDI 55
 * (`normalizarNumeroDeTeste`).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} numero
 * @returns {Promise<NumeroDeTeste>}
 */
export function definirNumeroDeTeste(authApi, numero) {
  return authApi.put(`${BASE}/whatsapp-de-teste`, { numero });
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 */
export function removerNumeroDeTeste(authApi) {
  return authApi.delete(`${BASE}/whatsapp-de-teste`);
}

/**
 * As últimas respostas do bot no número de teste, para o 👍/👎 de cada uma.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: RespostaDoWhatsappDeTeste[] }>}
 */
export function listarRespostasDoWhatsappDeTeste(authApi, options) {
  return authApi.get(`${BASE}/whatsapp-de-teste/respostas`, options);
}
