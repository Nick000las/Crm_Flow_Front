/**
 * @file A migração de quem paga por fora para a assinatura (M9.8): a data do primeiro vencimento, o corpo
 * da prévia e da confirmação, e o que a tela diz de uma assinatura migrada. Puro.
 */
import { textoDeCentavos } from '../../../lib/dinheiro.js';
import { dataValida, formatarDia } from '../../financeiro/lib/financeiro.js';
import { lerPaginaDaUrl } from './assinaturas.js';
import { rotuloDaForma } from './catalogo.js';
import { lerContratacao, valoresDaContratacao } from './contratacao.js';

export const SEM_AVISO_AO_CLIENTE = 'O sistema não avisa o cliente. Combine com ele antes.';

/** @param {URLSearchParams} params */
export const lerFiltroDaMigracao = (params) => ({
  busca: params.get('busca') ?? '',
  ...lerPaginaDaUrl(params),
});

/** `data: null` é "a sugerida", que acompanha o ciclo; depois que a pessoa escolhe, vale a dela. */
export const valoresDaMigracao = (clienteId) => ({
  ...valoresDaContratacao(clienteId),
  data: null,
});

const sugerida = (sugestao, ciclo) => sugestao?.primeiroVencimento[ciclo] ?? '';

/** @param {{ data: string | null, ciclo: string }} valores @param {any} sugestao da lista, ou `null` */
export const dataDaMigracao = ({ data, ciclo }, sugestao) => data ?? sugerida(sugestao, ciclo);

/** @param {{ data: string | null, ciclo: string }} valores @param {any} sugestao */
export function ajudaDaData(valores, sugestao) {
  const data = dataDaMigracao(valores, sugestao);
  const daSugestao = sugerida(sugestao, valores.ciclo);

  if (!sugestao && !data) {
    return 'Não há pagamento registrado. Confirme com o cliente quando vence o próximo.';
  }

  if (data === daSugestao) {
    return `Sugerida pelo último pagamento. O cliente continua vencendo no dia ${sugestao.diaVencimento}.`;
  }

  return [
    dataValida(data) && `O cliente passa a vencer no dia ${Number(data.slice(-2))}.`,
    daSugestao && `A sugestão era ${formatarDia(daSugestao)}.`,
  ]
    .filter(Boolean)
    .join(' ');
}

/**
 * O corpo da contratação, com a data. O `diaVencimento` só vai com a data sugerida: ele guarda o dia
 * 31 de quem vence em 28/02. O limite de um ciclo à frente é o back que confere.
 *
 * @param {ReturnType<typeof valoresDaMigracao>} valores
 * @param {{ planos: any[], linhas: any[], sugestao: any, hoje: string }} dados
 */
export function lerMigracao(valores, { sugestao, hoje, ...catalogo }) {
  const { corpo, erros } = lerContratacao(valores, catalogo);
  const primeiroVencimento = dataDaMigracao(valores, sugestao);
  const erro = !dataValida(primeiroVencimento)
    ? 'Informe a data do próximo vencimento.'
    : primeiroVencimento <= hoje && 'O próximo vencimento precisa ser depois de hoje.';

  if (erros || erro) {
    return { erros: { ...erros, ...(erro && { primeiroVencimento: erro }) } };
  }

  return {
    corpo: {
      ...corpo,
      primeiroVencimento,
      ...(primeiroVencimento === sugerida(sugestao, valores.ciclo) && {
        diaVencimento: sugestao.diaVencimento,
      }),
    },
  };
}

/** "Venceu em 25/03/2027 · pago em 26/03/2027 · Pix". @param {any} pagamento */
export const detalheDoPagamento = ({ vencimento, pagoEm, forma }) =>
  [
    vencimento && `Vencimento ${formatarDia(vencimento)}`,
    pagoEm && `pago em ${formatarDia(pagoEm)}`,
    forma && rotuloDaForma(forma),
  ]
    .filter(Boolean)
    .join(' · ');

/** @param {any} pagamento ou `null` */
export const valorDoPagamento = (pagamento) =>
  pagamento ? textoDeCentavos(pagamento.valorCentavos) : 'Nenhum registrado';

/** @param {{ migracao?: any }} assinatura */
export const migracaoDesfeita = ({ migracao }) => migracao?.desfeita === true;

/**
 * Enquanto vale o período pago por fora, até quando; `null` depois dele, ou em quem não migrou.
 *
 * @param {any} assinatura
 * @returns {{ texto: string, detalhe: string | null } | null}
 */
export function avisoDaMigracao(assinatura) {
  const { migracao, periodo, pausa, cancelamento, canceladaEm } = assinatura;

  if (!migracao || canceladaEm) {
    return null;
  }

  const dia = formatarDia(migracao.primeiroVencimento);

  if (!migracao.podeDesfazer && periodo?.renovaEm !== migracao.primeiroVencimento) {
    return null;
  }

  return {
    texto: `Pago por fora até ${dia}.`,
    // Com pausa, cancelamento ou suspensão, a cobrança desse dia não é certa.
    detalhe:
      migracao.podeDesfazer && !pausa && !cancelamento ? `Primeira cobrança em ${dia}.` : null,
  };
}
