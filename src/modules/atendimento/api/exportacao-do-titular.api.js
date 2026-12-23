/**
 * @file Cliente HTTP da exportação das conversas de um titular (S2-G11, LGPD): pedir, acompanhar e
 * baixar. Só DONO; o back confere de novo.
 */

/**
 * @typedef {{
 *   id: string, status: 'pendente' | 'pronta' | 'falhou', erroCodigo: string | null,
 *   contagens: { conversas: number, contatos: number, mensagens: number, midias: number } | null,
 *   criadaEm: string, concluidaEm: string | null,
 * }} PedidoDeExportacao
 */

/** @param {string} pessoaId */
const caminhoDaPessoa = (pessoaId) =>
  `/atendimento/pessoas/${encodeURIComponent(pessoaId)}/exportacoes`;

/**
 * Pede a exportação (202, `pendente`). O arquivo sai depois, em segundo plano.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} pessoaId
 * @returns {Promise<{ id: string, status: string }>}
 */
export function pedirExportacaoDoTitular(authApi, pessoaId) {
  return authApi.post(caminhoDaPessoa(pessoaId), {});
}

/**
 * Os últimos pedidos do titular, do mais novo para o mais antigo.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} pessoaId
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<PedidoDeExportacao[]>}
 */
export function listarExportacoesDoTitular(authApi, pessoaId, options) {
  return authApi.get(caminhoDaPessoa(pessoaId), options);
}

/**
 * URL assinada de download (só para pedido `pronta`), de vida curta.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} pessoaId
 * @param {string} exportacaoId
 * @returns {Promise<{ url: string, expiraEm: string }>}
 */
export function baixarExportacaoDoTitular(authApi, pessoaId, exportacaoId) {
  return authApi.get(`${caminhoDaPessoa(pessoaId)}/${encodeURIComponent(exportacaoId)}/download`);
}
