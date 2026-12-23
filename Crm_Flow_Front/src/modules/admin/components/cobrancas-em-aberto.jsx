/**
 * @file 409 `RESOURCE_CONFLICT` ao lançar pagamento de empresa com assinatura (M9.4): as cobranças em
 * aberto, para escolher uma. Escolher só preenche o formulário; quem lança é o MASTER.
 */
import { useId } from 'react';

import { Button } from '@/components/ui/button';
import { textoDeCentavos } from '@/lib/dinheiro';

import { formatarData } from '../lib/pagamentos';

/**
 * @param {{ cobrancas: { id: string, valorCentavos: number, vencimento: string }[],
 *   onEscolher: (cobranca: { valorCentavos: number, vencimento: string }) => void }} props
 */
export function CobrancasEmAberto({ cobrancas, onEscolher }) {
  const titulo = useId();

  if (cobrancas.length === 0) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        Esta empresa não tem cobrança em aberto agora.
      </p>
    );
  }

  return (
    <section aria-labelledby={titulo} className="grid gap-2" role="status">
      <h3 className="text-sm font-medium" id={titulo}>
        Qual cobrança foi paga?
      </h3>
      <ul className="rounded-lg border border-border">
        {cobrancas.map((cobranca) => (
          <li
            className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-3 py-2 text-sm last:border-b-0"
            key={cobranca.id}
          >
            <span className="tabular-nums">
              <span className="font-medium">{textoDeCentavos(cobranca.valorCentavos)}</span> · vence
              em {formatarData(cobranca.vencimento)}
            </span>
            <Button onClick={() => onEscolher(cobranca)} size="sm" type="button" variant="outline">
              Usar esta
              <span className="sr-only">
                {' '}
                de {textoDeCentavos(cobranca.valorCentavos)}, vencimento{' '}
                {formatarData(cobranca.vencimento)}
              </span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
