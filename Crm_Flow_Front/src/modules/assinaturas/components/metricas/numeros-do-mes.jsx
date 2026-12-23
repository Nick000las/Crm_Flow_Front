/**
 * @file Os números do mês atual das métricas (M9.7), com a diferença para o anterior, e o que está
 * dentro e fora do MRR.
 */
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';

import { StatCard } from '@/components/stat-card';
import { cn } from '@/lib/utils';
import { rotuloDoMes } from '@/modules/crm/lib/forecast-textos';

import { indicadoresDoMes, situacoesDoMes, textoDaComparacao } from '../../lib/metricas';
import { SelosDoMes } from './tabela-mensal';

const SETAS = Object.freeze({ subiu: ArrowUp, desceu: ArrowDown, igual: Minus });

function Diferenca({ diferenca: { texto, sentido, bom } }) {
  const Seta = SETAS[sentido];

  return (
    <span
      className={cn(
        'flex items-center gap-1 font-medium tabular-nums',
        bom === true && 'text-success',
        bom === false && 'text-destructive',
      )}
    >
      <Seta aria-hidden="true" className="size-3.5 shrink-0" />
      {texto}
    </span>
  );
}

/** @param {{ meses: any[] }} props */
export function NumerosDoMes({ meses }) {
  const atual = meses[meses.length - 1];
  const nome = rotuloDoMes(atual.mes);

  return (
    <section
      aria-labelledby="metricas-numeros"
      className="grid gap-3"
      data-tour="assinaturas-metricas-numeros"
    >
      <div className="grid gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold first-letter:uppercase" id="metricas-numeros">
            {nome}
          </h2>
          <SelosDoMes mes={atual} />
        </div>
        <p className="text-xs text-muted-foreground">{textoDaComparacao(meses)}</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {indicadoresDoMes(meses).map(({ chave, rotulo, valor, diferenca, detalhe, ajuda }) => (
          <li className="grid" key={chave}>
            <StatCard
              description={
                <span className="grid gap-1.5">
                  {diferenca && <Diferenca diferenca={diferenca} />}
                  {detalhe && <span className="text-foreground">{detalhe}</span>}
                  <span>{ajuda}</span>
                </span>
              }
              label={rotulo}
              value={valor}
            />
          </li>
        ))}
      </ul>
      <dl className="grid gap-3 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2 lg:grid-cols-5">
        {situacoesDoMes(atual).map(([rotulo, valor]) => (
          <div className="min-w-0" key={rotulo}>
            <dt className="text-xs text-muted-foreground">{rotulo}</dt>
            <dd className="tabular-nums">{valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
