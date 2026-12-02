/**
 * @file Constantes e resolução de destino das notificações de uso de IA (`uso_ia_80` e `uso_ia_100`).
 */
import { ROTAS_ATENDIMENTO } from '../constants.js';
import { mesDaUrl } from './uso-ia.js';

/** Aviso de 80% do teto de IA (B7). */
export const TIPO_USO_IA_80 = 'uso_ia_80';
/** Aviso de 100% do teto de IA (B7): a IA parou no mês. */
export const TIPO_USO_IA_100 = 'uso_ia_100';

/** Avisos de 80% e 100% do teto de IA (B7), `dados: { mes, nivel }`. */
export const TIPOS_AVISO_USO_IA = Object.freeze([TIPO_USO_IA_80, TIPO_USO_IA_100]);

/**
 * Para onde a notificação do Atendimento leva. O aviso de uso de IA abre a
 * tela de uso no mês do aviso (sem `mes` válido, no mês atual). Outro tipo
 * não tem regra aqui (`null`: o sino cai no `dados.rota`).
 *
 * @param {Record<string, unknown> | null} dados
 * @param {string} tipo
 * @returns {string | null}
 */
export function destinoAtendimento(dados, tipo) {
  if (!TIPOS_AVISO_USO_IA.includes(tipo)) {
    return null;
  }

  const mes = mesDaUrl(typeof dados?.mes === 'string' ? dados.mes : null);

  return mes ? `${ROTAS_ATENDIMENTO.USO_IA}?mes=${mes}` : ROTAS_ATENDIMENTO.USO_IA;
}
