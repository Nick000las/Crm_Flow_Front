/**
 * @file Constantes das respostas rápidas, das notas internas e da menção (S2-G03, INB-05, INB-06
 * e INB-07). Espelham os limites do back (migration 0196).
 */
import { ROLES } from '../../../lib/roles.js';

/** Limites das respostas rápidas (iguais aos do back). */
export const LIMITES_DAS_RESPOSTAS_RAPIDAS = Object.freeze({
  POR_TENANT: 100,
  ATALHO_MAXIMO: 30,
  TITULO_MAXIMO: 60,
  TEXTO_MAXIMO: 1000,
});

/** Variáveis do contato aceitas no texto: `{{nome}}` e, com fallback, `{{nome|cliente}}`. */
export const VARIAVEIS_DA_RESPOSTA = Object.freeze([
  'nome',
  'primeiro_nome',
  'telefone',
  'atendente',
]);

/** O que a variável vira quando o dado não existe e o texto não traz fallback próprio. */
export const FALLBACK_DAS_VARIAVEIS = Object.freeze({
  nome: 'cliente',
  primeiro_nome: 'cliente',
  telefone: 'seu número',
  atendente: 'nossa equipe',
});

/** Quantas sugestões o "/" mostra de uma vez. */
export const MAXIMO_DE_SUGESTOES = 6;

/** Só o DONO cadastra, edita e apaga as respostas rápidas; a equipe usa. */
export const PAPEIS_QUE_GERENCIAM_RESPOSTAS = Object.freeze([ROLES.DONO]);

/** Limites das notas internas (iguais aos do back). */
export const LIMITES_DAS_NOTAS = Object.freeze({
  TEXTO_MAXIMO: 2000,
  MENCOES_MAXIMO: 10,
});

/** `tipo` da notificação de menção (sino). */
export const TIPO_MENCAO_NA_NOTA = 'mencao_na_nota';
