/**
 * @file Regras puras da moderação da conversa (S2-G08): quem pode agir (o MASTER só lê), o selo e a
 * linha de "quem e quando" do bloqueio, e se a mensagem já vem marcada como ofensiva.
 */
import { ROLES } from '../../../../lib/roles.js';
import { DIRECOES } from '../constants.js';
import { TEXTOS_MODERACAO as T } from './moderacao-textos.js';

/** Quem bloqueia contato e marca mensagem (`PAPEIS_QUE_AGEM_NO_INBOX` do back). */
export const PAPEIS_QUE_MODERAM = Object.freeze([ROLES.DONO, ROLES.OPERADOR]);

/** @param {string | null | undefined} papel */
export function podeModerar(papel) {
  return PAPEIS_QUE_MODERAM.includes(papel);
}

/**
 * Só a mensagem recebida do cliente pode ser marcada (o back recusa as outras).
 *
 * @param {{ direcao?: string } | null | undefined} mensagem
 * @param {string | null | undefined} papel
 */
export function podeMarcarOfensiva(mensagem, papel) {
  return mensagem?.direcao === DIRECOES.ENTRADA && podeModerar(papel);
}

/**
 * A mensagem está marcada: o estado local (resposta do PUT) ganha do que veio na lista.
 *
 * @param {{ ofensiva?: boolean, ofensivaEm?: string | null } | null | undefined} mensagem
 * @param {boolean | null | undefined} [local]
 */
export function estaMarcadaComoOfensiva(mensagem, local = null) {
  if (typeof local === 'boolean') {
    return local;
  }

  return mensagem?.ofensiva === true || Boolean(mensagem?.ofensivaEm);
}

/**
 * A linha "Bloqueado por Fulano em 10/12 14:30." (sem quem, omite o "por").
 *
 * @param {{ bloqueadoEm?: string | null, bloqueadoPor?: { nome?: string | null } | null } | null | undefined} bloqueio
 * @param {(iso: string) => string} formatar
 * @returns {string | null}
 */
export function linhaDoBloqueio(bloqueio, formatar) {
  if (!bloqueio?.bloqueadoEm) {
    return null;
  }

  return T.quemQuando(bloqueio.bloqueadoPor?.nome ?? null, formatar(bloqueio.bloqueadoEm));
}

/** Atributo `title` do selo: quem e quando, ou a explicação curta se faltar o dado. */
export function ajudaDoSelo(bloqueio, formatar) {
  return T.seloAjuda(
    bloqueio?.bloqueadoPor?.nome ?? null,
    bloqueio?.bloqueadoEm ? formatar(bloqueio.bloqueadoEm) : null,
  );
}
