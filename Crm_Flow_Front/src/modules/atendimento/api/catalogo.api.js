/**
 * @file Cliente HTTP do catálogo estruturado (`/crm/catalogo/itens`, `/crm/catalogo/importacao`,
 * `/crm/catalogo/exportacao`, S2-AJ02). O catálogo é do CRM (flag `crm.catalogo`); a tela mora no
 * Atendimento. As rotas antigas `/crm/catalogo` seguem na tela do CRM e no orçamento.
 */
/**
 * Leitura: qualquer papel. Escrita (criar, editar, arquivar, importar): só DONO e MASTER (403 para
 * o OPERADOR). 409 `RESOURCE_CONFLICT`: `fields.nome`, `fields.codigo` ou `fields.versao`.
 *
 * @typedef {'incluso' | 'opcional' | 'nao_incluso'} Inclusao
 * @typedef {{
 *   nome: string, inclusao: Inclusao, precoAdicionalCentavos: number | null, quantidade: number | null,
 * }} Componente
 * @typedef {{
 *   id: string, nome: string, tipo: 'produto' | 'servico', codigo: string | null,
 *   categoria: string | null, descricaoCurta: string | null, descricao: string | null,
 *   preco: { centavos: number, aPartirDe: boolean } | null, moeda: 'BRL', unidade: string | null,
 *   precoEspecial: { centavos: number, inicio: string | null, fim: string | null } | null,
 *   precoVigente: { centavos: number, aPartirDe: boolean, especial: boolean } | null,
 *   composicao: Componente[],
 *   prazo: { texto: string, valor: number | null, unidade: 'dias' | 'horas' | null } | null,
 *   politicaPreco: 'mostrar' | 'apos_diagnostico' | 'ocultar', midias: string[],
 *   ativo: boolean, arquivado: boolean, arquivadoEm: string | null, ordem: number, versao: number,
 *   atualizadoPor: string | null, criadoEm: string, atualizadoEm: string,
 * }} ItemDoCatalogo
 * @typedef {{ itensPorEmpresa: number, componentesPorItem: number, linhasDaImportacao: number }} LimitesDoCatalogo
 * @typedef {{
 *   itens: ItemDoCatalogo[], truncado: boolean, total: number, limites: LimitesDoCatalogo,
 *   categorias: string[],
 * }} ListaDoCatalogo
 * @typedef {{ coluna: string, mensagem: string }} ErroDaColuna
 * @typedef {{
 *   numero: number, acao: 'criar' | 'atualizar' | 'erro', nome: string | null,
 *   item: object | null, erros: ErroDaColuna[],
 * }} LinhaDaPrevia
 * @typedef {{
 *   linhas: LinhaDaPrevia[],
 *   resumo: { total: number, criar: number, atualizar: number, comErro: number },
 *   podeImportar: boolean, colunasReconhecidas: string[], colunasIgnoradas: string[],
 * }} PreviaDaImportacao
 */

const BASE = '/crm/catalogo/itens';

/** @param {string} id */
const doItem = (id) => `${BASE}/${encodeURIComponent(id)}`;

/**
 * `estado`: atuais (padrão: ativos e inativos), ativos, inativos, arquivados ou todos.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {{ busca?: string, tipo?: string, categoria?: string, estado?: string, limite?: number }} [filtros]
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<ListaDoCatalogo>}
 */
export function listarItensDoCatalogo(authApi, filtros = {}, options) {
  const params = new URLSearchParams();

  for (const [chave, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== null && valor !== '') {
      params.set(chave, String(valor));
    }
  }

  const consulta = params.toString();

  return authApi.get(consulta ? `${BASE}?${consulta}` : BASE, options);
}

/**
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @returns {Promise<ItemDoCatalogo>}
 */
export function obterItemDoCatalogo(authApi, id) {
  return authApi.get(doItem(id));
}

/**
 * 201. 409: nome ou código repetido, ou catálogo no limite (`fields.nome`).
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {object} corpo CorpoItem
 * @returns {Promise<ItemDoCatalogo>}
 */
export function criarItemDoCatalogo(authApi, corpo) {
  return authApi.post(BASE, corpo);
}

/**
 * O `versao` do item aberto vai junto: 409 com `fields.versao` quando outra pessoa salvou antes.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {object} corpo CorpoItem
 * @param {number} versao
 * @returns {Promise<ItemDoCatalogo>}
 */
export function editarItemDoCatalogo(authApi, id, corpo, versao) {
  return authApi.put(doItem(id), { ...corpo, versao });
}

/**
 * Arquivar deixa o item inativo; desarquivar o devolve, ainda inativo.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} id
 * @param {boolean} arquivar
 * @returns {Promise<ItemDoCatalogo>}
 */
export function arquivarItemDoCatalogo(authApi, id, arquivar) {
  return authApi.post(`${doItem(id)}/${arquivar ? 'arquivar' : 'desarquivar'}`);
}

/**
 * CSV com `;` ou `,`, ou tabela colada com TAB. Não grava nada.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} texto
 * @returns {Promise<PreviaDaImportacao>}
 */
export function previaDaImportacaoDoCatalogo(authApi, texto) {
  return authApi.post('/crm/catalogo/importacao/previa', { texto });
}

/**
 * Tudo ou nada: com qualquer linha com erro, 400 e nada é gravado.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @param {string} texto
 * @returns {Promise<{ criados: number, atualizados: number }>}
 */
export function importarCatalogo(authApi, texto) {
  return authApi.post('/crm/catalogo/importacao', { texto });
}

/**
 * CSV `;` com BOM, as mesmas colunas da importação.
 *
 * @param {import('@/hooks/create-auth-session').AuthApi} authApi
 * @returns {Promise<{ nomeDoArquivo: string, conteudo: string }>}
 */
export function exportarCatalogo(authApi) {
  return authApi.get('/crm/catalogo/exportacao');
}
