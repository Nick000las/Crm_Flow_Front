/**
 * @file Assistente de configuração (Negócio M8.2), só DONO e fora de sessão de suporte. Ele só
 * propõe: quem grava é a rota da própria tela, indicada em `salvar`.
 */

/**
 * @typedef {{ autor: 'cliente' | 'assistente', texto: string }} MensagemDaConversa
 *
 * @typedef {{ texto: string, exemplo: { assunto?: string, texto: string } }} RetratoDaProposta
 *
 * @typedef {{
 *   situacao: 'proposta',
 *   acao: 'criar' | 'alterar',
 *   dados: Record<string, any>,
 *   sugeridos: string[],
 *   previa: RetratoDaProposta & { antes: RetratoDaProposta | null },
 *   salvar: { metodo: 'POST' | 'PUT', caminho: string },
 *   textoOriginal?: string,
 * }} Proposta  `alterar`: `dados` só com o que muda, e o id do item vem no fim de `salvar.caminho`
 *
 * @typedef {Proposta | {
 *   situacao: 'pergunta' | 'impedida' | 'nao_suportada',
 *   texto: string,
 *   campo?: string | null,
 * }} RespostaDoAssistente
 *
 * @typedef {{
 *   disponivel: boolean,
 *   motivo: string | null,
 *   alvos: { alvo: string, titulo: string, modulo: string | null,
 *     link: string, descricao: string, pergunta: string, exemplos: string[] }[],
 * }} AlvosDoAssistente  `modulo: null`: alvo do core (alertas da equipe)
 */

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<AlvosDoAssistente>}
 */
export function listarAlvosDoAssistente(authApi, options) {
  return authApi.get('/assistente/alvos', options);
}

/**
 * Um turno: a conversa vai inteira (1 a 20 mensagens, a última do cliente). Pode levar cerca de um
 * minuto e gasta o teto de IA da empresa: não repetir sozinho.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ alvo: string, mensagens: MensagemDaConversa[] }} corpo
 * @returns {Promise<RespostaDoAssistente>}
 */
export function pedirProposta(authApi, corpo) {
  return authApi.post('/assistente/propostas', corpo);
}

/**
 * Grava a proposta confirmada, na mesma rota do formulário da tela. A sugestão pronta do roteiro
 * (M8.4) não tem `textoOriginal`, e o campo não vai.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {Proposta} proposta
 */
export function salvarProposta(authApi, { salvar, dados, textoOriginal }) {
  const corpo = { ...dados, textoOriginal };

  return salvar.metodo === 'PUT'
    ? authApi.put(salvar.caminho, corpo)
    : authApi.post(salvar.caminho, corpo);
}
