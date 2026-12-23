/**
 * @file Cliente HTTP de "O que mais conta" (S2-E06), a configuração da Pontuação da conversa:
 * leitura (DONO e OPERADOR), gravação (só DONO, com `versaoAtual` para detectar quem salvou antes)
 * e prévia do efeito sem gravar (só DONO). A leitura por pessoa é do CRM (`crm/api/pontuacao.api`).
 */

/**
 * @typedef {'cinza' | 'azul' | 'amarelo' | 'laranja' | 'verde' | 'vermelho'} CorDaFaixa
 * @typedef {{ chave: string, rotulo: string, minimo: number, cor: CorDaFaixa }} FaixaConfigurada
 * @typedef {{ aPartirDeDias: number, pontos: number }} PassoSemResposta
 * @typedef {{
 *   base: number, campos: number, perguntouPreco: number, pediuOrcamento: number,
 *   pediuAgendamento: number, respondeuRapido: number, objecao: number, origemAnuncio: number,
 *   trocasPorMensagem: number, trocasMaximo: number,
 *   intencoes: Record<string, number>,
 *   semResposta: PassoSemResposta[],
 * }} PesosDaPontuacao  todo ponto vai de -50 a 50
 * @typedef {{ ativo: boolean, pesos: PesosDaPontuacao, faixas: FaixaConfigurada[] }} CorpoDaPontuacao
 * @typedef {CorpoDaPontuacao & {
 *   fonte: 'tenant' | 'padrao',
 *   versao: number,
 *   sinais: { chave: string, rotulo: string, descricao: string }[],
 *   padrao: CorpoDaPontuacao,
 * }} ConfiguracaoDaPontuacao
 * @typedef {{
 *   total: number,
 *   mudaram: number,
 *   media: { atual: number | null, previa: number | null },
 *   porFaixa: { chave: string, rotulo: string, cor: CorDaFaixa, atual: number, previa: number }[],
 * }} PreviaDaPontuacao
 */

const BASE = '/atendimento/configuracoes/pontuacao';

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ConfiguracaoDaPontuacao>}
 */
export function obterConfiguracaoDePontuacao(authApi, options) {
  return authApi.get(BASE, options);
}

/**
 * Grava a regra (só DONO). 409 quando `versaoAtual` não bate; 400 com mensagens por campo.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {CorpoDaPontuacao & { versaoAtual?: number }} corpo
 * @returns {Promise<ConfiguracaoDaPontuacao>}
 */
export function salvarConfiguracaoDePontuacao(authApi, corpo) {
  return authApi.put(BASE, corpo);
}

/**
 * Quantas pessoas ficariam em cada faixa hoje e com a mudança. Não grava.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {Omit<CorpoDaPontuacao, 'ativo'> & { ativo?: boolean }} corpo
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PreviaDaPontuacao>}
 */
export function preverPontuacao(authApi, corpo, options) {
  return authApi.post(`${BASE}/previa`, corpo, options);
}
