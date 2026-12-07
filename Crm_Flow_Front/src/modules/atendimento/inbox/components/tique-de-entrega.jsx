/**
 * @file Tique de entrega de uma mensagem de saída (relógio, um tique, dois tiques, lida ou
 * falha), com o estado também em texto para leitor de tela.
 */
import { Check, CheckCheck, CircleAlert, Clock } from 'lucide-react';

import { cn } from '@/lib/utils';

import { TIQUES } from '../constants';
import { rotuloDoTique } from '../lib/inbox';

const ICONES = Object.freeze({
  [TIQUES.PENDENTE]: { Icone: Clock, cor: 'text-muted-foreground' },
  [TIQUES.ENVIADO]: { Icone: Check, cor: 'text-muted-foreground' },
  [TIQUES.ENTREGUE]: { Icone: CheckCheck, cor: 'text-muted-foreground' },
  [TIQUES.LIDO]: { Icone: CheckCheck, cor: 'text-info' },
  [TIQUES.FALHOU]: { Icone: CircleAlert, cor: 'text-destructive' },
});

/** @param {{ tique: string | null, className?: string }} props */
export function TiqueDeEntrega({ tique, className }) {
  if (!tique) {
    return null;
  }

  const { Icone, cor } = ICONES[tique] ?? ICONES[TIQUES.ENVIADO];

  return (
    <span className={cn('inline-flex items-center', cor, className)} data-tique={tique}>
      <Icone aria-hidden="true" className="size-3.5" />
      <span className="sr-only">{rotuloDoTique(tique)}</span>
    </span>
  );
}
