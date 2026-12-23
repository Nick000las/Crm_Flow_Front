/**
 * @file Cliente HTTP da autonomia do bot (`/atendimento/configuracao/ferramentas`, observação e teto
 * de desconto). Leitura para DONO e MASTER; gravação só para DONO; exige a flag `atendimento.ia`.
 */

/**
 * @typedef {{
 *   nome: string, titulo: string, explicacao: string, reversivel: boolean,
 *   autonomiaPadrao: 'sombra' | 'autonomo', autonomiaMaxima: 'sombra' | 'autonomo',
 *   autonomia: 'desligado' | 'bloqueado' | 'sombra' | 'autonomo',
 *   limite: null | 'sempre_pede_aprovacao' | 'irreversivel',
 *   casosQuePedemAprovacao: string | null, concedeDesconto: boolean,
 *   bloqueio: null | 'sem_teto_de_desconto',
 *   tipo?: 'ferramenta' | 'assunto', niveis?: string[], padrao?: boolean,
 *   semTetoParaFazerSozinho?: boolean,
 * }} FerramentaDeAutonomia  S3-A07: `tipo` assunto = preço ou desconto (nível próprio);
 *   `niveis` = os níveis que o item aceita; `padrao` = o dono ainda não escolheu
 * @typedef {{
 *   itens: FerramentaDeAutonomia[],
 *   observacao: { ligado: boolean, atualizadoEm: string | null, atualizadoPor: string | null },
 *   tetoDeDesconto: {
 *     percentualMaximo: number | null,
 *     porProduto: { produtoId: string, percentualMaximo: number }[],
 *     atualizadoEm: string | null, atualizadoPor: string | null,
 *   },
 * }} AutonomiaDoBot
 * @typedef {{
 *   id: string, ferramenta: string, de: string, para: string,
 *   por: { id: string, nome: string } | null, em: string,
 * }} MudancaDeAutonomia
 */

const BASE = '/atendimento/configuracao';
const FERRAMENTAS = `${BASE}/ferramentas`;

/**
 * Ações do bot com o nível atual, observação e teto de desconto. `itens` pode vir vazio.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<AutonomiaDoBot>}
 */
export function obterAutonomia(authApi, options) {
  return authApi.get(FERRAMENTAS, options);
}

/**
 * Muda o nível de uma ação (só DONO). 400 se passar do teto da ação; 404 se não existir.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} nome
 * @param {'desligado' | 'sombra' | 'autonomo'} autonomia
 * @returns {Promise<AutonomiaDoBot>}
 */
export function definirAutonomia(authApi, nome, autonomia) {
  return authApi.put(`${FERRAMENTAS}/${encodeURIComponent(nome)}`, { autonomia });
}

/**
 * Liga ou desliga o modo observação (só DONO).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {boolean} ligado
 * @returns {Promise<AutonomiaDoBot>}
 */
export function definirObservacao(authApi, ligado) {
  return authApi.put(`${BASE}/observacao`, { ligado });
}

/**
 * Define o teto de desconto (só DONO). `percentualMaximo: null` = sem teto (desconto proibido).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ percentualMaximo: number | null, porProduto?: { produtoId: string, percentualMaximo: number }[] }} corpo
 * @returns {Promise<AutonomiaDoBot>}
 */
export function definirTetoDeDesconto(authApi, corpo) {
  return authApi.put(`${BASE}/teto-desconto`, corpo);
}

/**
 * Quem mudou o nível de uma ação e quando, do mais recente ao mais antigo.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ limite?: number, signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: MudancaDeAutonomia[] }>}
 */
export function listarHistoricoDeAutonomia(authApi, { limite = 20, signal } = {}) {
  return authApi.get(`${FERRAMENTAS}/historico?limite=${limite}`, { signal });
}

/**
 * @typedef {{
 *   ferramenta: string, sugeridas: number, aprovadasSemEdicao: number, rejeitadas: number,
 *   semDecisao: number, taxaAprovacaoSemEdicao: number | null,
 *   motivosDaRejeicao: Record<string, number>,
 * }} MetricaDeAprovacao
 */

/**
 * A taxa de aprovação sem edição por ação do catálogo (aprovadas sem edição / sugeridas) na janela
 * (S2-A15). DONO e MASTER leem; o back isola por empresa.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ dias?: number, signal?: AbortSignal }} [options]
 * @returns {Promise<{ janelaDias: number, desde: string, itens: MetricaDeAprovacao[] }>}
 */
export function obterMetricasDeAprovacao(authApi, { dias = 30, signal } = {}) {
  return authApi.get(`${FERRAMENTAS}/metricas?dias=${dias}`, { signal });
}
