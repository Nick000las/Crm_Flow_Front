/**
 * @file O acerto do mês em leitura: a porcentagem grande, a faixa e a frase que a explica.
 */
import { Badge } from '@/components/ui/badge';

import { faixaDaAssertividade, porcentagem, textoDeLeitura } from '../../../lib/assertividade';
import {
  AJUDA_FAIXA,
  ROTULOS_FAIXA,
  TEXTOS_ASSERTIVIDADE,
} from '../../../lib/assertividade-textos';

const VARIANTE = Object.freeze({ otimista: 'warning', boa: 'success', pessimista: 'info' });

/**
 * @param {{ mes?: import('../../../api/assertividade.api').MesAssertividade | null }} props
 */
export function LeituraAssertividade({ mes }) {
  const taxa = mes && !mes.semDados ? porcentagem(mes.assertividade) : null;
  const faixa = mes && !mes.semDados ? faixaDaAssertividade(mes.assertividade) : null;

  return (
    <section
      aria-label="Leitura do acerto"
      className="grid gap-x-6 gap-y-3 rounded-xl border border-border bg-card p-4 shadow-xs sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:p-5"
    >
      {taxa && (
        <p className="text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">{taxa}</p>
      )}
      <div className="grid gap-1.5 text-sm sm:only:col-span-2">
        {faixa && (
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            <Badge variant={VARIANTE[faixa]}>{ROTULOS_FAIXA[faixa]}</Badge>
            {AJUDA_FAIXA[faixa]}
          </p>
        )}
        {mes && <p className="text-foreground">{textoDeLeitura(mes)}</p>}
        <p className="text-xs text-muted-foreground">
          {TEXTOS_ASSERTIVIDADE.ajudaLeitura} {TEXTOS_ASSERTIVIDADE.ajudaSnapshot}
        </p>
      </div>
    </section>
  );
}
