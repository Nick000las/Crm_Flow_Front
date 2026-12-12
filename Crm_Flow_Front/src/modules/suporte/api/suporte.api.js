/**
 * @file Chamadas do DONO às rotas de acesso do suporte (M4): lista de pedidos, aprovar (podendo
 * reduzir), recusar, revogar e a trilha.
 */

const BASE = '/impersonacoes';
const doPedido = (id) => `${BASE}/${encodeURIComponent(id)}`;

/** Do mais recente ao mais antigo. @param {{ get: Function }} authApi */
export function listarPedidosDeAcesso(authApi, { signal } = {}) {
  return authApi.get(BASE, { signal });
}

/** `{}` aprova o pedido; `{ modo?, duracaoMinutos? }` reduz. 400 se aumentar. */
export function aprovarPedidoDeAcesso(authApi, id, corpo) {
  return authApi.post(`${doPedido(id)}/aprovar`, corpo);
}

export function recusarPedidoDeAcesso(authApi, id) {
  return authApi.post(`${doPedido(id)}/recusar`);
}

/** Efeito imediato: a próxima requisição do suporte já é recusada. */
export function revogarPedidoDeAcesso(authApi, id) {
  return authApi.post(`${doPedido(id)}/revogar`);
}

/** Base da trilha (o diálogo acrescenta a página). @param {string} id */
export function caminhoDaTrilha(id) {
  return `${doPedido(id)}/acoes`;
}
