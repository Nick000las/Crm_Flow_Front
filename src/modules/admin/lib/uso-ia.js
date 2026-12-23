/**
 * @file Regras puras de normalização, estado de bloqueio e conversão de teto de IA no painel master.
 */
import { centavosDeReais, reaisDeCentavos } from '../../../lib/dinheiro.js';
import { TEXTOS_USO_IA_ADMIN } from './uso-ia-textos.js';

/**
 * Uso de IA por empresa (B7), painel do MASTER. Puro.
 *
 * Aqui `permitido` e `motivo` seguem o **mês listado** (na tela da empresa,
 * o estado de agora). O teto é editado em reais e vai em centavos inteiros;
 * `null` = sem teto = IA bloqueada (toda empresa começa assim), e 0 também
 * bloqueia.
 *
 * @typedef {{
 *   tenantId: string, nome: string, totalCentavos: number,
 *   tetoCentavos: number | null, percentual: number | null,
 *   permitido: boolean, motivo?: string,
 * }} UsoIaDoTenant
 * @typedef {{ semTeto: boolean, reais: string }} ValoresTeto
 */

// Os mesmos `motivo` da rota da empresa (`MOTIVOS_IA`, módulo atendimento),
// repetidos aqui porque os módulos não se importam.
const SITUACAO_DO_MOTIVO = Object.freeze({
  ia_desligada: TEXTOS_USO_IA_ADMIN.situacaoIaDesligada,
  teto_nao_definido: TEXTOS_USO_IA_ADMIN.situacaoSemTeto,
  teto_mensal: TEXTOS_USO_IA_ADMIN.situacaoTetoAtingido,
});

/**
 * Situação no mês listado: `{ texto, liberada }` (a tela põe ícone junto,
 * nunca só cor).
 *
 * @param {Pick<UsoIaDoTenant, 'permitido' | 'motivo'>} item
 */
export function situacaoDoTenant(item) {
  if (item.permitido) {
    return { texto: TEXTOS_USO_IA_ADMIN.situacaoLiberada, liberada: true };
  }

  return {
    texto: SITUACAO_DO_MOTIVO[item.motivo] ?? TEXTOS_USO_IA_ADMIN.situacaoBloqueada,
    liberada: false,
  };
}

/** @param {Pick<UsoIaDoTenant, 'tetoCentavos'>} item @returns {ValoresTeto} */
export function valoresDoTeto(item) {
  const semTeto = item.tetoCentavos === null || item.tetoCentavos === undefined;

  return { semTeto, reais: semTeto ? '' : reaisDeCentavos(item.tetoCentavos) };
}

/**
 * `{ valor }` para o PUT (`tetoCentavos`: inteiro ou `null`) ou `{ erro }`.
 *
 * @param {ValoresTeto} valores
 * @returns {{ valor: number | null } | { erro: string }}
 */
export function tetoParaEnvio(valores) {
  if (valores.semTeto) {
    return { valor: null };
  }

  const resultado = centavosDeReais(valores.reais);

  return 'erro' in resultado ? { erro: TEXTOS_USO_IA_ADMIN.erroValor } : resultado;
}

/** Aviso de que o valor bloqueia a IA (sem teto ou 0); `null` nos demais. @param {ValoresTeto} valores */
export function avisoDoTeto(valores) {
  const envio = tetoParaEnvio(valores);

  return 'valor' in envio && (envio.valor === null || envio.valor === 0)
    ? TEXTOS_USO_IA_ADMIN.avisoBloqueia
    : null;
}

/** Guarda de formato da lista; a ordem é a do back (maior uso primeiro). @param {unknown} resposta */
export function normalizarUsoIaAdmin(resposta) {
  return Array.isArray(resposta)
    ? resposta.filter((item) => item && typeof item.tenantId === 'string')
    : [];
}
