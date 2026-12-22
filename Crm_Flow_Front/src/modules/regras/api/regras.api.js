/**
 * @file Rotas das regras do tenant (M8.1), só DONO: regras com rascunho, prévia,
 * ativação, versões e restauração.
 */

/** @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi */

const BASE = '/regras';
const id = (valor) => encodeURIComponent(valor);

/** @param {AuthApi} api @param {string} [tipo] */
export const listarRegras = (api, tipo, options) =>
  api.get(tipo ? `${BASE}?tipo=${id(tipo)}` : BASE, options);

/** 201, rascunho. @param {AuthApi} api @param {{ tipo: string, nome: string, dados: unknown, textoOriginal?: string }} corpo */
export const criarRegra = (api, corpo) => api.post(BASE, corpo);

/** @param {AuthApi} api @param {{ nome?: string, dados: unknown, textoOriginal?: string }} corpo */
export const salvarRascunho = (api, regraId, corpo) =>
  api.put(`${BASE}/${id(regraId)}/rascunho`, corpo);

/** `{ sensivel, texto, exemplo, previaHash }`. @param {AuthApi} api */
export const obterPrevia = (api, regraId, options) =>
  api.get(`${BASE}/${id(regraId)}/previa`, options);

/** @param {AuthApi} api @param {string} [previaHash] */
export const ativarRegra = (api, regraId, previaHash) =>
  api.post(`${BASE}/${id(regraId)}/ativar`, previaHash ? { previaHash } : {});

/** Da mais nova para a mais antiga. @param {AuthApi} api */
export const listarVersoes = (api, regraId, options) =>
  api.get(`${BASE}/${id(regraId)}/versoes`, options);

/** @param {AuthApi} api @param {number} versao */
export const restaurarVersao = (api, regraId, versao) =>
  api.post(`${BASE}/${id(regraId)}/restaurar`, { versao });

/** `{ id }`. @param {AuthApi} api */
export const arquivarRegra = (api, regraId) => api.delete(`${BASE}/${id(regraId)}`);
