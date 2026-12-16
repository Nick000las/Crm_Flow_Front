/**
 * @file Regras puras e textos da "etapa do aceite do orçamento" (S2-D04): para onde o negócio vai
 * quando o cliente aceita o orçamento pela conversa, uma etapa por funil. O valor é a chave
 * `crm.orcamentos.etapa_do_aceite` da configuração por tenant (`{ etapas: [{ pipelineId, etapa }] }`).
 *
 * @typedef {import('../api/pipelines.api.js').Pipeline} Pipeline
 * @typedef {{ pipelineId: string, etapa: string }} EtapaDoAceite
 * @typedef {Record<string, string>} ValoresDoAceite  pipelineId → chave da etapa (ou `NAO_MOVER`)
 */
import { CATEGORIAS_STATUS } from '../constants.js';

/** O valor do seletor que diz "não mover o card" (sem item para o funil). */
export const NAO_MOVER = '__nao_mover__';

export const TEXTOS_ETAPA_DO_ACEITE = Object.freeze({
  TITULO: 'Quando o cliente aceita o orçamento',
  INTRO:
    'Quando o cliente diz na conversa que aceita o orçamento enviado e uma pessoa da equipe aprova, o orçamento fica como aceito e o negócio vai para a etapa escolhida aqui. Sem etapa, só o aceite é registrado.',
  AJUDA:
    'O Assistente só faz isso com a ação "Registrar o aceite do orçamento pelo cliente" liberada acima e com "Mover oportunidades entre etapas" (e "Marcar oportunidade como ganha", para Ganho).',
  NAO_MOVER: 'Não mover o card',
  INDISPONIVEL: '(indisponível)',
  SEM_FUNIL: 'Nenhum funil ativo.',
  SO_DONO: 'Só o dono da conta altera esta configuração.',
  SALVAR: 'Salvar etapas do aceite',
  SALVO: 'Etapas do aceite do orçamento salvas.',
  ERRO_SALVAR: 'Não foi possível salvar as etapas do aceite',
  CONFLITO: 'Outra pessoa salvou esta configuração antes. Recarregue para ver a versão atual.',
  RECARREGAR: 'Recarregar',
  CARREGANDO: 'Carregando etapas do aceite…',
});

/** @param {{ ativo: boolean, category: string }} status */
const etapaValida = (status) =>
  status.ativo &&
  [CATEGORIAS_STATUS.ABERTO, CATEGORIAS_STATUS.GANHO].includes(
    /** @type {any} */ (status.category),
  );

/** Funis que aparecem: os ativos, mais os que já têm etapa gravada. @param {Pipeline[]} pipelines @param {ValoresDoAceite} valores */
export function funisDoAceite(pipelines, valores = {}) {
  return (pipelines ?? []).filter(
    (pipeline) => pipeline.ativo || (valores[pipeline.id] && valores[pipeline.id] !== NAO_MOVER),
  );
}

/**
 * Opções do seletor de um funil: "Não mover o card", as etapas abertas e as de ganho ativas e, se a
 * gravada não estiver entre elas, ela marcada como indisponível (o back não move para ela).
 *
 * @param {Pipeline | undefined} pipeline
 * @param {string} [selecionada]
 * @returns {{ valor: string, rotulo: string }[]}
 */
export function opcoesDaEtapaDoAceite(pipeline, selecionada = NAO_MOVER) {
  const status = pipeline?.status ?? [];
  const opcoes = [
    { valor: NAO_MOVER, rotulo: TEXTOS_ETAPA_DO_ACEITE.NAO_MOVER },
    ...status.filter(etapaValida).map((item) => ({ valor: item.key, rotulo: item.label })),
  ];

  if (opcoes.some((opcao) => opcao.valor === selecionada)) {
    return opcoes;
  }

  const rotulo = status.find((item) => item.key === selecionada)?.label ?? selecionada;

  return [
    ...opcoes,
    { valor: selecionada, rotulo: `${rotulo} ${TEXTOS_ETAPA_DO_ACEITE.INDISPONIVEL}` },
  ];
}

/**
 * Os valores do formulário a partir do valor gravado: cada funil com a etapa dele ou `NAO_MOVER`.
 *
 * @param {{ etapas?: EtapaDoAceite[] } | null | undefined} valor
 * @param {Pipeline[]} pipelines
 * @returns {ValoresDoAceite}
 */
export function valoresDoAceite(valor, pipelines) {
  /** @type {ValoresDoAceite} */
  const valores = Object.fromEntries((pipelines ?? []).map((pipeline) => [pipeline.id, NAO_MOVER]));

  for (const item of valor?.etapas ?? []) {
    valores[item.pipelineId] = item.etapa;
  }

  return valores;
}

/**
 * O valor a gravar: só os funis com etapa. Funil gravado que não está mais na lista (apagado)
 * sai junto; a ordem segue a dos funis.
 *
 * @param {ValoresDoAceite} valores
 * @param {Pipeline[]} pipelines
 * @returns {{ etapas: EtapaDoAceite[] }}
 */
export function corpoDoAceite(valores, pipelines) {
  return {
    etapas: (pipelines ?? [])
      .filter((pipeline) => valores[pipeline.id] && valores[pipeline.id] !== NAO_MOVER)
      .map((pipeline) => ({ pipelineId: pipeline.id, etapa: valores[pipeline.id] })),
  };
}

/**
 * Houve mudança em relação ao gravado?
 *
 * @param {ValoresDoAceite} valores
 * @param {{ etapas?: EtapaDoAceite[] } | null | undefined} gravado
 * @param {Pipeline[]} pipelines
 */
export function mudouAceite(valores, gravado, pipelines) {
  const atual = corpoDoAceite(valores, pipelines).etapas;
  const antes = corpoDoAceite(valoresDoAceite(gravado, pipelines), pipelines).etapas;

  return JSON.stringify(atual) !== JSON.stringify(antes);
}
