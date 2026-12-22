/**
 * @file Roteiro do assistente de onboarding (Negócio M8.4), só DONO. O back monta os passos e as
 * sugestões; salvar uma sugestão é na rota que ela indica (`salvarProposta`, do M8.2).
 */

/**
 * @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi
 * @typedef {import('@/modules/crm/api/assistente-configuracao.api').Proposta} Proposta
 *
 * @typedef {Omit<Proposta, 'textoOriginal'> | {
 *   situacao: 'impedida', texto: string, campo: string | null,
 * }} Sugestao  a pronta não tem `textoOriginal`: o DONO não escreveu nada
 *
 * @typedef {{
 *   alvo: string,
 *   titulo: string,
 *   modulo: string | null,
 *   link: string,
 *   descricao: string,
 *   pergunta: string,
 *   exemplos: string[],
 *   estado: 'feito' | 'pulado' | 'pendente',
 *   sugestoes: Sugestao[],
 * }} Passo
 *
 * @typedef {{
 *   assistente: { disponivel: boolean, motivo: string | null },
 *   passos: Passo[],
 *   proximo: string | null,
 *   pendencias: { chave: string, obrigatorio: boolean }[],
 * }} Roteiro
 */

const CAMINHO = '/onboarding/roteiro';

/** @param {AuthApi} authApi @param {{ signal?: AbortSignal }} [options] @returns {Promise<Roteiro>} */
export function buscarRoteiro(authApi, options) {
  return authApi.get(CAMINHO, options);
}

/** Depois disto o roteiro não abre mais sozinho. Repetir não muda nada. @param {AuthApi} authApi */
export function marcarRoteiroOferecido(authApi) {
  return authApi.post(`${CAMINHO}/oferecido`);
}

/** @param {AuthApi} authApi @param {string} alvo @param {boolean} pulado `false` retoma */
export function marcarPasso(authApi, alvo, pulado) {
  return authApi.put(`${CAMINHO}/passos/${encodeURIComponent(alvo)}`, { pulado });
}
