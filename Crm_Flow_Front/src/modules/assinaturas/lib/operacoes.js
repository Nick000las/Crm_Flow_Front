/**
 * @file Operações do DONO numa cobrança (M9.6): desfazer o pagamento, reembolsar, dar e desfazer
 * desconto e adiar. Quando cada uma cabe, o corpo de cada pedido e o valor resultante. Puro.
 */
import { centavosDeReais, textoDeCentavos } from '../../../lib/dinheiro.js';
import { dataValida, formatarDia } from '../../financeiro/lib/financeiro.js';
import { reembolsaPeloAsaas } from './asaas.js';
import { COBRANCA_ABERTA, COBRANCA_PAGA, somarDias } from './ciclo.js';
import { erroDoMotivo } from './contratacao.js';
import { lerPercentual } from './cupons.js';
import { avisoComReativacao } from './pagamento.js';

/** O que se deve, ou o que foi pago. A prévia não traz `aPagarCentavos`: nela, não há desconto dado. */
export const aPagarDe = ({ aPagarCentavos, valorCentavos }) => aPagarCentavos ?? valorCentavos;

/** O que entrou: o Asaas pode receber mais do que se devia (multa, juros). @param {any} cobranca paga */
export const recebidoDe = (cobranca) => aPagarDe(cobranca) + (cobranca.acrescimoCentavos ?? 0);

/** Quanto do pagamento ainda pode voltar, sem o que o Asaas já está devolvendo. */
export const saldoAReembolsar = (cobranca) =>
  recebidoDe(cobranca) -
  (cobranca.reembolsadoCentavos ?? 0) -
  (cobranca.asaas?.reembolsoPedidoCentavos ?? 0);

/** Na ordem do menu. @typedef {'desfazerPagamento' | 'reembolso' | 'desconto' | 'desfazerDesconto' | 'adiamento'} Operacao */

/**
 * @param {any} cobranca
 * @param {string} hoje
 * @returns {Operacao[]}
 */
export function operacoesDaCobranca(cobranca, hoje) {
  const aberta = cobranca.estado === COBRANCA_ABERTA;
  const paga = cobranca.estado === COBRANCA_PAGA;
  const cabe = {
    reembolso: paga && saldoAReembolsar(cobranca) > 0,
    // O que veio do Asaas só volta por reembolso.
    desfazerPagamento: paga && !cobranca.asaas && !cobranca.reembolsadoCentavos,
    desconto: aberta,
    desfazerDesconto: aberta && cobranca.descontoCentavos > 0,
    adiamento: aberta && Boolean(cobranca.adiavelAte) && cobranca.adiavelAte >= hoje,
  };

  return /** @type {Operacao[]} */ (Object.keys(cabe).filter((operacao) => cabe[operacao]));
}

/** @returns {{ corpo?: any, erros?: Record<string, string> }} */
function resultado(corpo, erros, motivo) {
  const erro = erroDoMotivo(motivo);
  const todos = { ...erros, ...(erro && { motivo: erro }) };

  return Object.keys(todos).length > 0
    ? { erros: todos }
    : { corpo: { ...corpo, motivo: motivo.trim() } };
}

/** Desfazer o pagamento ou o desconto: só o motivo. @param {{ motivo: string }} valores */
export const lerMotivo = ({ motivo }) => resultado({}, {}, motivo);

/**
 * @param {{ valorCentavos: string, devolvidoEm: string, forma: string, motivo: string }} valores
 * @param {{ cobranca: any, chave: string, hoje: string }} contexto `chave`: a mesma em todo reenvio
 */
export function lerReembolso(valores, { cobranca, chave, hoje }) {
  const { motivo } = valores;
  const peloAsaas = reembolsaPeloAsaas(cobranca);
  // Pelo Asaas, a API pede os dois e não os usa: é hoje, na forma em que foi pago.
  const { devolvidoEm, forma } = peloAsaas
    ? { devolvidoEm: hoje, forma: cobranca.pagamento.forma }
    : valores;
  const saldo = saldoAReembolsar(cobranca);
  const pagoEm = cobranca.pagamento?.pagoEm;
  const lido = centavosDeReais(valores.valorCentavos);
  const valorCentavos = 'valor' in lido ? lido.valor : 0;
  const erros = {};

  if (valorCentavos <= 0) {
    erros.valorCentavos = 'Informe um valor maior que zero, como 50,00.';
  } else if (valorCentavos > saldo) {
    erros.valorCentavos = `Dá para devolver até ${textoDeCentavos(saldo)}.`;
  }

  if (peloAsaas) {
    return resultado({ chave, valorCentavos, devolvidoEm, forma }, erros, motivo);
  }

  if (!dataValida(devolvidoEm)) {
    erros.devolvidoEm = 'Informe o dia da devolução.';
  } else if (devolvidoEm > hoje) {
    erros.devolvidoEm = 'A data da devolução não pode estar no futuro.';
  } else if (pagoEm && devolvidoEm < pagoEm) {
    erros.devolvidoEm = `O pagamento foi em ${formatarDia(pagoEm)}: use esse dia ou depois.`;
  }

  if (!forma) {
    erros.forma = 'Escolha a forma da devolução.';
  }

  return resultado({ chave, valorCentavos, devolvidoEm, forma }, erros, motivo);
}

export const TIPOS_DE_DESCONTO = Object.freeze(['percentual', 'fixo']);

const CEM_POR_CENTO = 10_000;

/** O mesmo arredondamento do back: ao centavo, e o meio sobe. */
const fatia = (valorCentavos, percentual) =>
  Math.floor(
    (2 * valorCentavos * Math.round(percentual * 100) + CEM_POR_CENTO) / (2 * CEM_POR_CENTO),
  );

/** Quanto o pedido tira da cobrança: sempre sobre o valor original. */
const descontoDoCorpo = ({ tipo, percentual, valorCentavos }, cobranca) =>
  tipo === 'percentual' ? fatia(cobranca.valorCentavos, percentual) : valorCentavos;

/** O de 100%, que quita e não tem volta. */
export const quitaACobranca = (corpo, cobranca) =>
  descontoDoCorpo(corpo, cobranca) === cobranca.valorCentavos;

/** Só vai o campo do tipo escolhido: o do outro dá 400. */
function lerValorDoDesconto(valores, cobranca) {
  if (valores.tipo === 'percentual') {
    const lido = lerPercentual(valores.percentual);

    if ('erro' in lido) {
      return { erros: { percentual: lido.erro } };
    }

    return fatia(cobranca.valorCentavos, lido.valor) > 0
      ? { corpo: { tipo: 'percentual', percentual: lido.valor } }
      : { erros: { percentual: 'Esse percentual não chega a um centavo.' } };
  }

  const lido = centavosDeReais(valores.valorCentavos);

  if (!('valor' in lido) || lido.valor <= 0) {
    return { erros: { valorCentavos: 'Informe um valor maior que zero, como 50,00.' } };
  }

  return lido.valor > cobranca.valorCentavos
    ? {
        erros: {
          valorCentavos: `O desconto vai até ${textoDeCentavos(cobranca.valorCentavos)}.`,
        },
      }
    : { corpo: { tipo: 'fixo', valorCentavos: lido.valor } };
}

/** @param {{ tipo: string, percentual: string, valorCentavos: string, motivo: string }} valores @param {any} cobranca */
export function lerDesconto(valores, cobranca) {
  const { corpo, erros } = lerValorDoDesconto(valores, cobranca);

  return resultado(corpo, erros, valores.motivo);
}

/**
 * Quanto fica a cobrança com o que já foi digitado, ou `null` se ainda não dá para dizer.
 *
 * @returns {{ descontoCentavos: number, aPagarCentavos: number } | null}
 */
export function previaDoDesconto(valores, cobranca) {
  const { corpo } = lerValorDoDesconto(valores, cobranca);

  if (!corpo) {
    return null;
  }

  const descontoCentavos = descontoDoCorpo(corpo, cobranca);

  return { descontoCentavos, aPagarCentavos: cobranca.valorCentavos - descontoCentavos };
}

const originalDe = ({ vencimento, vencimentoOriginal }) => vencimentoOriginal ?? vencimento;

/** O primeiro dia para onde dá para adiar. @param {any} cobranca @param {string} hoje */
export function adiavelDesde(cobranca, hoje) {
  const depoisDoOriginal = somarDias(originalDe(cobranca), 1);

  return depoisDoOriginal > hoje ? depoisDoOriginal : hoje;
}

/** @param {{ vencimento: string, motivo: string }} valores @param {{ cobranca: any, hoje: string }} contexto */
export function lerAdiamento({ vencimento, motivo }, { cobranca, hoje }) {
  const desde = adiavelDesde(cobranca, hoje);
  const { adiavelAte } = cobranca;
  const erros = {};

  if (!dataValida(vencimento)) {
    erros.vencimento = 'Informe o novo vencimento.';
  } else if (vencimento < desde || vencimento > adiavelAte) {
    erros.vencimento = `Use um dia de ${formatarDia(desde)} a ${formatarDia(adiavelAte)}.`;
  } else if (vencimento === cobranca.vencimento) {
    erros.vencimento = 'Esse já é o vencimento atual.';
  }

  return resultado({ vencimento }, erros, motivo);
}

/**
 * O aviso depois da operação. Só adiar e quitar com desconto podem trazer a empresa de volta.
 *
 * @param {{ operacao: Operacao, corpo: any }} pedido
 * @param {any} cobranca a de antes
 * @param {any} assinatura a da resposta
 */
export function avisoDaOperacao({ operacao, corpo }, cobranca, assinatura) {
  switch (operacao) {
    case 'desfazerPagamento':
      return 'Pagamento desfeito. A cobrança voltou a ficar em aberto.';
    case 'reembolso':
      return reembolsaPeloAsaas(cobranca)
        ? `Reembolso de ${textoDeCentavos(corpo.valorCentavos)} aceito pelo Asaas. Pode demorar a aparecer na cobrança.`
        : `Reembolso de ${textoDeCentavos(corpo.valorCentavos)} registrado.`;
    case 'desfazerDesconto':
      return 'Desconto desfeito.';
    case 'adiamento':
      return avisoComReativacao(
        `Vencimento adiado para ${formatarDia(corpo.vencimento)}.`,
        assinatura,
      );
    default:
      return quitaACobranca(corpo, cobranca)
        ? avisoComReativacao('Cobrança quitada com o desconto.', assinatura)
        : 'Desconto dado.';
  }
}
