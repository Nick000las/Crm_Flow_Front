/**
 * @file Subseções da área Configurações do Atendimento (`/atendimento/configuracoes/:secao`),
 * no mesmo formato das subseções do CRM (`secoes-configuracoes.js`).
 */
import { ROTAS_ATENDIMENTO } from '../constants.js';

/**
 * @typedef {Object} SecaoAtendimento
 * @property {string} key segmento de `/atendimento/configuracoes/:secao`
 * @property {string} label
 */

/** @type {readonly SecaoAtendimento[]} */
export const SECOES_CONFIGURACOES_ATENDIMENTO = Object.freeze([
  Object.freeze({ key: 'bot', label: 'Bot' }),
  Object.freeze({ key: 'instrucoes', label: 'Instruções' }),
  Object.freeze({ key: 'visao', label: 'Visão do bot' }),
  Object.freeze({ key: 'rotinas', label: 'Rotinas' }),
  Object.freeze({ key: 'autonomia', label: 'Autonomia' }),
  Object.freeze({ key: 'politicas', label: 'Políticas' }),
  Object.freeze({ key: 'etapas', label: 'Etapas do funil' }),
  Object.freeze({ key: 'persona', label: 'Persona' }),
  Object.freeze({ key: 'horario', label: 'Horário' }),
  Object.freeze({ key: 'lembretes', label: 'Lembretes' }),
  Object.freeze({ key: 'base', label: 'Base de conhecimento' }),
  Object.freeze({ key: 'catalogo', label: 'Catálogo' }),
  Object.freeze({ key: 'arquivos', label: 'Arquivos' }),
  Object.freeze({ key: 'campos', label: 'Campos coletados' }),
  Object.freeze({ key: 'simulador', label: 'Simulador' }),
  Object.freeze({ key: 'testes', label: 'Testes do bot' }),
  Object.freeze({ key: 'pontuacao', label: 'O que mais conta' }),
  Object.freeze({ key: 'pesquisa', label: 'Pesquisa de satisfação' }),
  Object.freeze({ key: 'assinatura', label: 'Assinatura' }),
  Object.freeze({ key: 'equipes', label: 'Equipes e filas' }),
]);

/** Subseção aberta quando o segmento de `:secao` falta ou não existe. */
export const SECAO_PADRAO_ATENDIMENTO = SECOES_CONFIGURACOES_ATENDIMENTO[0].key;

/** @param {string | undefined} key */
export function buscarSecaoAtendimento(key) {
  return SECOES_CONFIGURACOES_ATENDIMENTO.find((item) => item.key === key) ?? null;
}

/** @param {string} key */
export const caminhoDaSecaoAtendimento = (key) =>
  `${ROTAS_ATENDIMENTO.CONFIGURACOES}/${encodeURIComponent(key)}`;
