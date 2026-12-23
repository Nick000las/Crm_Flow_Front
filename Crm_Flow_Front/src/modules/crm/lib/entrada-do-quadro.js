/**
 * @file Regras puras da etapa Entrada (S2-016): o estado vindo do funil, a próxima etapa que
 * "Aceitar" usa e os textos. Descartar arquiva o negócio (decisão aberta para o dono): não marca
 * perdido, então não entra no forecast como perda.
 */
import { CATEGORIAS_STATUS } from '../constants.js';

/**
 * @typedef {import('../api/pipelines.api.js').Pipeline} Pipeline
 * @typedef {import('../api/quadro.api.js').ColunaQuadro} ColunaQuadro
 */

export const TEXTOS_DA_ENTRADA = Object.freeze({
  ROTULO_DO_TOGGLE: 'Etapa Entrada',
  AJUDA:
    'Negócios do assistente, do WhatsApp e de integrações chegam numa primeira etapa de triagem. O time aceita (vai para a próxima etapa) ou descarta (arquiva) cada um.',
  AJUDA_AO_DESLIGAR:
    'Ao desligar, os negócios que estiverem na Entrada vão para a próxima etapa aberta e a etapa fica desativada.',
  ACEITAR: 'Aceitar',
  DESCARTAR: 'Descartar',
  VAZIA: 'Nenhum negócio novo para triar.',
  SEM_PROXIMA: 'Sem etapa aberta depois da Entrada: crie uma para poder aceitar.',
});

/**
 * Estado da Entrada do funil. Funil sem o campo (back antigo) não tem Entrada.
 *
 * @param {Pick<Pipeline, 'entrada'> | null | undefined} pipeline
 * @returns {{ ativa: boolean, key: string | null }}
 */
export function entradaDoFunil(pipeline) {
  const entrada = pipeline?.entrada;

  return { ativa: Boolean(entrada?.ativa && entrada.key), key: entrada?.key ?? null };
}

/**
 * Esta coluna do quadro é a Entrada ligada do funil?
 *
 * @param {Pick<Pipeline, 'entrada'> | null | undefined} pipeline
 * @param {string} colunaRef
 */
export function ehColunaDeEntrada(pipeline, colunaRef) {
  const { ativa, key } = entradaDoFunil(pipeline);

  return ativa && key === colunaRef;
}

/**
 * O funil sem a etapa Entrada (ligada ou guardada): a aba Etapas mostra a Entrada à parte, fixa
 * no início, e reordena e insere só entre as etapas comuns (o back mantém a Entrada na frente).
 *
 * @template {Pick<Pipeline, 'entrada' | 'status'>} T
 * @param {T} pipeline
 * @returns {T}
 */
export function funilSemEntrada(pipeline) {
  const guardada = pipeline.entrada?.key ?? null;

  return guardada
    ? { ...pipeline, status: pipeline.status.filter((etapa) => etapa.key !== guardada) }
    : pipeline;
}

/**
 * Para onde "Aceitar" leva: a primeira etapa aberta e ativa depois da Entrada, na ordem do funil.
 *
 * @param {Pipeline} pipeline
 */
export function proximaEtapaAberta(pipeline) {
  const { key } = entradaDoFunil(pipeline);

  return (
    pipeline.status.find(
      (etapa) => etapa.key !== key && etapa.ativo && etapa.category === CATEGORIAS_STATUS.ABERTO,
    ) ?? null
  );
}

/**
 * A coluna do quadro que recebe o negócio aceito.
 *
 * @param {Pipeline} pipeline
 * @param {ColunaQuadro[]} colunas
 * @returns {ColunaQuadro | null}
 */
export function colunaDeAceite(pipeline, colunas) {
  const proxima = proximaEtapaAberta(pipeline);

  return colunas.find((coluna) => coluna.ativa && coluna.ref === proxima?.key) ?? null;
}

/** @param {string} titulo */
export const avisoDeDescarte = (titulo) => `"${titulo}" descartado e arquivado.`;

/** @param {string} titulo */
export const tituloDoDescarte = (titulo) => `Descartar “${titulo}”?`;

export const DESCRICAO_DO_DESCARTE =
  'O negócio é arquivado: sai do quadro, não conta como perdido e pode ser desarquivado depois na ficha do lead.';
