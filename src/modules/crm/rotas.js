/**
 * @file Link do nome na linha — destino do foco quando o Sheet do lead fecha.
 */
/**
 * Caminhos e ids de foco do CRM em um lugar só: tabela, Sheet e página
 * navegam e devolvem o foco pelos mesmos nomes.
 */

/** Segmento de `/crm/leads/:leadId` que abre o Sheet em modo de criação. */
export const ID_NOVO_LEAD = 'novo';

/** Abas da ficha do lead; `state.aba` da navegação escolhe a inicial. */
export const ABAS_LEAD = Object.freeze({
  DADOS: 'dados',
  OPORTUNIDADES: 'oportunidades',
  ATIVIDADES: 'atividades',
  HISTORICO: 'historico',
  LINHA_DO_TEMPO: 'linha-do-tempo',
  PROJETOS: 'projetos',
  FORMULARIOS: 'formularios',
  AGENDAMENTOS: 'agendamentos',
});

export const ROTAS_CRM = Object.freeze({
  LISTA: '/crm',
  IMPORTAR: '/crm/importar',
  FORMULARIOS: '/crm/formularios',
  CONFIGURACOES: '/crm/configuracoes',
  FORECAST: '/crm/forecast',
  // S2-012: Negócios (Quadro | Lista). O funil e a visão moram na URL (`?pipeline=`, `?visao=`).
  NEGOCIOS: '/crm/negocios',
  NOVO_LEAD: `/crm/leads/${ID_NOVO_LEAD}`,
  lead: (id) => `/crm/leads/${encodeURIComponent(id)}`,
  secaoDeConfiguracao: (secao) => `/crm/configuracoes/${encodeURIComponent(secao)}`,
  pipelineNaConfiguracao: (id) => `/crm/configuracoes/pipelines?pipeline=${encodeURIComponent(id)}`,
  // O quadro de um funil: Negócios na visão Quadro, com `?pipeline=`. `/kanban/pipeline/:id`
  // (rota antiga, e a que as notificações já gravadas guardam) redireciona para cá.
  quadro: (pipelineId) => `/crm/negocios?pipeline=${encodeURIComponent(pipelineId)}`,
  // A ficha por cima de Negócios (rota filha): o `?pipeline=` mantém o funil ao fechar.
  leadNoQuadro: (pipelineId, leadId) =>
    `/crm/negocios/leads/${encodeURIComponent(leadId)}?pipeline=${encodeURIComponent(pipelineId)}`,
});

/** Para onde o foco volta quando o Sheet de criação fecha. */
export const ID_BOTAO_NOVO_LEAD = 'crm-novo-lead';

/** "Editar" da ficha: recebe o foco ao abrir. */
export const ID_EDITAR_LEAD = 'lead-editar';

/** Título do card no quadro — destino do foco quando a ficha fecha. */
export const idCardDoQuadro = (entidadeId) => `crm-card-${entidadeId}`;

/** Link do negócio na lista de Negócios — destino do foco quando a ficha fecha. */
export const idNegocioDaLista = (oportunidadeId) => `crm-negocio-${oportunidadeId}`;

/** Link do nome na linha — destino do foco quando o Sheet do lead fecha. */
export const idLinkDoLead = (id) => `crm-lead-${id}`;

/** Botão que abre o editor de um funil em Configurações — destino do foco quando ele fecha. */
export const idEditarFunil = (pipelineId) => `config-editar-funil-${pipelineId}`;
