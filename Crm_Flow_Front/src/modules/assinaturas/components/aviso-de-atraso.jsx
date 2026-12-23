/**
 * @file O aviso no topo da assinatura em atraso ou suspensa (M9.4): quanto está em aberto e desde
 * quando.
 */
import { TriangleAlert } from 'lucide-react';

import { textoDeCentavos } from '@/lib/dinheiro';
import { formatarMomento } from '@/lib/status-plataforma';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import { SUSPENSA } from '../lib/ciclo';

/** @param {{ assinatura: any }} props */
export function AvisoDeAtraso({ assinatura }) {
  const { situacao, emAbertoCentavos, inadimplenteDesde, suspensaEm } = assinatura;
  const suspensa = situacao === SUSPENSA;

  if (!suspensa && !inadimplenteDesde) {
    return null;
  }

  return (
    <div
      className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm"
      role="status"
    >
      <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-destructive" />
      <div className="grid min-w-0 gap-0.5">
        {inadimplenteDesde && (
          <p className="font-medium">Em atraso desde {formatarDia(inadimplenteDesde)}.</p>
        )}
        {suspensa && (
          <p className="font-medium">
            Suspensa desde {formatarMomento(suspensaEm)}. A empresa está sem acesso e nada novo é
            cobrado.
          </p>
        )}
        {emAbertoCentavos > 0 && (
          <p>
            <span className="font-medium tabular-nums">{textoDeCentavos(emAbertoCentavos)}</span> em
            aberto.
          </p>
        )}
      </div>
    </div>
  );
}
