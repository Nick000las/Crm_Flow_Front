/**
 * @file Regras puras da seção "Equipes e filas" e da presença (S3-C01 a S3-C03): quem configura, o
 * limite digitado, os membros da fila, a presença que vale agora e a carga de cada destino da
 * transferência. A autorização real é do back.
 */
import { ROLES } from '../../../lib/roles.js';
import { TEXTOS_AVISO_DE_LIMITE } from './equipes-textos.js';

/** Presença que vale agora. */
export const ESTADOS_DA_PRESENCA = Object.freeze({
  DISPONIVEL: 'disponivel',
  AUSENTE: 'ausente',
  FORA_DO_HORARIO: 'foraDoHorario',
});

/** Só o DONO configura o roteamento, as filas e os limites. @param {string | undefined} papel */
export const podeConfigurarEquipes = (papel) => papel === ROLES.DONO;

/**
 * O limite digitado: vazio = sem limite (`null`); inteiro na faixa = o número; senão `undefined`
 * (inválido).
 *
 * @param {string} texto
 * @param {{ limiteMinimo: number, limiteMaximo: number }} limites
 * @returns {number | null | undefined}
 */
export function limiteDoTexto(texto, { limiteMinimo, limiteMaximo }) {
  const limpo = String(texto ?? '').trim();

  if (!limpo) {
    return null;
  }

  if (!/^\d+$/u.test(limpo)) {
    return undefined;
  }

  const numero = Number(limpo);

  return numero >= limiteMinimo && numero <= limiteMaximo ? numero : undefined;
}

/** O limite como texto do campo. @param {number | null | undefined} limite */
export const textoDoLimite = (limite) =>
  limite === null || limite === undefined ? '' : String(limite);

/**
 * Marca ou desmarca uma pessoa da fila, mantendo a ordem de quem já estava.
 *
 * @param {string[]} membros
 * @param {string} usuarioId
 * @returns {string[]}
 */
export function alternarMembro(membros, usuarioId) {
  return membros.includes(usuarioId)
    ? membros.filter((id) => id !== usuarioId)
    : [...membros, usuarioId];
}

/**
 * O que vale agora para a pessoa: fora do horário vence a marca.
 *
 * @param {{ disponivel: boolean, disponivelAgora: boolean, dentroDoHorario?: boolean }} presenca
 */
export function estadoDaPresenca(presenca) {
  if (presenca.dentroDoHorario === false) {
    return ESTADOS_DA_PRESENCA.FORA_DO_HORARIO;
  }

  return presenca.disponivel ? ESTADOS_DA_PRESENCA.DISPONIVEL : ESTADOS_DA_PRESENCA.AUSENTE;
}

/**
 * Estado de um atendente no painel do dono (o painel traz `dentroDoHorario` à parte).
 *
 * @param {{ disponivel: boolean, disponivelAgora: boolean }} atendente
 * @param {boolean} dentroDoHorario
 */
export const estadoDoAtendente = (atendente, dentroDoHorario) =>
  estadoDaPresenca({ ...atendente, dentroDoHorario });

/**
 * O texto do `aviso` que o back devolve ao assumir uma conversa acima do limite; `''` sem ele.
 *
 * @param {{ codigo?: string, abertas?: number, limite?: number } | null | undefined} aviso
 */
export function textoDoAvisoDeLimite(aviso) {
  return aviso?.codigo === 'acima_do_limite'
    ? TEXTOS_AVISO_DE_LIMITE.acima(aviso.abertas, aviso.limite)
    : '';
}

/**
 * O destino da transferência já está no limite (ou acima)? Só com o roteamento ligado e limite.
 *
 * @param {{ abertas?: number, limite?: number | null } | null | undefined} destino
 */
export function destinoNoLimite(destino) {
  return (
    typeof destino?.limite === 'number' &&
    typeof destino?.abertas === 'number' &&
    destino.abertas >= destino.limite
  );
}

/**
 * O rótulo do destino no seletor da transferência: o nome e, com o roteamento ligado, a presença
 * e a carga ("Ana · ausente · 3 de 5").
 *
 * @param {{ nome: string, disponivelAgora?: boolean, abertas?: number, limite?: number | null }} destino
 * @param {boolean} roteamentoAtivo
 * @param {{ ausente: string, carga: (abertas: number, limite: number | null) => string }} textos
 */
export function rotuloDoDestino(destino, roteamentoAtivo, textos) {
  if (!roteamentoAtivo || typeof destino.abertas !== 'number') {
    return destino.nome;
  }

  const partes = [destino.nome];

  if (destino.disponivelAgora === false) {
    partes.push(textos.ausente);
  }

  partes.push(textos.carga(destino.abertas, destino.limite ?? null));

  return partes.join(' · ');
}
