/**
 * @file Regras puras da seção "Custo por mês" (S2-H03): valor por mensagem digitado em reais,
 * linhas da tabela e total. Sem preço padrão da Meta: sem valor informado, só a contagem.
 */
import { textoDeCentavos } from '../../../lib/dinheiro.js';
import { TEXTOS_CUSTOS } from './custos-textos.js';

/**
 * @typedef {{ marketing: number | null, utility: number | null, authentication: number | null }} ValoresDaMeta
 * @typedef {{
 *   mes: string,
 *   ia: { totalCentavos: number },
 *   meta: {
 *     mensagens: { marketing: number, utility: number, authentication: number,
 *       semCategoria: number, total: number },
 *     custoCentavos: number | null, completo: boolean,
 *   },
 *   totalCentavos: number, totalParcial: boolean,
 * }} CustoDoMes
 * @typedef {{
 *   moeda: 'BRL', valoresPorMensagem: ValoresDaMeta, valorInformado: boolean,
 *   aviso: string | null, meses: CustoDoMes[],
 * }} CustosMensais
 */

export const CATEGORIAS = Object.freeze(['marketing', 'utility', 'authentication']);

const CASAS = 4;
const REAIS = /^\d+([.,]\d{1,4})?$/;
const MAXIMO = 1000;

/**
 * Texto digitado em reais → número com até 4 casas. Vazio = `null` (não informado). Inválido,
 * negativo ou acima de R$ 1.000 = `{ erro: true }`.
 *
 * @param {string} texto
 * @returns {{ valor: number | null } | { erro: true }}
 */
export function valorDeReais(texto) {
  const limpo = String(texto ?? '')
    .replace(/R\$/g, '')
    .replace(/\s/g, '');

  if (limpo === '') {
    return { valor: null };
  }

  if (!REAIS.test(limpo)) {
    return { erro: true };
  }

  const valor = Number(limpo.replace(',', '.'));

  return valor <= MAXIMO ? { valor } : { erro: true };
}

/** Número em reais → texto do campo ("0,3625"); `null` = "". @param {number | null | undefined} valor */
export function textoDoValor(valor) {
  if (typeof valor !== 'number' || !Number.isFinite(valor)) {
    return '';
  }

  return valor.toFixed(CASAS).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
}

/** Campos digitados → `ValoresDaMeta`, ou `{ erros }` por categoria. @param {Record<string,string>} campos */
export function valoresDosCampos(campos) {
  /** @type {Record<string, number | null>} */
  const valores = {};
  /** @type {Record<string, string>} */
  const erros = {};

  for (const categoria of CATEGORIAS) {
    const lido = valorDeReais(campos[categoria]);

    if ('erro' in lido) {
      erros[categoria] = TEXTOS_CUSTOS.valorInvalido;
    } else {
      valores[categoria] = lido.valor;
    }
  }

  return Object.keys(erros).length > 0
    ? { erros }
    : { valores: /** @type {ValoresDaMeta} */ (valores) };
}

/**
 * Depois de salvar, cada campo mostra o valor como o sistema o escreve ("0,30" → "0,3"). O que
 * mudou enquanto salvava fica como foi digitado.
 *
 * @param {Record<string, string>} atuais @param {Record<string, string>} enviados
 * @param {ValoresDaMeta} valores
 */
export const camposDepoisDeSalvar = (atuais, enviados, valores) =>
  Object.fromEntries(
    CATEGORIAS.map((c) => [c, atuais[c] === enviados[c] ? textoDoValor(valores[c]) : atuais[c]]),
  );

/** Mês sem gasto de IA e sem mensagem da Meta não vira linha. @param {CustoDoMes} mes */
export const mesComUso = (mes) =>
  mes.ia.totalCentavos > 0 || mes.meta.mensagens.total > 0 || mes.totalCentavos > 0;

/**
 * Linha da tabela: a contagem sempre; reais só quando há valor informado.
 *
 * @param {CustoDoMes} mes
 */
export function linhaDoMes(mes) {
  const { mensagens, custoCentavos } = mes.meta;

  return {
    mes: mes.mes,
    ia: textoDeCentavos(mes.ia.totalCentavos),
    marketing: mensagens.marketing,
    utilidade: mensagens.utility,
    autenticacao: mensagens.authentication,
    semCategoria: mensagens.semCategoria,
    meta: custoCentavos === null ? TEXTOS_CUSTOS.semValor : textoDeCentavos(custoCentavos),
    total: textoDeCentavos(mes.totalCentavos),
    parcial: mes.totalParcial,
  };
}
