/**
 * @file Rotas do módulo Assinaturas (Negócio M9.1): opções, clientes, planos e add-ons (as mesmas
 * rotas em caminhos diferentes) e cupons. Dinheiro em centavos; o `PATCH` leva só o que mudou.
 */

/** @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi */

const BASE = '/assinaturas';
const id = (valor) => encodeURIComponent(valor);

/** @param {AuthApi} api */
export const buscarOpcoes = (api, options) => api.get(`${BASE}/opcoes`, options);

/** `{ itens, total, page, perPage }`. @param {AuthApi} api @param {string} query de `queryDosClientes` */
export const listarClientes = (api, query, options) =>
  api.get(`${BASE}/clientes?${query}`, options);

/** @param {AuthApi} api @param {string} clienteId */
export const buscarCliente = (api, clienteId, options) =>
  api.get(`${BASE}/clientes/${id(clienteId)}`, options);

/** @param {AuthApi} api @param {string} clienteId @param {object} corpo */
export const editarCliente = (api, clienteId, corpo) =>
  api.patch(`${BASE}/clientes/${id(clienteId)}`, corpo);

/** Lista simples, por nome. @param {AuthApi} api @param {'planos' | 'addons'} tipo */
export const listarItens = (api, tipo, incluirArquivados, options) =>
  api.get(`${BASE}/${tipo}?incluirArquivados=${Boolean(incluirArquivados)}`, options);

/** @param {AuthApi} api @param {'planos' | 'addons'} tipo */
export const criarItem = (api, tipo, corpo) => api.post(`${BASE}/${tipo}`, corpo);

/** @param {AuthApi} api @param {'planos' | 'addons'} tipo */
export const editarItem = (api, tipo, itemId, corpo) =>
  api.patch(`${BASE}/${tipo}/${id(itemId)}`, corpo);

/** Paginada, da mais nova para a mais antiga. @param {AuthApi} api @param {'planos' | 'addons'} tipo */
export const listarVersoes = (api, tipo, itemId, { pagina, tamanho }, options) =>
  api.get(`${BASE}/${tipo}/${id(itemId)}/versoes?page=${pagina}&perPage=${tamanho}`, options);

/** @param {AuthApi} api */
export const listarCupons = (api, { incluirArquivados, pagina, tamanho }, options) =>
  api.get(
    `${BASE}/cupons?page=${pagina}&perPage=${tamanho}&incluirArquivados=${Boolean(incluirArquivados)}`,
    options,
  );

/** @param {AuthApi} api */
export const criarCupom = (api, corpo) => api.post(`${BASE}/cupons`, corpo);

/** @param {AuthApi} api */
export const editarCupom = (api, cupomId, corpo) =>
  api.patch(`${BASE}/cupons/${id(cupomId)}`, corpo);
