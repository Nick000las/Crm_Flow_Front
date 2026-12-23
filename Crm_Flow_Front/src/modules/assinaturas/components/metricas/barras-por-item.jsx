/**
 * @file Lista das métricas (M9.7) com uma barra proporcional ao maior valor: planos e faixas de atraso.
 */
import { textoDeCentavos } from '@/lib/dinheiro';

/**
 * @param {{ rotulo: string, cor: string,
 *   itens: { chave: string, rotulo: string, detalhe: string, valorCentavos: number }[] }} props
 */
export function BarrasPorItem({ rotulo, cor, itens }) {
  const maior = Math.max(...itens.map(({ valorCentavos }) => valorCentavos));

  return (
    <ul
      aria-label={rotulo}
      className="grid gap-4 rounded-xl border border-border bg-card p-4 text-sm"
    >
      {itens.map((item) => (
        <li className="grid gap-1.5" key={item.chave}>
          <div className="flex items-baseline justify-between gap-4">
            <span className="min-w-0 break-words">
              <span className="font-medium">{item.rotulo}</span>{' '}
              <span className="block text-xs text-muted-foreground sm:inline">{item.detalhe}</span>
            </span>
            <span className="shrink-0 font-medium tabular-nums">
              {textoDeCentavos(item.valorCentavos)}
            </span>
          </div>
          <div aria-hidden="true" className="h-2">
            {item.valorCentavos > 0 && (
              <div
                className="h-full min-w-1 rounded-r-sm"
                style={{ background: cor, width: `${(item.valorCentavos / maior) * 100}%` }}
              />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
