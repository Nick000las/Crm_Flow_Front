/**
 * @file Quem configura o cadastro da agenda (S3-A01). É UX: o back confere o papel de novo (403).
 * Ver o cadastro segue a tela da agenda; criar, editar e excluir é do DONO e do MASTER.
 */
import { PAPEIS_QUE_CONFIGURAM_A_AGENDA } from '../constants.js';
import { agendaDisponivel } from './agendamentos.js';

/**
 * @param {{ role?: string, modulosAtivos?: string[], featuresAtivas?: string[] } | null | undefined} user
 */
export function podeConfigurarAAgenda(user) {
  return agendaDisponivel(user) && PAPEIS_QUE_CONFIGURAM_A_AGENDA.includes(user?.role ?? '');
}
