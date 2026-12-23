/**
 * @file O exemplo da prévia da regra do ciclo (M9.2): subir e descer de plano no meio do mês. Os
 * números vêm do back.
 */
import { textoDeCentavos } from '@/lib/dinheiro';

import { textoDoRateio } from '../lib/contratacao';
import { rotuloDoEfeito } from '../lib/regra-do-ciclo';

/** @param {{ exemplo: Record<'subir' | 'descer', { deCentavos: number, paraCentavos: number, efeito: string, rateioCentavos: number }> }} props */
export function ExemploDoCiclo({ exemplo }) {
  return (
    <ul className="grid gap-2 text-sm">
      {[exemplo.subir, exemplo.descer].map((caso) => (
        <li className="grid gap-0.5 rounded-lg border border-border p-3" key={caso.deCentavos}>
          <p className="font-medium tabular-nums">
            De {textoDeCentavos(caso.deCentavos)} para {textoDeCentavos(caso.paraCentavos)}
          </p>
          <p className="text-muted-foreground">
            {rotuloDoEfeito(caso.efeito)}. {textoDoRateio(caso.rateioCentavos)}
          </p>
        </li>
      ))}
    </ul>
  );
}
