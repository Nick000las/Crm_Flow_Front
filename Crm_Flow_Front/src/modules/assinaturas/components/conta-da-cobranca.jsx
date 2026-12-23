/**
 * @file A conta aberta de uma cobrança (M9.2): período, vencimento, cada linha e o total. O desconto, o
 * crédito e o proporcional vêm negativos da API.
 */
import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import { textoDoPeriodo } from '../lib/ciclo';
import { aPagarDe } from '../lib/operacoes';

/** @param {{ cobranca: { periodoInicio: string, periodoFim: string, vencimento: string, valorCentavos: number, itens: any[], descontoCentavos?: number, aPagarCentavos?: number } }} props */
export function ContaDaCobranca({ cobranca }) {
  const { periodoInicio, periodoFim, vencimento, valorCentavos, itens } = cobranca;
  const { descontoCentavos } = cobranca;

  return (
    <div className="grid gap-2 text-sm">
      <p className="text-muted-foreground">
        {textoDoPeriodo(periodoInicio, periodoFim)} · vence em {formatarDia(vencimento)}
      </p>
      <ul className="grid gap-1">
        {itens.map((item, indice) => (
          // As linhas não têm id e a ordem não muda.
          <li className="flex justify-between gap-3" key={indice}>
            <span className="min-w-0 break-words">
              {item.descricao}
              {item.quantidade > 1 && ` (${item.quantidade.toLocaleString('pt-BR')})`}
            </span>
            <span className="shrink-0 tabular-nums">{textoDeCentavos(item.valorCentavos)}</span>
          </li>
        ))}
      </ul>
      <p className="flex justify-between gap-3 border-t border-border pt-2 font-semibold">
        <span>Total</span>
        <span className="tabular-nums">{textoDeCentavos(valorCentavos)}</span>
      </p>
      {descontoCentavos > 0 && (
        <>
          <p className="flex justify-between gap-3">
            <span>Desconto dado</span>
            <span className="tabular-nums">{textoDeCentavos(-descontoCentavos)}</span>
          </p>
          <p className="flex justify-between gap-3 font-semibold">
            <span>Com o desconto</span>
            <span className="tabular-nums">{textoDeCentavos(aPagarDe(cobranca))}</span>
          </p>
        </>
      )}
    </div>
  );
}
