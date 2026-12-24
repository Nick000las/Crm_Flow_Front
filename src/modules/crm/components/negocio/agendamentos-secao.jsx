/**
 * @file Seção "Agendamentos" do painel do negócio (S3-A02): só consulta das reservas da agenda
 * vinculadas a este negócio. Existe com o módulo agenda contratado; marcar, remarcar e cancelar
 * continuam na ficha da pessoa. Nada aqui move o negócio.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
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

/** @param {{ consulta: ReturnType<typeof useReservasDaOportunidade> }} props */
function Lista({ consulta }) {
  const esperou = useEsperou(consulta.isPending);

  if (consulta.isPending) {
    return (
      <div aria-busy="true" className="grid w-full gap-2">
        <LoadingState somenteLeitor label={T.carregando} />
        <Skeleton className="h-16" />
      </div>
    );
  }

  if (consulta.error) {
    return (
      <div className="grid w-full gap-2">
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
      <p className={cn('text-sm text-muted-foreground', esperou && 'flow-aparece')}>
        {T.vazioNegocio}
      </p>
    );
  }

  return (
    <ul className={cn('grid w-full gap-2', esperou && 'flow-aparece')}>
      {reservas.map((reserva) => (
        <ItemDeAgendamento key={reserva.id} fuso={fuso} reserva={reserva} />
      ))}
    </ul>
  );
}

/** @param {{ oportunidadeId: string }} props */
function Secao({ oportunidadeId }) {
  const consulta = useReservasDaOportunidade(oportunidadeId);

  // Vazia, é só uma frase ao lado do título: a altura muda quando a resposta chega.
  return (
    <section aria-label={T.titulo}>
      <AlturaNaTroca
        chave={consulta.status}
        className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-2"
      >
        <h3 className="text-sm font-semibold">{T.titulo}</h3>
        <Lista consulta={consulta} />
      </AlturaNaTroca>
    </section>
  );
}

/** @param {{ oportunidadeId: string }} props */
export function AgendamentosSecao({ oportunidadeId }) {
  return useAgendaDisponivel() ? <Secao oportunidadeId={oportunidadeId} /> : null;
}
