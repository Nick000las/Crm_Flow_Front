/**
 * @file Regras puras da assinatura do atendente (S2-G08): a opção do seletor a partir da
 * preferência do back (`true`/`false`/`null`), o corpo do PUT e a prévia "*Nome:* texto" que espelha
 * o envio do back.
 */
import { ROLES } from '../../../lib/roles.js';

/** Chaves do seletor da preferência. */
export const OPCOES_DA_ASSINATURA = Object.freeze({
  SEGUIR: 'seguir',
  ATIVA: 'ativa',
  DESATIVADA: 'desativada',
});

/** Quem tem preferência própria (`PAPEIS_QUE_AGEM_NO_INBOX` do back; o MASTER só lê). */
export const PAPEIS_COM_PREFERENCIA = Object.freeze([ROLES.DONO, ROLES.OPERADOR]);

/** Só o DONO muda o padrão da empresa. */
export const PAPEIS_DO_PADRAO = Object.freeze([ROLES.DONO]);

/** Espelha `LIMITE_DO_NOME_NA_ASSINATURA` do back. */
export const LIMITE_DO_NOME_NA_ASSINATURA = 40;

/** @param {boolean | null | undefined} preferencia */
export function opcaoDaPreferencia(preferencia) {
  if (preferencia === true) {
    return OPCOES_DA_ASSINATURA.ATIVA;
  }

  return preferencia === false ? OPCOES_DA_ASSINATURA.DESATIVADA : OPCOES_DA_ASSINATURA.SEGUIR;
}

/**
 * O valor do PUT `/minha`: `null` volta a seguir o padrão.
 *
 * @param {string} opcao
 * @returns {boolean | null}
 */
export function preferenciaDaOpcao(opcao) {
  if (opcao === OPCOES_DA_ASSINATURA.ATIVA) {
    return true;
  }

  return opcao === OPCOES_DA_ASSINATURA.DESATIVADA ? false : null;
}

/** @param {string | null | undefined} papel */
export const podeDefinirPadrao = (papel) => PAPEIS_DO_PADRAO.includes(papel);

/** @param {string | null | undefined} papel */
export const podeTerPreferencia = (papel) => PAPEIS_COM_PREFERENCIA.includes(papel);

/**
 * O nome como o back o assina: sem o que o WhatsApp leria como formatação, em uma linha, até 40.
 *
 * @param {unknown} nome
 * @returns {string | null}
 */
export function nomeParaPrevia(nome) {
  if (typeof nome !== 'string') {
    return null;
  }

  const limpo = nome
    .replace(/[\r\n*_~`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, LIMITE_DO_NOME_NA_ASSINATURA)
    .trim();

  return limpo.length > 0 ? limpo : null;
}

/**
 * A prévia da mensagem: "*Nome:* texto" quando assina; o texto puro quando não.
 *
 * @param {{ ativa: boolean, nome: string | null | undefined, texto: string }} entrada
 * @returns {{ assinada: boolean, assinatura: string | null, texto: string }}
 */
export function previaDaAssinatura({ ativa, nome, texto }) {
  const limpo = nomeParaPrevia(nome);

  if (!ativa || !limpo) {
    return { assinada: false, assinatura: null, texto };
  }

  return { assinada: true, assinatura: `*${limpo}:*`, texto };
}

/**
 * O que valeria para o usuário com a opção escolhida, antes de gravar (a prévia acompanha o seletor).
 *
 * @param {string} opcao
 * @param {boolean | null | undefined} padraoDoTenant
 */
export function valeComAOpcao(opcao, padraoDoTenant) {
  const preferencia = preferenciaDaOpcao(opcao);

  return typeof preferencia === 'boolean' ? preferencia : padraoDoTenant === true;
}
