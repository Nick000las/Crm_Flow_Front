/**
 * @file Receita influenciada pelo bot (MET-07): o valor dos negócios ganhos no período, quantos são
 * e quantos estão sem valor, com a regra escrita embaixo.
 */
import { useId } from 'react';

import { Card } from '@/components/ui/card';
import { textoDeCentavos } from '@/lib/dinheiro';

import { textoDoNumero } from '../../lib/metricas';
import { TEXTOS_METRICAS as T } from '../../lib/metricas-textos';

/** @param {{ receita: { valor: number, negocios: number, semValor: number, janelaDias: number } }} props */
export function ReceitaInfluenciada({ receita }) {
  const id = useId();

  return (
    <Card aria-labelledby={id} as="section" className="grid gap-1 p-5" layout="plain">
      <h2 className="text-sm font-semibold tracking-tight" id={id}>
        {T.tituloReceita}
      </h2>
      <p className="text-2xl font-semibold tracking-tight tabular-nums">
        {textoDeCentavos(Math.round(receita.valor * 100))}
      </p>
      <p className="text-xs text-muted-foreground tabular-nums">
        {T.receitaNegocios(textoDoNumero(receita.negocios))}
        {receita.semValor > 0 && ` · ${T.receitaSemValor(textoDoNumero(receita.semValor))}`}
      </p>
      <p className="text-xs text-muted-foreground">{T.receitaAjuda(receita.janelaDias)}</p>
    </Card>
  );
}
