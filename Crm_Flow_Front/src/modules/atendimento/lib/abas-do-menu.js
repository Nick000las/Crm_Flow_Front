/**
 * @file Páginas do Atendimento que dividem um item do menu lateral e viram abas no topo da tela:
 * Resultados (Números e Custos) e Mensagens prontas (Respostas rápidas e Mensagens aprovadas).
 * Cada aba mantém a rota, o papel e a flag que já tinha.
 */
import { ATENDIMENTO_FEATURES, PAPEIS_CANAIS, ROTAS_ATENDIMENTO } from '../constants.js';
import { PAPEIS_QUE_GERENCIAM_RESPOSTAS } from '../inbox/respostas-rapidas-constants.js';

/**
 * @typedef {{ key: string, label: string, path: string, termos: string, feature: string,
 *   roles: readonly string[] }} AbaDoMenu
 */

/** @type {readonly AbaDoMenu[]} */
export const ABAS_DE_RESULTADOS = Object.freeze([
  Object.freeze({
    key: 'metricas',
    label: 'Números',
    path: ROTAS_ATENDIMENTO.METRICAS,
    termos: 'métricas relatório funil receita',
    roles: PAPEIS_CANAIS,
    feature: ATENDIMENTO_FEATURES.INBOX,
  }),
  Object.freeze({
    key: 'uso-ia',
    label: 'Custos',
    path: ROTAS_ATENDIMENTO.USO_IA,
    termos: 'uso de ia limite gasto',
    roles: PAPEIS_CANAIS,
    feature: ATENDIMENTO_FEATURES.IA,
  }),
]);

/** @type {readonly AbaDoMenu[]} */
export const ABAS_DE_MENSAGENS = Object.freeze([
  Object.freeze({
    key: 'respostas-rapidas',
    label: 'Respostas rápidas',
    path: ROTAS_ATENDIMENTO.RESPOSTAS_RAPIDAS,
    termos: 'atalho barra',
    roles: PAPEIS_QUE_GERENCIAM_RESPOSTAS,
    feature: ATENDIMENTO_FEATURES.INBOX,
  }),
  Object.freeze({
    key: 'templates',
    label: 'Mensagens aprovadas',
    path: ROTAS_ATENDIMENTO.TEMPLATES,
    termos: 'templates meta',
    roles: PAPEIS_CANAIS,
    feature: ATENDIMENTO_FEATURES.CANAL_WHATSAPP,
  }),
]);
