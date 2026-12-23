/**
 * @file Regras puras de exibição de uso de IA do tenant: teto, barra de cota, bloqueio e tabela por modelo.
 */
import { textoDeCentavos } from '../../../lib/dinheiro.js';
import { ehMes } from '../../../lib/mes.js';
import { MOTIVOS_IA } from '../constants.js';
import { TEXTOS_USO_IA } from './uso-ia-textos.js';

/**
 * Uso de IA do mês (B7), tela da empresa. Puro.
 *
 * Dinheiro em centavos (até 4 casas), arredondado só na exibição. O
 * `percentual` vem do back e é `null` sem teto ou com teto 0. `permitido` e
 * `motivo` dizem o estado de **agora**, mesmo num mês passado.
 *
 * @typedef {{
 *   modelo: string, chamadas: number, tokensEntrada: number,
 *   tokensSaida: number, tokensCache: number, totalCentavos: number,
 * }} UsoPorModelo
 * @typedef {{
 *   mes: string, totalCentavos: number, tetoCentavos: number | null,
 *   percentual: number | null, porModelo: UsoPorModelo[],
 *   permitido: boolean, motivo?: string,
 * }} UsoIa
 */

// "novembro de 2026": comum, em `src/lib/mes.js`.
export { textoDoMes } from '../../../lib/mes.js';

/** `?mes=` válido ou `null` (o back usa o mês atual). @param {string | null | undefined} param */
export function mesDaUrl(param) {
  return ehMes(param) ? param : null;
}

const TEXTO_DO_MOTIVO = Object.freeze({
  [MOTIVOS_IA.IA_DESLIGADA]: TEXTOS_USO_IA.motivoIaDesligada,
  [MOTIVOS_IA.TETO_NAO_DEFINIDO]: TEXTOS_USO_IA.motivoTetoNaoDefinido,
  [MOTIVOS_IA.TETO_MENSAL]: TEXTOS_USO_IA.motivoTetoMensal,
});

/**
 * Texto da faixa de bloqueio; `null` com a IA liberada. Motivo desconhecido
 * ainda avisa (texto genérico), nunca some.
 *
 * @param {Pick<UsoIa, 'permitido' | 'motivo'>} uso
 */
export function motivoDoBloqueio(uso) {
  if (uso.permitido !== false) {
    return null;
  }

  return TEXTO_DO_MOTIVO[uso.motivo] ?? TEXTOS_USO_IA.motivoDesconhecido;
}

/** Barra só com teto maior que zero e percentual. @param {Pick<UsoIa, 'percentual' | 'tetoCentavos'>} uso */
export function mostraBarra(uso) {
  return (
    typeof uso.percentual === 'number' &&
    typeof uso.tetoCentavos === 'number' &&
    uso.tetoCentavos > 0
  );
}

/**
 * Texto do alerta de 100% da barra. Com a faixa de `teto_mensal` na tela, a
 * barra não repete a mesma notícia.
 *
 * @param {Pick<UsoIa, 'permitido' | 'motivo'>} uso
 * @returns {string | null}
 */
export function alertaDaBarra(uso) {
  return uso.permitido === false && uso.motivo === MOTIVOS_IA.TETO_MENSAL
    ? null
    : TEXTOS_USO_IA.alertaCheio;
}

/** Teto na tela: "R$ 50,00" ou "Sem limite definido". @param {Pick<UsoIa, 'tetoCentavos'>} uso */
export function textoDoTeto(uso) {
  return uso.tetoCentavos === null || uso.tetoCentavos === undefined
    ? TEXTOS_USO_IA.semTeto
    : textoDeCentavos(uso.tetoCentavos);
}

const INTEIRO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 });
const inteiro = (valor) =>
  typeof valor === 'number' && Number.isFinite(valor) ? INTEIRO.format(valor) : '—';

/**
 * Linhas da tabela por modelo, na ordem da resposta, já em texto.
 *
 * @param {Pick<UsoIa, 'porModelo'>} uso
 */
export function linhasPorModelo(uso) {
  return (Array.isArray(uso.porModelo) ? uso.porModelo : []).map((item) => ({
    modelo: item.modelo,
    chamadas: inteiro(item.chamadas),
    tokensEntrada: inteiro(item.tokensEntrada),
    tokensSaida: inteiro(item.tokensSaida),
    tokensCache: inteiro(item.tokensCache),
    total: textoDeCentavos(item.totalCentavos),
  }));
}
