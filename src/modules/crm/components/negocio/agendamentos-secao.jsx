/**
 * @file Seção "Agendamentos" do painel do negócio (S3-A02): só consulta das reservas da agenda
 * vinculadas a este negócio. Existe com o módulo agenda contratado; marcar, remarcar e cancelar
 * continuam na ficha da pessoa. Nada aqui move o negócio.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';
import { ItemDeAgendamento } from '@/modules/agenda/components/item-de-agendamento';
import {
  useAgendaDisponivel,
  useReservasDaOportunidade,
} from '@/modules/agenda/hooks/use-reservas';
import { TEXTOS_AGENDAMENTOS as T } from '@/modules/agenda/lib/agendamentos-textos';

/** @param {{ oportunidadeId: string }} props */
function Lista({ oportunidadeId }) {
  const consulta = useReservasDaOportunidade(oportunidadeId);
  const esperou = useEsperou(consulta.isPending);

  if (consulta.isPending) {
    return (
      <div aria-busy="true" className="grid gap-2">
        <LoadingState somenteLeitor label={T.carregando} />
        <Skeleton className="h-16" />
      </div>
    );
  }

  if (consulta.error) {
    return (
      <div className="grid gap-2">
        <ApiErrorAlert error={consulta.error} title={T.erro} />
        <Button
          className="w-fit"
          onClick={() => void consulta.refetch()}
          size="sm"
          type="button"
          variant="outline"
        >
          {T.tentarDeNovo}
        </Button>
      </div>
    );
  }

  const { fuso, proximas, passadas } = consulta.data;
  const reservas = [...proximas, ...passadas];

  if (reservas.length === 0) {
    return (
      <div className={cn('grid gap-1 text-sm text-muted-foreground', esperou && 'flow-aparece')}>
        <p>{T.vazioNegocio}</p>
        <p className="text-xs">{T.vazioNegocioAjuda}</p>
      </div>
    );
  }

  return (
    <ul className={cn('grid gap-2', esperou && 'flow-aparece')}>
      {reservas.map((reserva) => (
        <ItemDeAgendamento key={reserva.id} fuso={fuso} reserva={reserva} />
      ))}
    </ul>
  );
}

/** @param {{ oportunidadeId: string }} props */
export function AgendamentosSecao({ oportunidadeId }) {
  if (!useAgendaDisponivel()) {
    return null;
  }

  return (
    <section aria-label={T.titulo} className="grid gap-2">
      <h3 className="text-sm font-semibold">{T.titulo}</h3>
      <Lista oportunidadeId={oportunidadeId} />
    </section>
  );
}
