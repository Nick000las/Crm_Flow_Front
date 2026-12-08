/**
 * @file Constantes do bot na conversa (S1-D07, TRA-06, TRA-07, TRA-13) espelhadas do back
 * (`bot/bot-na-conversa.constants.js`): quem devolve e pausa, os motivos do bot calado e as
 * opções de prazo da pausa.
 */
import { ROLES } from '../../../lib/roles.js';

/** Devolver e pausar: DONO e OPERADOR. O MASTER só vê o estado (o back confere de novo). */
export const PAPEIS_QUE_MUDAM_O_BOT = Object.freeze([ROLES.DONO, ROLES.OPERADOR]);

/** `motivo` do estado do bot (`GET .../bot`). */
export const MOTIVOS_DO_BOT_CALADO = Object.freeze({
  CONVERSA_RESOLVIDA: 'conversa_resolvida',
  PAUSADO: 'pausado',
  DESATIVADO: 'desativado',
  PAUSADO_POR_LOOP: 'pausado_por_loop',
  AGUARDANDO_HUMANO: 'aguardando_humano',
  HUMANO_NA_CONVERSA: 'humano_na_conversa',
});

/** Prazos oferecidos em "Pausar bot", em minutos (o back aceita de 5 a 10.080). */
export const PRAZOS_DA_PAUSA_MIN = Object.freeze([30, 60, 240, 1440]);

/** Folga para reler o estado depois que a pausa vence (o back encerra a vencida na leitura). */
export const FOLGA_DO_FIM_DA_PAUSA_MS = 1000;
