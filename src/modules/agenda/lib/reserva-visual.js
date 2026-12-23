/**
 * @file Como a reserva aparece na tela da agenda (S2-B03): a cor por estado, o rótulo para o
 * leitor de tela e a descrição curta. Só apresentação; a regra do estado vem do back.
 */
import { ESTADOS_DA_RESERVA } from '../constants.js';
import { TEXTOS_AGENDA as T } from './agenda-textos.js';
import { formatarHora } from './agendamentos.js';

/**
 * Classes do bloco por estado: pendente em âmbar, confirmada em azul, cancelada esmaecida e
 * riscada. A cor nunca é a única pista: o estado também vai em texto no bloco e no rótulo.
 *
 * @param {{ estado: string }} reserva
 */
export function classesDoEstado(reserva) {
  switch (reserva.estado) {
    case ESTADOS_DA_RESERVA.PENDENTE:
      return 'border-warning/50 bg-warning/15 text-foreground';
    case ESTADOS_DA_RESERVA.CANCELADA:
      return 'border-border bg-muted/60 text-muted-foreground line-through opacity-70';
    default:
      return 'border-info/50 bg-info/15 text-foreground';
  }
}

/**
 * O estado em texto; cancelada diz quem cancelou.
 *
 * @param {{ estado: string, motivoCancelamento?: string | null }} reserva
 */
export function textoDoEstado(reserva) {
  if (reserva.estado === ESTADOS_DA_RESERVA.CANCELADA) {
    return T.motivos[reserva.motivoCancelamento] ?? T.estados.cancelada;
  }

  return T.estados[reserva.estado] ?? reserva.estado;
}

/**
 * "Maria, Consulta, das 09:00 às 10:00, com Dra. Ana, Confirmado": o rótulo do bloco.
 *
 * @param {import('../api/quadro.api.js').ReservaDaTela} reserva
 * @param {string} fuso
 */
export function rotuloDaReserva(reserva, fuso) {
  return [
    reserva.pessoaNome || T.semNome,
    reserva.servicoNome,
    `das ${formatarHora(reserva.inicio, fuso)} às ${formatarHora(reserva.fim, fuso)}`,
    `com ${reserva.recursoNome}`,
    textoDoEstado(reserva),
  ]
    .filter(Boolean)
    .join(', ');
}

/**
 * "09:00 – 10:00".
 *
 * @param {{ inicio: string, fim: string }} reserva
 * @param {string} fuso
 */
export const faixaDeHoras = (reserva, fuso) =>
  `${formatarHora(reserva.inicio, fuso)} – ${formatarHora(reserva.fim, fuso)}`;
