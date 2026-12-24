/**
 * @file 'AAAA-MM' → nome do mês ('outubro'). Entrada inválida volta igual.
 */
import { FAIXAS_ASSERTIVIDADE } from '../constants.js';

/** Textos da aba "Acerto da previsão" do forecast (FC3). */
export const TEXTOS_ASSERTIVIDADE = Object.freeze({
  aba: 'Acerto da previsão',
  abaPrevisao: 'Previsão',
  semDados: 'Sem dados ainda',
  todosSemDados:
    'Ainda não há previsões para comparar. A primeira é salva na próxima segunda-feira; volte depois de um mês completo.',
  ajudaSnapshot:
    'O previsto é a previsão salva na primeira segunda-feira do mês e não muda depois.',
  ajudaLeitura: 'O acerto da previsão é o realizado dividido pelo previsto.',
  semResponsaveis: 'Nenhum responsável neste mês.',
  escolhaUmMes: 'Clique em um mês para ver por responsável.',
  soMesesFechados: 'Só meses fechados: escolha um mês anterior ao atual',
});

/** Cabeçalhos da tabela por responsável. */
export const COLUNAS_RESPONSAVEL = Object.freeze({
  responsavel: 'Responsável',
  previsto: 'Previsto',
  realizado: 'Realizado',
  assertividade: 'Acerto da previsão',
});

/** Rótulos das séries e da tooltip (nomes dos campos de `MesAssertividade`). */
export const ROTULOS_SERIE_ASSERTIVIDADE = Object.freeze({
  previsto: 'Previsto',
  realizado: 'Realizado',
  realizadoNoSnapshot: 'Realizado no início do mês',
  ponderadoNoSnapshot: 'Valor provável no início do mês',
  semana: 'Semana de referência',
  assertividade: 'Acerto da previsão',
});

/** Rótulo de cada faixa de assertividade. */
export const ROTULOS_FAIXA = Object.freeze({
  otimista: 'Previsão otimista (vendeu abaixo)',
  boa: 'Dentro do esperado',
  pessimista: 'Previsão conservadora (vendeu acima)',
});

const porcentagem = (razao) => Math.round(razao * 100);

/** Explicação de cada faixa; os percentuais vêm de `FAIXAS_ASSERTIVIDADE`. */
export const AJUDA_FAIXA = Object.freeze({
  otimista: `Previu mais do que vendeu (abaixo de ${porcentagem(FAIXAS_ASSERTIVIDADE.OTIMISTA_ABAIXO)}%).`,
  boa: `Entre ${porcentagem(FAIXAS_ASSERTIVIDADE.OTIMISTA_ABAIXO)}% e ${porcentagem(FAIXAS_ASSERTIVIDADE.PESSIMISTA_ACIMA)}% do previsto.`,
  pessimista: `Vendeu mais do que previu (acima de ${porcentagem(FAIXAS_ASSERTIVIDADE.PESSIMISTA_ACIMA)}%).`,
});

const MESES = Object.freeze([
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]);

/**
 * 'AAAA-MM' → nome do mês ('outubro'). Entrada inválida volta igual.
 * @param {string} mes
 * @returns {string}
 */
export function rotuloMesSemAno(mes) {
  const m = typeof mes === 'string' ? /^\d{4}-(\d{2})$/.exec(mes) : null;

  if (!m) {
    return mes;
  }

  const indice = Number(m[1]) - 1;

  if (indice < 0 || indice > 11) {
    return mes;
  }

  return MESES[indice];
}
