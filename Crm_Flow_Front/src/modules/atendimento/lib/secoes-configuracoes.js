/**
 * @file Subseções da área Configurações do Atendimento (`/atendimento/configuracoes/:secao`),
 * no mesmo formato das subseções do CRM (`secoes-configuracoes.js`).
 */
import { podeVer } from '../../../lib/acesso.js';
import { ATENDIMENTO_FEATURES, MODULO_ATENDIMENTO, ROTAS_ATENDIMENTO } from '../constants.js';

/**
 * @typedef {Object} SecaoAtendimento
 * @property {string} key segmento de `/atendimento/configuracoes/:secao`
 * @property {string} label
 * @property {string} [feature] flag que libera a seção (sem ela, basta o módulo)
 */

/** As seções do bot: a mesma flag das rotas do back. */
const comIA = (key, label) => Object.freeze({ key, label, feature: ATENDIMENTO_FEATURES.IA });

/** @type {readonly SecaoAtendimento[]} */
export const SECOES_CONFIGURACOES_ATENDIMENTO = Object.freeze([
  comIA('bot', 'Bot'),
  comIA('instrucoes', 'Instruções'),
  comIA('visao', 'Visão do bot'),
  comIA('rotinas', 'Rotinas'),
  comIA('autonomia', 'Autonomia'),
  comIA('politicas', 'Políticas'),
  comIA('etapas', 'Etapas do funil'),
  comIA('persona', 'Persona'),
  comIA('horario', 'Horário'),
  comIA('lembretes', 'Lembretes'),
  comIA('base', 'Base de conhecimento'),
  comIA('catalogo', 'Catálogo'),
  comIA('arquivos', 'Arquivos'),
  comIA('campos', 'Campos coletados'),
  comIA('simulador', 'Simulador'),
  comIA('testes', 'Testes do bot'),
  comIA('pontuacao', 'O que mais conta'),
  comIA('pesquisa', 'Pesquisa de satisfação'),
  comIA('assinatura', 'Assinatura'),
  comIA('equipes', 'Equipes e filas'),
  // S3-F03: o expurgo vale para todo tenant com o módulo, com ou sem IA.
  Object.freeze({ key: 'privacidade', label: 'Privacidade' }),
]);

/**
 * Seções que a sessão enxerga; a primeira abre quando o segmento de `:secao` falta, não existe ou
 * não está liberado.
 *
 * @param {Parameters<typeof podeVer>[1]} user
 */
export const secoesVisiveisDoAtendimento = (user) =>
  SECOES_CONFIGURACOES_ATENDIMENTO.filter((secao) =>
    podeVer({ ...secao, moduleKey: MODULO_ATENDIMENTO }, user),
  );

/** @param {string} key */
export const caminhoDaSecaoAtendimento = (key) =>
  `${ROTAS_ATENDIMENTO.CONFIGURACOES}/${encodeURIComponent(key)}`;
