/**
 * @file Rotas do módulo Assinaturas (Negócio M9.1, M9.2 e M9.4): opções, clientes, planos e add-ons (as
 * mesmas rotas em caminhos diferentes), cupons e assinaturas. Dinheiro em centavos; o `PATCH` leva só
 * o que mudou. Toda ação sobre uma assinatura responde a assinatura inteira.
 */

import { SITUACAO_ATIVO } from '../lib/cupons';

/** @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi */

const BASE = '/assinaturas';
const id = (valor) => encodeURIComponent(valor);

/** @param {AuthApi} api */
export const buscarOpcoes = (api, options) => api.get(`${BASE}/opcoes`, options);

/** `{ itens, total, page, perPage }`. @param {AuthApi} api @param {string} query de `queryDaLista` */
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

const POR_PAGINA_MAX = 100;

/** Todos os que ainda valem, de todas as páginas: a API não filtra por situação. @param {AuthApi} api */
export async function listarCuponsAtivos(api, options) {
  const ativos = [];
  let lidos = 0;

  for (let pagina = 1; ; pagina += 1) {
    const { itens, total } = await listarCupons(
      api,
      { incluirArquivados: false, pagina, tamanho: POR_PAGINA_MAX },
      options,
    );

    lidos += itens.length;
    ativos.push(...itens.filter(({ situacao }) => situacao === SITUACAO_ATIVO));

    if (itens.length === 0 || lidos >= total) {
      return ativos;
    }
  }
}

const ASSINATURAS = `${BASE}/assinaturas`;
const daAssinatura = (assinaturaId, resto = '') => `${ASSINATURAS}/${id(assinaturaId)}${resto}`;

/** Paginada, da mais nova para a mais antiga. @param {AuthApi} api @param {string} query de `queryDaLista` */
export const listarAssinaturas = (api, query, options) =>
  api.get(`${ASSINATURAS}?${query}`, options);

/** Com `proximaCobranca`. @param {AuthApi} api */
export const buscarAssinatura = (api, assinaturaId, options) =>
  api.get(daAssinatura(assinaturaId), options);

/** @param {AuthApi} api @param {'cobrancas' | 'eventos'} lista */
export const listarDaAssinatura = (api, assinaturaId, lista, { pagina, tamanho }, options) =>
  api.get(daAssinatura(assinaturaId, `/${lista}?page=${pagina}&perPage=${tamanho}`), options);

/** Não grava. @param {AuthApi} api */
export const previaDaContratacao = (api, corpo) => api.post(`${ASSINATURAS}/previa`, corpo);

/** @param {AuthApi} api */
export const contratar = (api, corpo) => api.post(ASSINATURAS, corpo);

/** Não grava. @param {AuthApi} api */
export const previaDaTroca = (api, assinaturaId, corpo) =>
  api.post(daAssinatura(assinaturaId, '/troca/previa'), corpo);

/** @param {AuthApi} api */
export const trocar = (api, assinaturaId, corpo) =>
  api.post(daAssinatura(assinaturaId, '/troca'), corpo);

/** @param {AuthApi} api @param {string} cupomId entra no lugar do atual */
export const aplicarCupom = (api, assinaturaId, cupomId) =>
  api.put(daAssinatura(assinaturaId, '/cupom'), { cupomId });

/** @param {AuthApi} api @param {{ voltaEm?: string }} corpo */
export const pausar = (api, assinaturaId, corpo) =>
  api.post(daAssinatura(assinaturaId, '/pausa'), corpo);

/** @param {AuthApi} api @param {{ motivo: string, quando?: string }} corpo */
export const cancelar = (api, assinaturaId, corpo) =>
  api.post(daAssinatura(assinaturaId, '/cancelamento'), corpo);

/**
 * Sempre o total da cobrança; não dá para desfazer.
 *
 * @param {AuthApi} api
 * @param {{ cobrancaId: string, corpo: { pagoEm: string, forma: string, observacao?: string } }} pagamento
 */
export const registrarPagamento = (api, assinaturaId, { cobrancaId, corpo }) =>
  api.post(daAssinatura(assinaturaId, `/cobrancas/${id(cobrancaId)}/pagamento`), corpo);

/** Desfaz o agendado; em `pausa`, também retoma. @param {AuthApi} api @param {'troca' | 'cupom' | 'pausa' | 'cancelamento'} acao */
export const desfazer = (api, assinaturaId, acao) =>
  api.delete(daAssinatura(assinaturaId, `/${acao}`));
