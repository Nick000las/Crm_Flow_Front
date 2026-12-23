/**
 * @file Para onde vai uma notificação do CRM (`crm.lead_atribuido`…). O back aponta a lista como
 * `/crm/leads`, que no front é `/crm` (`/crm/leads/:id` é o Sheet); `dados.filtro` entra na URL
 * como uma view aplicada. Com `dados.leadId` (`crm.lead_atribuido`), abre o lead.
 */
import { PARAM_ATIVIDADE, PARAM_EMAIL, ROTAS_CRM } from '../rotas.js';
import { escreverEstadoLista, estadoDaVisao } from './url-state.js';

/** Rota que o back grava em `dados.rota` para a lista de leads. */
const ROTA_LEADS_DO_BACK = '/crm/leads';
/** Rota que o back grava em `dados.rota` para eventos de pipeline comercial/atendimento. */
const ROTA_PIPELINE_DO_BACK = '/kanban/pipeline';

export const TIPO_CRM_ATENDIMENTO_CRIADO = 'crm.atendimento_criado';
export const TIPO_CRM_ORIGEM_REABERTA = 'crm.origem_reaberta';
export const TIPO_CRM_OPORTUNIDADE_ATRIBUIDA = 'crm.oportunidade_atribuida';
export const TIPO_CRM_OPORTUNIDADE_MOVIDA = 'crm.oportunidade_movida';
/** Lembrete de tarefa que não saiu (Negócio M6.2): abre a pessoa com a tarefa à vista. */
export const TIPO_CRM_LEMBRETE_FALHOU = 'crm.lembrete_falhou';
/** E-mail do lead (Negócio M6.4). A triagem navega pela própria `dados.rota`. */
export const TIPO_CRM_EMAIL_RECEBIDO = 'crm.email_recebido';
export const TIPO_CRM_EMAIL_TRIAGEM = 'crm.email_triagem';

/**
 * Para onde vai uma notificação do CRM (`crm.lead_atribuido`, `crm.leads_atribuidos`,
 * `crm.atendimento_criado`, `crm.origem_reaberta`, etc.).
 *
 * Com `dados.atividadeId` (`crm.lembrete_falhou`), a ficha abre na aba Atividades com a tarefa
 * à vista (`?atividade=`).
 *
 * Com `dados.emailId` (`crm.email_recebido`), abre na aba E-mails (`?email=`). Aqui a rota do back já
 * traz o id do lead.
 *
 * @param {{ rota?: unknown, filtro?: unknown, leadId?: unknown, pipelineId?: unknown, atividadeId?: unknown, emailId?: unknown } | null | undefined} dados
 * @returns {string | null}
 */
export function destinoCrm(dados) {
  if (
    dados?.rota === ROTA_PIPELINE_DO_BACK &&
    typeof dados.pipelineId === 'string' &&
    dados.pipelineId.trim()
  ) {
    const base = ROTAS_CRM.quadro(dados.pipelineId);

    if (typeof dados.leadId === 'string' && dados.leadId.trim()) {
      return `${base}/leads/${encodeURIComponent(dados.leadId)}`;
    }

    return base;
  }

  if (
    typeof dados?.emailId === 'string' &&
    dados.emailId &&
    typeof dados.leadId === 'string' &&
    dados.leadId
  ) {
    return `${ROTAS_CRM.lead(dados.leadId)}?${new URLSearchParams({ [PARAM_EMAIL]: dados.emailId })}`;
  }

  if (dados?.rota !== ROTA_LEADS_DO_BACK) {
    return null;
  }

  if (typeof dados.leadId === 'string' && dados.leadId) {
    const ficha = ROTAS_CRM.lead(dados.leadId);

    if (typeof dados.atividadeId === 'string' && dados.atividadeId) {
      return `${ficha}?${new URLSearchParams({ [PARAM_ATIVIDADE]: dados.atividadeId })}`;
    }

    return ficha;
  }

  const filtros = dados.filtro && typeof dados.filtro === 'object' ? dados.filtro : null;
  const busca = escreverEstadoLista(new URLSearchParams(), estadoDaVisao(filtros)).toString();

  return busca ? `${ROTAS_CRM.LISTA}?${busca}` : ROTAS_CRM.LISTA;
}
