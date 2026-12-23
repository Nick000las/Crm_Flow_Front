/**
 * @file Constantes do painel do rascunho do bot (S1-D01-front), espelhadas do back
 * (`bot/rascunhos.constants.js`): quem decide, códigos do 409, limite do texto e atalhos.
 */
import { ROLES } from '../../../lib/roles.js';

/** Aprovar, editar e assumir. O MASTER é a equipe da plataforma: só lê o rascunho. */
export const PAPEIS_QUE_DECIDEM_RASCUNHO = Object.freeze([ROLES.DONO, ROLES.OPERADOR]);

/** `details.codigo` do 409 das ações sobre o rascunho. */
export const CONFLITOS_DO_RASCUNHO = Object.freeze({
  JA_DECIDIDO: 'rascunho_ja_decidido',
  OBSOLETO: 'rascunho_obsoleto',
  SEM_TEXTO: 'rascunho_sem_texto',
});

/**
 * `code` do 503 de aprovar ou editar com a fila de envio fora (R-25): nada saiu e o rascunho
 * continua pendente (`details.codigo = 'fila_indisponivel'`).
 */
export const FILA_DE_ENVIO_FORA = 'QUEUE_UNAVAILABLE';

/** Texto do WhatsApp. */
export const TEXTO_DO_RASCUNHO_MAXIMO = 4096;

/** O que a pessoa faz com o rascunho; o valor é o final da rota. */
export const ACOES_DO_RASCUNHO = Object.freeze({
  APROVAR: 'aprovar',
  EDITAR: 'editar',
  ASSUMIR: 'assumir',
});

/**
 * Tecla simples de cada ação. Não usam as letras do inbox (J, K) nem as da sequência `G` + tecla
 * do shell (D, C, K, S).
 */
export const TECLAS_DO_RASCUNHO = Object.freeze({
  [ACOES_DO_RASCUNHO.APROVAR]: 'A',
  [ACOES_DO_RASCUNHO.EDITAR]: 'E',
  [ACOES_DO_RASCUNHO.ASSUMIR]: 'U',
});
