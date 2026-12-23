/**
 * @file Cliente HTTP das perguntas sem resposta (S2-C06): `/atendimento/conhecimento/lacunas`.
 * Só DONO com a flag `atendimento.ia`.
 */
/**
 * @typedef {'aberta' | 'ignorada' | 'resolvida'} SituacaoDaLacuna
 * @typedef {{
 *   id: string, pergunta: string, total: number, situacao: SituacaoDaLacuna,
 *   primeiraVez: string, ultimaVez: string,
 *   nosUltimosSeteDias: number, nosUltimosTrintaDias: number, reaberta: boolean,
 * }} LacunaDaBase
 * @typedef {{
 *   itens: LacunaDaBase[],
 *   resumo: { abertas: number, ignoradas: number, resolvidas: number },
 *   retencaoDias: number,
 * }} ListaDeLacunas
 */

const BASE = '/atendimento/conhecimento/lacunas';

/** Ações do dono sobre um grupo (o segmento da URL). */
export const ACOES_DA_LACUNA = Object.freeze({
  IGNORAR: 'ignorar',
  RESOLVER: 'resolver',
  REABRIR: 'reabrir',
});

/**
 * A lista ordenada (mais frequente nos últimos 30 dias primeiro) e o resumo por situação.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {SituacaoDaLacuna} situacao
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ListaDeLacunas>}
 */
export function listarLacunas(authApi, situacao, options) {
  return authApi.get(`${BASE}?situacao=${encodeURIComponent(situacao)}`, options);
}

/**
 * Ignora, marca como já respondida ou reabre. 404 se a pergunta já saiu (retenção).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {string} acao  `ACOES_DA_LACUNA`
 */
export function decidirLacuna(authApi, id, acao) {
  return authApi.post(`${BASE}/${encodeURIComponent(id)}/${acao}`, {});
}

/**
 * A resposta vira um documento TXT da base e a pergunta é marcada como respondida. Se o documento
 * não puder ser processado (`documento.estado === 'erro'`), a pergunta continua aberta.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {{ titulo: string, texto: string, validoAte?: string | null }} corpo
 * @returns {Promise<{ documento: { estado: string }, lacuna: { id: string, situacao: string } }>}
 */
export function criarDocumentoDaLacuna(authApi, id, corpo) {
  return authApi.post(`${BASE}/${encodeURIComponent(id)}/documento`, corpo);
}
