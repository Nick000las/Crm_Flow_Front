/**
 * @file Formas de dado do CRM como chegam do back. Leitura de lead vem em snake_case (coluna);
 * form, filtro e payload usam a `chave` camelCase.
 */
/**
 * Formas de dado do CRM como chegam do back. Leitura de lead vem em
 * snake_case (coluna); form, filtro e payload usam a `chave` camelCase.
 *
 * @typedef {'texto' | 'texto_longo' | 'numero' | 'monetario' | 'data' | 'booleano'
 *   | 'selecao' | 'selecao_multipla' | 'telefone' | 'email' | 'url'} TipoCampo
 *
 * @typedef {'create_form' | 'detail' | 'table' | 'filter'} Contexto
 * @typedef {Record<Contexto, boolean>} Visibilidade
 *
 * @typedef {Object} Campo  Item de `GET /crm/leads/fields`, já ordenado.
 * @property {string} chave        camelCase (Camadas 1/2) ou chave custom (Camada 3)
 * @property {string} [coluna]     snake_case da leitura (Camadas 1/2)
 * @property {string} label
 * @property {TipoCampo} tipo
 * @property {1 | 2 | 3} camada
 * @property {boolean} obrigatorio
 * @property {number} ordem
 * @property {string[] | null} [opcoes]  keys ativas (o que o seletor oferece); `null` em tags
 * @property {Visibilidade} [visibilidade]  em que telas o campo aparece (ver `camposDoContexto`)
 * @property {'status' | 'fonte_lead' | 'motivo_perda' | 'tag'} [lista]  campo de lista do tenant
 * @property {import('./lib/opcoes.js').Opcao[]} [opcoesLista]  todas as opções da lista, com as inativas
 * @property {'edit' | 'view'} [acesso]  permissão por campo (`crm.permissoes`); ausente = edit. Oculto nem vem
 * @property {boolean} [somenteLeitura]  preenchido pelo back (LGPD: data da base legal, origem, opt-out): travado e fora do payload
 *
 * @typedef {Object} CampoConfigurado  Item de `GET /crm/configuracoes/campos`, já ordenado.
 *   Inclui os ocultos em todos os contextos.
 * @property {string} id
 * @property {string} chave
 * @property {string | null} systemKey   `null` = personalizado
 * @property {1 | 2 | 3} camada
 * @property {string} label
 * @property {string | null} labelPadrao  só campo do sistema; `label: null` no PUT volta a ele
 * @property {TipoCampo} tipo
 * @property {string[] | null} opcoes
 * @property {boolean} obrigatorio
 * @property {number} ordem
 * @property {Visibilidade} visibilidade
 * @property {boolean} sensivel  oculto para o OPERADOR e fora da exportação padrão (FM1)
 * @property {{ canHide: boolean, canMakeOptional: boolean, canRename: boolean, canBeSensitive: boolean }} capacidades
 *
 * @typedef {Object} Lead  Leitura de lead (snake_case). NUMERIC chega como string.
 * @property {string} id
 * @property {string} nome
 * @property {string | null} email
 * @property {string | null} telefone
 * @property {string | null} status
 * @property {string | null} valor
 * @property {string | null} usuario_responsavel_id
 * @property {Record<string, unknown>} [custom_fields]
 * @property {string} [created_at]
 * @property {string} [updated_at]
 * @property {string | null} [archived_at]  arquivado (`crm.arquivo`)
 * @property {string | null} [deleted_at]   na lixeira
 * @property {string} [purga_em]  só na busca `situacao: lixeira`
 * @property {string | null} [esfriando_desde]  ISO quando esfriando; `null` sem a flag `crm.inatividade`
 * @property {string | null} [mesclado_em_id]  descartado numa mesclagem (na lixeira)
 * @property {string | null} [mesclado_em_nome]  nome atual do lead que ficou (vem junto do id)
 * @property {string | null} [anonimizado_em]  ISO quando anonimizado (LGPD): não edita nem mescla
 * @property {string | null} [legal_basis]  base legal (`crm.lgpd`)
 * @property {string | null} [legal_basis_at]
 * @property {string | null} [origem_registro]
 * @property {string | null} [origem_codigo]  S2-E05: `site-botao`, `anuncio`... (link `wa.me` ou anúncio); só leitura
 * @property {string | null} [origem_detalhe]  S2-E05: título do anúncio (texto da Meta; não confiável)
 * @property {string | null} [marketing_opt_out_at]  ISO do opt-out de marketing; `null` = recebe
 * @property {string | null} [atribuido_por_regra_nome]  regra de distribuição que escolheu o responsável (`crm.distribuicao`)
 * @property {'lead' | 'oportunidade' | 'cliente'} ciclo_de_vida  calculado a cada leitura (FC4); sempre vem
 * @property {string | null} [cliente_desde]  ISO UTC da primeira venda ganha; não vem sem permissão de `dataConversao`
 * @property {string | null} [ultima_compra]  ISO UTC da última venda ganha; não vem sem permissão de `dataConversao`
 * @property {number} oportunidades_abertas  oportunidades não arquivadas que o usuário vê, de qualquer pipeline; sempre vem
 *
 * @typedef {'igual' | 'contem' | 'entre' | 'e_um_dos' | 'vazio' | 'nao_vazio'} Operador
 *
 * @typedef {Object} FiltroCampo
 * @property {string} chave
 * @property {Operador} operador
 * @property {unknown} [valor]
 *
 * @typedef {Object} Filtro  Corpo de `POST /crm/leads/search` (sem paginação).
 * @property {string} [busca]
 * @property {FiltroCampo[]} [filtros]
 * @property {string} [usuarioResponsavelId]
 *
 * @typedef {Object} PaginaLeads
 * @property {Lead[]} itens
 * @property {number} total
 * @property {number} pagina
 * @property {number} tamanho
 *
 * @typedef {Object} FilterView
 * @property {string} id
 * @property {string} nome
 * @property {Filtro} filtro
 *
 * @typedef {Object} ImportJob
 * @property {string} id
 * @property {'pendente' | 'processando' | 'concluido' | 'falhou'} status
 * @property {number} total_linhas
 * @property {number} linhas_processadas
 */

export {};
