/**
 * @file Regras puras e textos do destino da oportunidade do Assistente (S1-B08): quais pipelines
 * e etapas o seletor oferece, valores do formulário e a causa de um destino que não vale.
 *
 * @typedef {import('../api/assistente.api.js').DestinoDaAcao} DestinoDaAcao
 * @typedef {import('../api/pipelines.api.js').Pipeline} Pipeline
 * @typedef {{ pipelineId: string, statusKey: string }} ValoresDestino
 */
import { statusAbertos } from './pipelines.js';

export const TEXTOS_DESTINO = Object.freeze({
  INTRO:
    'Quando o Assistente registra uma oportunidade, ela cai no pipeline e na etapa escolhidos aqui. Sem destino válido, a ação não cria oportunidade.',
  SEM_DESTINO: 'Não configurado: o Assistente não cria oportunidade nesta ação.',
  VALIDO: 'Válido',
  NAO_VALE: 'Não vale',
  NAO_CONFIGURADO: 'Não configurado',
  PIPELINE: 'Pipeline',
  ETAPA: 'Etapa',
  SALVAR: 'Salvar',
  SALVO: 'Destino da oportunidade salvo.',
  REMOVER: 'Remover destino',
  REMOVIDO: 'Destino da oportunidade removido.',
  CONFIRMAR_REMOCAO_TITULO: 'Remover destino',
  CONFIRMAR_REMOCAO_TEXTO:
    'Sem destino, o Assistente deixa de criar oportunidade nesta ação. Dá para configurar de novo depois.',
  CONFIRMAR_REMOCAO_ACAO: 'Remover',
  INDISPONIVEL: '(indisponível)',
  INATIVO: '(inativo)',
  OCULTO: '(oculto ao operador)',
  ERRO_SALVAR: 'Não foi possível salvar o destino',
  ERRO_REMOVER: 'Não foi possível remover o destino',
});

/** Porquê o destino não vale, em português (`causa` do GET). Chaves = `CAUSAS_DESTINO_INVALIDO`. */
export const CAUSAS_DESTINO_TEXTO = Object.freeze({
  sem_configuracao: 'Sem destino configurado.',
  pipeline_inativo: 'O pipeline está inativo. Reative-o ou escolha outro.',
  pipeline_oculto:
    'O pipeline está oculto para o operador. O Assistente só usa pipeline visível ao operador.',
  etapa_inexistente: 'A etapa não existe mais neste pipeline. Escolha outra.',
  etapa_inativa: 'A etapa está desativada. Escolha outra.',
  etapa_fechada: 'A etapa é de ganho ou perdido. O Assistente só cria em etapa aberta.',
});

/** Pipeline que o Assistente aceita: ativo e visível ao operador. */
const pipelineValido = (pipeline) => pipeline.ativo && pipeline.visivelOperador;

/**
 * Opções do seletor de pipeline. O que o back recusa aparece marcado, para não sumir da tela
 * quando o destino salvo já não vale.
 *
 * @param {Pipeline[]} pipelines
 * @param {string} [selecionado]
 * @returns {{ valor: string, rotulo: string }[]}
 */
export function pipelinesDoDestino(pipelines, selecionado = '') {
  return pipelines
    .filter((pipeline) => pipelineValido(pipeline) || pipeline.id === selecionado)
    .map((pipeline) => {
      if (pipelineValido(pipeline)) {
        return { valor: pipeline.id, rotulo: pipeline.nome };
      }

      const motivo = pipeline.ativo ? TEXTOS_DESTINO.OCULTO : TEXTOS_DESTINO.INATIVO;

      return { valor: pipeline.id, rotulo: `${pipeline.nome} ${motivo}` };
    });
}

/**
 * Etapas abertas e ativas do pipeline. Se a etapa escolhida não estiver entre elas, ela entra
 * marcada como indisponível.
 *
 * @param {Pipeline | undefined} pipeline
 * @param {string} [selecionada]
 * @returns {{ valor: string, rotulo: string }[]}
 */
export function etapasDoDestino(pipeline, selecionada = '') {
  const opcoes = statusAbertos(pipeline);

  if (!selecionada || opcoes.some((opcao) => opcao.valor === selecionada)) {
    return opcoes;
  }

  const rotulo =
    pipeline?.status.find((status) => status.key === selecionada)?.label ?? selecionada;

  return [...opcoes, { valor: selecionada, rotulo: `${rotulo} ${TEXTOS_DESTINO.INDISPONIVEL}` }];
}

/** @param {DestinoDaAcao | null} destino @returns {ValoresDestino} */
export function valoresDoDestino(destino) {
  return { pipelineId: destino?.pipelineId ?? '', statusKey: destino?.statusKey ?? '' };
}

/** @param {ValoresDestino} valores @param {DestinoDaAcao | null} destino */
export function mudouDestino(valores, destino) {
  const atuais = valoresDoDestino(destino);

  return valores.pipelineId !== atuais.pipelineId || valores.statusKey !== atuais.statusKey;
}

/** Corpo do PUT. Só vale com pipeline e etapa escolhidos. */
export function payloadDoDestino({ pipelineId, statusKey }) {
  return { pipelineId, statusKey };
}

/** @param {string | null | undefined} causa */
export function textoDaCausa(causa) {
  return CAUSAS_DESTINO_TEXTO[causa] ?? CAUSAS_DESTINO_TEXTO.sem_configuracao;
}
