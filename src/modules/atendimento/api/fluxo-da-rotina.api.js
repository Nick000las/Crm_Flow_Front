/**
 * @file Cliente HTTP do fluxo (canvas) das rotinas do bot: catálogo, prévia, conversão, rascunho e
 * publicação. Só DONO com a flag `atendimento.ia`.
 */

/**
 * @typedef {{ codigo: string, mensagem: string, noId: string | null, arestaId: string | null,
 *   campo: string | null }} ItemDoFluxo
 * @typedef {{ grafo: object | null, conteudo: object | null, versaoBase: number, revisao: number,
 *   desatualizado: boolean, pendencias: ItemDoFluxo[], avisos: ItemDoFluxo[],
 *   atualizadoEm: string, atualizadoPor: { id: string, nome: string } | null }} Rascunho
 */

const BASE = '/atendimento/configuracao/rotinas';

/** @param {string} id */
const caminho = (id) => `${BASE}/${encodeURIComponent(id)}`;

export function obterCatalogoDoFluxo(authApi, options) {
  return authApi.get(`${BASE}/catalogo-do-fluxo`, options);
}

export function preverFluxo(authApi, grafo, options) {
  return authApi.post(`${BASE}/fluxo/previa`, { grafo }, options);
}

/** @param {'ia' | 'simples'} modo */
export function converterRotina(authApi, id, modo) {
  return authApi.post(`${caminho(id)}/converter`, { modo });
}

export function obterRascunhoDaRotina(authApi, id, options) {
  return authApi.get(`${caminho(id)}/rascunho`, options);
}

/** `corpo`: `{ grafo | conteudo, revisao, versaoLida }` (revisão 0 cria, sobre a versão lida). */
export function salvarRascunhoDaRotina(authApi, id, corpo) {
  return authApi.put(`${caminho(id)}/rascunho`, corpo);
}

export function descartarRascunhoDaRotina(authApi, id) {
  return authApi.delete(`${caminho(id)}/rascunho`);
}

/** `corpo`: `{ revisao, confirmarAvisos }`. */
export function publicarRotina(authApi, id, corpo) {
  return authApi.post(`${caminho(id)}/publicar`, corpo);
}
