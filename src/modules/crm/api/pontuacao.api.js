/**
 * @file Leitura da Pontuação da conversa (S2-E06): por pessoa (com a explicação) e em lote por ids
 * (só nota e faixa, para colunas de lista). A configuração é do módulo Atendimento. Pontuação é só
 * informação: nunca move etapa nem vai ao cliente.
 */

/**
 * @typedef {{ chave: string, rotulo: string, cor: 'cinza' | 'azul' | 'amarelo' | 'laranja' | 'verde' | 'vermelho' }} FaixaDaPontuacao
 * @typedef {{ score: number, faixa: FaixaDaPontuacao | null }} NotaDaPontuacao  o que a lista traz
 * @typedef {{ sinal: string, rotulo: string, pontos: number }} MotivoDaPontuacao
 * @typedef {NotaDaPontuacao & {
 *   leadId: string,
 *   explicacao: MotivoDaPontuacao[],
 *   tendencia: 'subiu' | 'caiu' | 'estavel' | null,
 *   historico: { score: number, em: string }[],
 *   calculadoEm: string,
 * }} PontuacaoDoLead  `null` na resposta = ainda sem conversa pontuada, recurso desligado ou anonimizada
 */

/** O back aceita até 100 ids por leitura em lote. */
export const LIMITE_DA_LEITURA_EM_LOTE = 100;

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} leadId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PontuacaoDoLead | null>}
 */
export function obterPontuacaoDaPessoa(authApi, leadId, options) {
  return authApi.get(`/crm/leads/${encodeURIComponent(leadId)}/pontuacao-da-conversa`, options);
}

/**
 * Só os ids que têm pontuação voltam em `itens`. Sem ids, nem chama o back.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string[]} leadIds até 100
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ itens: Record<string, NotaDaPontuacao> }>}
 */
export async function obterPontuacoesEmLote(authApi, leadIds, options) {
  const ids = [...new Set(leadIds)].slice(0, LIMITE_DA_LEITURA_EM_LOTE);

  if (ids.length === 0) {
    return { itens: {} };
  }

  const query = new URLSearchParams({ leadIds: ids.join(',') });

  return authApi.get(`/crm/pontuacao-da-conversa?${query}`, options);
}
