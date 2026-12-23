/**
 * @file Notificações do módulo Assinaturas (M9.3): os avisos da cobrança pelo Asaas, que abrem a
 * assinatura. Puro.
 */
import { rotaDaAssinatura, ROTAS_ASSINATURAS } from './assinaturas.js';

export const TIPOS_DO_ASAAS = Object.freeze([
  'assinaturas.asaas_falha',
  'assinaturas.asaas_sobra',
  'assinaturas.asaas_a_mais',
  'assinaturas.asaas_estorno_recusado',
  'assinaturas.asaas_contestada',
  'assinaturas.asaas_contestacao_perdida',
]);

/** @param {Record<string, unknown> | null} dados @param {string} tipo */
export function destinoAssinaturas(dados, tipo) {
  if (!TIPOS_DO_ASAAS.includes(tipo)) {
    return null;
  }

  const assinaturaId = dados?.assinaturaId;

  return typeof assinaturaId === 'string' && assinaturaId
    ? rotaDaAssinatura(assinaturaId)
    : ROTAS_ASSINATURAS.ASSINATURAS;
}
