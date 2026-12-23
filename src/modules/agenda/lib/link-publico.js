/**
 * @file Regras puras da aba "Link de agendamento" (S3-B01): o nome de cada link, os recursos que
 * cada escopo aceita e a URL absoluta para copiar.
 */
import { TIPOS_DE_RECURSO } from '../constants.js';
import { TEXTOS_LINK_PUBLICO as T } from './link-publico-textos.js';

export const ESCOPOS_DO_LINK = Object.freeze({
  EMPRESA: 'empresa',
  UNIDADE: 'unidade',
  PROFISSIONAL: 'profissional',
});

const TIPO_DO_ESCOPO = Object.freeze({
  [ESCOPOS_DO_LINK.UNIDADE]: TIPOS_DE_RECURSO.UNIDADE,
  [ESCOPOS_DO_LINK.PROFISSIONAL]: TIPOS_DE_RECURSO.PROFISSIONAL,
});

/**
 * @param {{ escopo: string, recurso: { nome: string } | null }} link
 */
export function nomeDoLink(link) {
  return link.recurso?.nome ?? T.escopos[link.escopo] ?? '';
}

/**
 * Os recursos ativos que o escopo aceita, sem os que já têm link vigente.
 *
 * @param {{ id: string, tipo: string, nome: string, ativo: boolean }[]} recursos
 * @param {string} escopo
 * @param {{ escopo: string, recurso: { id: string } | null }[]} links
 */
export function recursosDoEscopo(recursos, escopo, links) {
  const tipo = TIPO_DO_ESCOPO[escopo];

  if (!tipo) {
    return [];
  }

  const comLink = new Set(links.map((link) => link.recurso?.id).filter(Boolean));

  return recursos.filter(
    (recurso) => recurso.tipo === tipo && recurso.ativo && !comLink.has(recurso.id),
  );
}

/** A empresa já tem link vigente? (só cabe um) */
export const empresaTemLink = (links) =>
  links.some((link) => link.escopo === ESCOPOS_DO_LINK.EMPRESA);

/**
 * O back devolve a URL absoluta quando tem `FRONTEND_URL`; senão, o caminho.
 *
 * @param {string} url
 * @param {string} origem
 */
export function urlCompleta(url, origem) {
  return /^https?:\/\//iu.test(url) ? url : new URL(url, origem).toString();
}
