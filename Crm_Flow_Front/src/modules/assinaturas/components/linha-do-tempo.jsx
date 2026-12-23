/**
 * @file Lista de acontecimentos com os dias de cada um, para os exemplos das regras.
 */
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

/** @param {{ linhas: ([string, string[]] | null | false)[] }} props o que for vazio não aparece */
export function LinhaDoTempo({ linhas }) {
  return (
    <dl className="grid gap-2 rounded-lg border border-border p-3 text-sm">
      {linhas.filter(Boolean).map(([rotulo, dias]) => (
        <div className="flex flex-wrap justify-between gap-x-3" key={rotulo}>
          <dt className="text-muted-foreground">{rotulo}</dt>
          <dd className="font-medium tabular-nums">{dias.map(formatarDia).join(', ')}</dd>
        </div>
      ))}
    </dl>
  );
}
