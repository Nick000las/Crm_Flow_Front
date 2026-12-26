/**
 * @file A regra "Cobrança pelo Asaas" (M9.3, `assinaturas.cobranca`): padrão, limites, leitura do
 * formulário e o texto em português. Puro.
 */
import { lerInteiro } from './assinaturas.js';
import { contar } from './ciclo.js';

export const TIPO_COBRANCA = Object.freeze({ tipo: 'assinaturas.cobranca', sensivel: true });
export const NOME_DA_COBRANCA = 'Cobrança pelo Asaas';

/** O que o back aplica sem regra ativa. */
export const COBRANCA_PADRAO = Object.freeze({
  antecedenciaDias: 5,
  multaPercentual: 0,
  jurosPercentual: 0,
  tentativasDoCartao: 3,
  intervaloDoCartaoDias: 2,
});

export const LIMITES_DA_COBRANCA = Object.freeze({
  antecedenciaDias: 10,
  multaPercentual: 2,
  jurosPercentual: 1,
  tentativasDoCartao: 5,
  intervaloDoCartaoDias: 10,
});

const comVirgula = (valor) => String(valor).replace('.', ',');

/**
 * Os dados da regra como texto dos campos. A regra antiga vem sem `intervaloDoCartaoDias`: vale o
 * padrão, como no back.
 *
 * @param {Partial<typeof COBRANCA_PADRAO>} dados
 */
export const valoresDaRegraDaCobranca = (dados) =>
  Object.fromEntries(
    Object.entries(COBRANCA_PADRAO).map(([campo, padrao]) => [
      campo,
      comVirgula(dados[campo] ?? padrao),
    ]),
  );

/** Só o intervalo não aceita zero. */
const MINIMOS = Object.freeze({ intervaloDoCartaoDias: 1 });

function lerContagem(texto, max, min = 0) {
  const lido = lerInteiro(texto, { min, max });

  return lido.valor === null || lido.erro
    ? { erro: `Use um número inteiro de ${min} a ${max}.` }
    : lido;
}

const TAXA = /^\d{1,2}([.,]\d{1,2})?$/;

/** O zero vale: sem multa, sem juros. */
function lerTaxa(texto, max) {
  const limpo = texto.trim();
  const valor = TAXA.test(limpo) ? Number(limpo.replace(',', '.')) : NaN;

  return valor <= max ? { valor } : { erro: `Use de 0 a ${max}%, com até duas casas.` };
}

/**
 * O formulário → `dados` da regra. Os erros usam os caminhos da API (`dados.multaPercentual`).
 *
 * @param {Record<string, string>} valores
 * @returns {{ dados?: any, erros?: Record<string, string> }}
 */
export function lerRegraDaCobranca(valores) {
  const lidos = Object.entries(LIMITES_DA_COBRANCA).map(([campo, max]) => [
    campo,
    (campo.endsWith('Percentual') ? lerTaxa : lerContagem)(valores[campo], max, MINIMOS[campo]),
  ]);
  const erros = lidos.filter(([, { erro }]) => erro);

  return erros.length > 0
    ? { erros: Object.fromEntries(erros.map(([campo, { erro }]) => [`dados.${campo}`, erro])) }
    : { dados: Object.fromEntries(lidos.map(([campo, { valor }]) => [campo, valor])) };
}

/** @param {Partial<typeof COBRANCA_PADRAO>} dados */
export function descreverRegraDaCobranca(dados) {
  const {
    antecedenciaDias,
    multaPercentual,
    jurosPercentual,
    tentativasDoCartao,
    intervaloDoCartaoDias,
  } = { ...COBRANCA_PADRAO, ...dados };
  const atraso = [
    multaPercentual > 0 && `multa de ${comVirgula(multaPercentual)}%`,
    jurosPercentual > 0 && `juros de ${comVirgula(jurosPercentual)}% ao mês`,
  ].filter(Boolean);

  return [
    antecedenciaDias === 0
      ? 'O link vai por e-mail no dia do vencimento.'
      : `O link vai por e-mail ${contar(antecedenciaDias, 'dia', 'dias')} antes do vencimento.`,
    `Depois do vencimento, ${atraso.join(' e ') || 'sem multa nem juros'}.`,
    tentativasDoCartao === 0
      ? 'O cartão automático é cobrado só no vencimento.'
      : `Cartão recusado: até ${contar(tentativasDoCartao, 'nova tentativa', 'novas tentativas')}, a cada ${contar(intervaloDoCartaoDias, 'dia', 'dias')}.`,
  ].join(' ');
}
