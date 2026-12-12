/**
 * @file Quem vê e quem edita a tela da agenda (S2-B03). É UX: o back confere módulo, flag e papel
 * de novo (403). Ver pede o módulo `agenda` contratado, a flag `agenda.base` e papel da equipe;
 * editar (agendar, remarcar, cancelar) é do DONO e do OPERADOR, e o MASTER só consulta.
 */
import { podeVer } from '../../../lib/acesso.js';
import {
  AGENDA_FEATURES,
  MODULO_AGENDA,
  PAPEIS_QUE_EDITAM_A_AGENDA,
  PAPEIS_QUE_VEEM_A_AGENDA,
} from '../constants.js';
import { agendaDisponivel } from './agendamentos.js';

/** Entrada do menu e da rota: a mesma regra nos dois. */
export const ACESSO_DA_AGENDA = Object.freeze({
  moduleKey: MODULO_AGENDA,
  feature: AGENDA_FEATURES.BASE,
  roles: PAPEIS_QUE_VEEM_A_AGENDA,
});

/** @param {Parameters<typeof podeVer>[1]} user */
export const podeVerATelaDaAgenda = (user) => podeVer(ACESSO_DA_AGENDA, user);

/**
 * @param {{ role?: string, modulosAtivos?: string[], featuresAtivas?: string[] } | null | undefined} user
 */
export function podeEditarNaAgenda(user) {
  return agendaDisponivel(user) && PAPEIS_QUE_EDITAM_A_AGENDA.includes(user?.role ?? '');
}
