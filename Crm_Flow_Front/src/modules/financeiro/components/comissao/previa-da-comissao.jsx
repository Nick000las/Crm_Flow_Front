/**
 * @file O exemplo numérico da regra de comissão e a prévia do que o assistente propôs (M7.4). Os
 * números vêm do back, da mesma conta que a baixa faz; aqui só se mostra.
 */
import { textoDeCentavos } from '@/lib/dinheiro';

import { FORMAS } from '../../lib/financeiro';

/** @param {{ exemplo: { valorCentavos: number, custoCentavos: number, forma: string, baseCentavos: number, comissaoCentavos: number } }} props */
export function ExemploDaComissao({ exemplo }) {
  const linhas = [
    ['Cliente paga', textoDeCentavos(exemplo.valorCentavos)],
    ['Forma', FORMAS[exemplo.forma] ?? exemplo.forma],
    exemplo.custoCentavos > 0 && ['Custo', textoDeCentavos(exemplo.custoCentavos)],
    ['Base da comissão', textoDeCentavos(exemplo.baseCentavos)],
  ].filter(Boolean);

  return (
    <dl className="grid gap-1 rounded-lg border border-border p-3 text-sm">
      {linhas.map(([rotulo, valor]) => (
        <div className="flex justify-between gap-3" key={rotulo}>
          <dt className="text-muted-foreground">{rotulo}</dt>
          <dd className="tabular-nums">{valor}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-3 border-t border-border pt-1 font-semibold">
        <dt>Comissão</dt>
        <dd className="tabular-nums">{textoDeCentavos(exemplo.comissaoCentavos)}</dd>
      </div>
    </dl>
  );
}

function Retrato({ titulo, retrato }) {
  return (
    <section className="grid min-w-0 content-start gap-2 rounded-lg border border-border/70 bg-surface/60 p-3">
      <h4 className="text-xs font-medium text-muted-foreground">{titulo}</h4>
      <p className="text-sm font-medium break-words">{retrato.texto}</p>
      <ExemploDaComissao exemplo={retrato.exemplo} />
    </section>
  );
}

/** @param {{ proposta: { previa: { texto: string, exemplo: any, antes: { texto: string, exemplo: any } | null } } }} props */
export function PropostaDeComissao({ proposta: { previa } }) {
  return (
    <div className="grid gap-2">
      <div className={previa.antes ? 'grid gap-3 sm:grid-cols-2' : 'grid gap-3'}>
        {previa.antes && <Retrato retrato={previa.antes} titulo="Como está hoje" />}
        <Retrato retrato={previa} titulo={previa.antes ? 'Como vai ficar' : 'Nova regra'} />
      </div>
      <p className="text-xs text-muted-foreground">
        Exemplo com valores fictícios. Nada foi salvo ainda.
      </p>
    </div>
  );
}
