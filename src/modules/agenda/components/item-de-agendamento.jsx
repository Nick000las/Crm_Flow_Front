/**
 * @file Uma linha de agendamento (S2-B08): data e hora no fuso do tenant, estado, recurso,
 * serviço e quem criou, com "Remarcar" e "Cancelar" quando a pessoa pode e ainda dá tempo.
 */
import { CalendarClock, CalendarX2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SituacaoDosLembretes } from '@/modules/atendimento/components/situacao-dos-lembretes';

import {
  estadoDaReserva,
  formatarDataHora,
  podeMudarReserva,
  textoDaOrigem,
} from '../lib/agendamentos';
import { TEXTOS_AGENDAMENTOS as T } from '../lib/agendamentos-textos';

/**
 * @param {{
 *   reserva: import('../api/reservas.api').Reserva,
 *   fuso: string,
 *   compacto?: boolean,
 *   lembretes?: import('@/modules/atendimento/api/lembretes.api').EstadoDosLembretesDaReserva,
 *   onRemarcar?: ((reserva: import('../api/reservas.api').Reserva) => void) | null,
 *   onCancelar?: ((reserva: import('../api/reservas.api').Reserva) => void) | null,
 * }} props  `compacto`: o painel da conversa (sem o "quem criou"); sem as ações, só leitura
 */
export function ItemDeAgendamento({
  reserva,
  fuso,
  compacto = false,
  lembretes,
  onRemarcar,
  onCancelar,
}) {
  const estado = estadoDaReserva(reserva);
  const quando = formatarDataHora(reserva.inicio, fuso);
  const mudavel = podeMudarReserva(reserva);
  const detalhe = [reserva.servicoNome, reserva.recursoNome && `${T.com} ${reserva.recursoNome}`]
    .filter(Boolean)
    .join(' ');

  return (
    <li
      className="surface-subtle grid min-w-0 gap-1.5 p-3"
      data-agendamento={reserva.id}
      data-estado={reserva.estado}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
        <time className="text-sm font-medium tabular-nums" dateTime={reserva.inicio}>
          {quando}
        </time>
        <Badge variant={estado.variante}>{estado.rotulo}</Badge>
      </div>
      <p className="text-xs break-words text-muted-foreground">
        {detalhe || reserva.recursoNome}
        {!compacto && ` · ${textoDaOrigem(reserva.origem)}`}
      </p>
      <SituacaoDosLembretes estado={lembretes} />
      {mudavel && (onRemarcar || onCancelar) && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {onRemarcar && reserva.servicoId && (
            <Button onClick={() => onRemarcar(reserva)} size="xs" type="button" variant="outline">
              <CalendarClock aria-hidden="true" data-icon="inline-start" />
              {T.remarcar}
              <span className="sr-only"> o agendamento de {quando}</span>
            </Button>
          )}
          {onCancelar && (
            <Button onClick={() => onCancelar(reserva)} size="xs" type="button" variant="ghost">
              <CalendarX2 aria-hidden="true" data-icon="inline-start" />
              {T.cancelar}
              <span className="sr-only"> de {quando}</span>
            </Button>
          )}
        </div>
      )}
    </li>
  );
}
