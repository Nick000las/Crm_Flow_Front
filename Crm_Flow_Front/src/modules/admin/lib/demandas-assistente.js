/**
 * @file Pedidos que o assistente de configuração ainda não atende (M8.2), na visão do MASTER.
 */
export const TAMANHO_DEMANDAS = 20;

const ROTULO_DO_ALVO = Object.freeze({ 'crm.lembretes': 'Lembretes de tarefas' });

/** Tela em que o pedido foi escrito; alvo novo aparece com a chave. @param {string} alvo */
export const rotuloDoAlvo = (alvo) => ROTULO_DO_ALVO[alvo] ?? alvo;

/** @param {number} pagina */
export const caminhoDasDemandas = (pagina) =>
  `/admin/assistente/demandas?page=${pagina}&perPage=${TAMANHO_DEMANDAS}`;

/** @param {number | undefined} total */
export const paginasDeDemandas = (total) =>
  Math.max(1, Math.ceil((Number(total) || 0) / TAMANHO_DEMANDAS));
