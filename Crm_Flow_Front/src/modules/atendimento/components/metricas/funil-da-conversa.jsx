/**
 * @file Funil da conversa (MET-13): uma barra por etapa, de uma cor só (a mesma medida), com o nome,
 * a quantidade e a taxa sempre escritos. A lista é o próprio texto acessível; a barra é enfeite.
 */
import { useId } from 'react';

import { Card } from '@/components/ui/card';

import { etapasDoFunil, textoDoNumero } from '../../lib/metricas';
import { TEXTOS_METRICAS as T } from '../../lib/metricas-textos';

/** @param {{ funil: { etapa: string, conversas: number, taxa: number | null }[] }} props */
export function FunilDaConversa({ funil }) {
  const id = useId();

  return (
    <Card aria-labelledby={id} as="section" className="grid gap-4 p-5" layout="plain">
      <div className="grid gap-1">
        <h2 className="text-sm font-semibold tracking-tight" id={id}>
          {T.tituloFunil}
        </h2>
        <p className="text-xs text-muted-foreground">{T.funilAjuda}</p>
      </div>
      <ol className="grid gap-3">
        {etapasDoFunil(funil).map((etapa) => (
          <li className="grid gap-1" key={etapa.etapa}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
              <span>{etapa.rotulo}</span>
              <span className="tabular-nums">
                <span className="font-semibold">{textoDoNumero(etapa.conversas)}</span>{' '}
                <span className="text-xs text-muted-foreground">{T.funilTaxa(etapa.taxa)}</span>
              </span>
            </div>
            <div aria-hidden="true" className="h-2.5 rounded-sm bg-muted">
              <div className="h-full rounded-sm bg-info" style={{ width: `${etapa.largura}%` }} />
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
