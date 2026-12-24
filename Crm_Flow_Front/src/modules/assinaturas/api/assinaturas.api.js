/**
 * @file Rotas do módulo Assinaturas (Negócio M9.1 a M9.8): opções, clientes, planos e add-ons (as
 * mesmas rotas em caminhos diferentes), cupons e assinaturas. Dinheiro em centavos; o `PATCH` leva só
 * o que mudou. Toda ação sobre uma assinatura responde a assinatura inteira.
 */

import { SITUACAO_ATIVO } from '../lib/cupons';

/** @typedef {import('@/hooks/create-auth-session').AuthApi} AuthApi */

const BASE = '/assinaturas';
const id = (valor) => encodeURIComponent(valor);

/** @param {AuthApi} api */
export const buscarOpcoes = (api, options) => api.get(`${BASE}/opcoes`, options);

/** Do mais antigo ao mês atual. @param {AuthApi} api @param {number} meses */
export const buscarMetricas = (api, meses, options) =>
  api.get(`${BASE}/metricas?meses=${meses}`, options);

/** `{ itens, total, page, perPage }`. @param {AuthApi} api @param {string} query de `queryDaLista` */
export const listarClientes = (api, query, options) =>
  api.get(`${BASE}/clientes?${query}`, options);

/** @param {AuthApi} api @param {string} clienteId */
export const buscarCliente = (api, clienteId, options) =>
  api.get(`${BASE}/clientes/${id(clienteId)}`, options);

/** @param {AuthApi} api @param {string} clienteId @param {object} corpo */
export const editarCliente = (api, clienteId, corpo) =>
  api.patch(`${BASE}/clientes/${id(clienteId)}`, corpo);

/** Responde o cliente. @param {AuthApi} api @param {{ origem: string, cartaoAutomatico: boolean }} corpo sempre os dois */
export const configurarCobranca = (api, clienteId, corpo) =>
  api.put(`${BASE}/clientes/${id(clienteId)}/cobranca`, corpo);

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

/** Todos os que ainda valem; quase sempre cabem numa página. @param {AuthApi} api */
export async function listarCuponsAtivos(api, options) {
  const ativos = [];

  for (let pagina = 1; ; pagina += 1) {
    const { itens, total } = await api.get(
      `${BASE}/cupons?page=${pagina}&perPage=${POR_PAGINA_MAX}&situacao=${SITUACAO_ATIVO}`,
      options,
    );

    ativos.push(...itens);

    if (itens.length === 0 || ativos.length >= total) {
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

/** Empresas ativas sem assinatura, por nome (M9.8). @param {AuthApi} api @param {string} query de `queryDaLista` */
export const listarMigraveis = (api, query, options) =>
  api.get(`${BASE}/migracao?${query}`, options);

/** Não grava. @param {AuthApi} api */
export const previaDaMigracao = (api, corpo) => api.post(`${BASE}/migracao/previa`, corpo);

/** @param {AuthApi} api */
export const migrar = (api, corpo) => api.post(`${BASE}/migracao`, corpo);

/** Só até a primeira cobrança. @param {AuthApi} api @param {{ motivo: string }} corpo */
export const desfazerMigracao = (api, assinaturaId, corpo) =>
  api.post(daAssinatura(assinaturaId, '/migracao/desfazer'), corpo);

/** Lê o Asaas na hora e reenvia o que falhou (M9.3). @param {AuthApi} api */
export const atualizarNoAsaas = (api, assinaturaId) =>
  api.post(daAssinatura(assinaturaId, '/asaas/atualizar'));

/** Inteiro, e uma vez só. @param {AuthApi} api @param {string} pagamentoId de `pagamentosForaDaCobranca` */
export const devolverPagamento = (api, assinaturaId, pagamentoId) =>
  api.post(daAssinatura(assinaturaId, `/pagamentos/${id(pagamentoId)}/devolver`));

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
 * Sempre o total da cobrança.
 *
 * @param {AuthApi} api
 * @param {{ cobrancaId: string, corpo: { pagoEm: string, forma: string, observacao?: string } }} pagamento
 */
export const registrarPagamento = (api, assinaturaId, { cobrancaId, corpo }) =>
  api.post(daAssinatura(assinaturaId, `/cobrancas/${id(cobrancaId)}/pagamento`), corpo);

const CAMINHO_DA_OPERACAO = Object.freeze({
  desfazerPagamento: 'pagamento/desfazer',
  reembolso: 'reembolsos',
  desconto: 'desconto',
  desfazerDesconto: 'desconto/desfazer',
  adiamento: 'adiamento',
});

/**
 * Todas pedem motivo (M9.6).
 *
 * @param {AuthApi} api
 * @param {{ cobrancaId: string, operacao: import('../lib/operacoes').Operacao, corpo: any }} pedido
 */
export const operarCobranca = (api, assinaturaId, { cobrancaId, operacao, corpo }) =>
  api.post(
    daAssinatura(assinaturaId, `/cobrancas/${id(cobrancaId)}/${CAMINHO_DA_OPERACAO[operacao]}`),
    corpo,
  );

/** A mesma que o cliente vê na conta dele (M9.5). @param {AuthApi} api */
export const buscarFatura = (api, assinaturaId, cobrancaId, options) =>
  api.get(daAssinatura(assinaturaId, `/cobrancas/${id(cobrancaId)}/fatura`), options);

const NOTAS = `${BASE}/notas`;

/** Paginada, da mais nova para a mais antiga (M9.5). @param {AuthApi} api @param {string} query de `queryDaLista` */
export const listarNotas = (api, query, options) => api.get(`${NOTAS}?${query}`, options);

/** Responde a nota: no lugar da que não vale mais, uma nova, com outro `id`. @param {AuthApi} api */
export const emitirNota = (api, notaId) => api.post(`${NOTAS}/${id(notaId)}/emitir`);

/** @param {AuthApi} api @param {{ motivo: string }} corpo */
export const cancelarNota = (api, notaId, corpo) =>
  api.post(`${NOTAS}/${id(notaId)}/cancelar`, corpo);

/** Marca as que deram erro: `{ marcadas }`. @param {AuthApi} api */
export const tentarNotasDeNovo = (api) => api.post(`${NOTAS}/tentar-de-novo`);

/** Os da prefeitura: `[{ id, nome }]`. @param {AuthApi} api */
export const buscarServicos = (api, busca, options) =>
  api.get(`${NOTAS}/servicos?busca=${id(busca)}`, options);

/** Desfaz o agendado; em `pausa`, também retoma. @param {AuthApi} api @param {'troca' | 'cupom' | 'pausa' | 'cancelamento'} acao */
export const desfazer = (api, assinaturaId, acao) =>
  api.delete(daAssinatura(assinaturaId, `/${acao}`));
