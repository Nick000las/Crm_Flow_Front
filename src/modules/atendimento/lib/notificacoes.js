/**
 * @file Constantes e destino das notificações do Atendimento (uso de IA, status de template e
 * avisos de vendas do bot).
 */
import { ROTAS_ATENDIMENTO } from '../constants.js';
import { linkDaConversa } from '../inbox/lib/filtros.js';
import { mesDaUrl } from './uso-ia.js';

/** Aviso de 80% do teto de IA (B7). */
export const TIPO_USO_IA_80 = 'uso_ia_80';
/** Aviso de 100% do teto de IA (B7): a IA parou no mês. */
export const TIPO_USO_IA_100 = 'uso_ia_100';

/** Template rejeitado, pausado ou desativado pela Meta (S1-F02). */
export const TIPO_TEMPLATE_STATUS = 'template_status';

/** Lead quente no atendimento (S1-C10), `dados: { conversaId, pessoaId, rodadaId, oportunidadeId }`. */
export const TIPO_LEAD_QUENTE = 'lead_quente';

/** Dados da conversa que o bot não gravou (S1-C04), `dados: { conversaId, pessoaId, rodadaId, itens }`. */
export const TIPO_DADOS_PARA_REVISAR = 'dados_para_revisar';

/** Colega mencionou você numa nota interna (S2-G03), `dados: { conversaId, notaId }`. */
export const TIPO_MENCAO_NA_NOTA = 'mencao_na_nota';

/** O cliente preencheu a anamnese (S3-A06), `dados.rota` leva à agenda no dia. */
export const TIPO_ANAMNESE_PREENCHIDA = 'anamnese_preenchida';

/** Conversa adiada chegou à data (S2-G05), `dados: { conversaId }`. */
export const TIPO_CONVERSA_ADIADA_VOLTOU = 'conversa_adiada_voltou';

/** Prazo de primeira resposta (S3-C04) e reencaminhamento (S3-C05), `dados: { conversaId }`. */
export const TIPO_SLA_PERTO = 'sla_perto';
export const TIPO_SLA_ESTOURADO = 'sla_estourado';
export const TIPO_CONVERSA_REENCAMINHADA = 'conversa_reencaminhada';

/**
 * Avisos que abrem a conversa no inbox por `dados.conversaId`: vendas do bot, menção em nota,
 * conversa adiada que voltou e prazo de resposta.
 */
const TIPOS_DA_CONVERSA = Object.freeze([
  TIPO_LEAD_QUENTE,
  TIPO_DADOS_PARA_REVISAR,
  TIPO_MENCAO_NA_NOTA,
  TIPO_CONVERSA_ADIADA_VOLTOU,
  TIPO_SLA_PERTO,
  TIPO_SLA_ESTOURADO,
  TIPO_CONVERSA_REENCAMINHADA,
]);

/** Avisos de 80% e 100% do teto de IA (B7), `dados: { mes, nivel }`. */
const TIPOS_AVISO_USO_IA = Object.freeze([TIPO_USO_IA_80, TIPO_USO_IA_100]);

/**
 * O inbox com a conversa do aviso aberta; sem `conversaId` válido, o inbox.
 *
 * @param {Record<string, unknown> | null} dados
 */
function destinoDaConversa(dados) {
  const conversaId = typeof dados?.conversaId === 'string' ? dados.conversaId.trim() : '';

  return conversaId
    ? `${ROTAS_ATENDIMENTO.INBOX}${linkDaConversa(conversaId, null)}`
    : ROTAS_ATENDIMENTO.INBOX;
}

/**
 * Para onde a notificação do Atendimento leva. O aviso de uso de IA abre a
 * tela de uso no mês do aviso (sem `mes` válido, no mês atual); o de template abre os
 * Templates; lead quente e dados para revisar abrem a conversa no inbox. Outro tipo não tem
 * regra aqui (`null`: o sino cai no `dados.rota`).
 *
 * @param {Record<string, unknown> | null} dados
 * @param {string} tipo
 * @returns {string | null}
 */
export function destinoAtendimento(dados, tipo) {
  if (tipo === TIPO_TEMPLATE_STATUS) {
    return ROTAS_ATENDIMENTO.TEMPLATES;
  }

  if (TIPOS_DA_CONVERSA.includes(tipo)) {
    return destinoDaConversa(dados);
  }

  if (!TIPOS_AVISO_USO_IA.includes(tipo)) {
    return null;
  }

  const mes = mesDaUrl(typeof dados?.mes === 'string' ? dados.mes : null);

  return mes ? `${ROTAS_ATENDIMENTO.USO_IA}?mes=${mes}` : ROTAS_ATENDIMENTO.USO_IA;
}
