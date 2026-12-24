/**
 * @file Aba "Agendamentos" da ficha da pessoa (S2-B08): os próximos e o histórico, com "Agendar",
 * "Remarcar" e "Cancelar". A aba só existe com o módulo agenda contratado. Mover a oportunidade
 * ao agendar é opcional e desligado por padrão (ver `AgendarDialog`).
 */
import { useState } from 'react';
import { CalendarPlus, CalendarX2 } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { LoadingState } from '@/components/loading-state';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { AgendarDialog } from '@/modules/agenda/components/agendar-dialog';
import { ItemDeAgendamento } from '@/modules/agenda/components/item-de-agendamento';
import { RemarcarDialog } from '@/modules/agenda/components/remarcar-dialog';
import { useCancelarReserva, useReservasDaPessoa } from '@/modules/agenda/hooks/use-reservas';
import { oportunidadesParaMover, podeAgendar } from '@/modules/agenda/lib/agendamentos';
import { TEXTOS_AGENDAMENTOS as T } from '@/modules/agenda/lib/agendamentos-textos';
import { useEstadoDosLembretes } from '@/modules/atendimento/hooks/use-lembretes';

import { useMudarStatusDaOportunidade, useOportunidades } from '../../hooks/use-oportunidades';
import { usePipelines } from '../../hooks/use-pipelines';
import { payloadDoStatus } from '../../lib/oportunidades';

/** @param {{ titulo: string, children: import('react').ReactNode }} props */
function Secao({ titulo, children }) {
  return (
    <section aria-label={titulo} className="grid gap-2">
      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {titulo}
      </h3>
      {children}
    </section>
  );
}

/**
 * Cada agendamento abre e fecha o próprio espaço (cancelado, passa dos próximos para o histórico).
 *
 * @param {{ reservas: { id: string }[], children: (reserva: object) => import('react').ReactNode }} props
 */
function Reservas({ reservas, children }) {
  return (
    <ListaQueAbre className="-mb-2" ordem={reservas.map((reserva) => reserva.id)}>
      {reservas.map((reserva) => (
        <ItemRecolhivel as="li" className="pb-2" data-item-animado={reserva.id} key={reserva.id}>
          <ul className="grid">{children(reserva)}</ul>
        </ItemRecolhivel>
      ))}
    </ListaQueAbre>
  );
}

function Carregando() {
  return (
    <div aria-busy="true" className="grid gap-2">
      <LoadingState somenteLeitor label={T.carregando} />
      <Skeleton className="h-16" />
      <Skeleton className="h-16" />
    </div>
  );
}

/**
 * @param {{ lead: import('../../types').Lead }} props
 */
export function AbaAgendamentos({ lead }) {
  const { user } = useAuth();
  const consulta = useReservasDaPessoa(lead.id);
  // A aba já esmaece: só anima de novo o que chegou depois do esqueleto.
  const [esperou] = useState(consulta.isPending);
  const oportunidades = useOportunidades(lead.id);
  const pipelines = usePipelines();
  const mudarStatus = useMudarStatusDaOportunidade(lead.id);
  const cancelar = useCancelarReserva(lead.id);
  const [agendando, setAgendando] = useState(false);
  const [remarcando, setRemarcando] = useState(null);
  const [cancelando, setCancelando] = useState(null);
  const [aviso, setAviso] = useState('');
  const pode = podeAgendar(user);
  const opcoesDeMover = oportunidadesParaMover(oportunidades.data ?? [], pipelines.data ?? []);
  // Sem as listas, o "mover" não é oferecido: agendar segue funcionando.
  const mover =
    oportunidades.data && pipelines.data
      ? {
          opcoes: opcoesDeMover,
          mover: (oportunidade, etapa) =>
            mudarStatus.mutateAsync({
              id: oportunidade.id,
              corpo: payloadDoStatus(oportunidade, { status: etapa, motivoPerda: '' }, 'aberto'),
            }),
        }
      : null;
  const { fuso, proximas = [], passadas = [] } = consulta.data ?? {};
  const lembretes = useEstadoDosLembretes(proximas.map((reserva) => reserva.id));
  let corpo;

  if (consulta.isPending) {
    corpo = <Carregando />;
  } else if (consulta.error) {
    corpo = (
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
  } else {
    corpo = (
      <div className={cn('grid gap-5', esperou && 'flow-entra')}>
        <Secao titulo={T.proximos}>
          <VazioOuLista
            vazio={proximas.length === 0}
            aviso={
              <EmptyState
                className="px-4 py-8"
                description={pode ? T.vazioProximosAjuda : T.semPermissao}
                icon={CalendarX2}
                title={T.vazioProximos}
              />
            }
          >
            <Reservas reservas={proximas}>
              {(reserva) => (
                <ItemDeAgendamento
                  fuso={fuso}
                  lembretes={lembretes.data?.[reserva.id]}
                  onCancelar={pode ? setCancelando : null}
                  onRemarcar={pode ? setRemarcando : null}
                  reserva={reserva}
                />
              )}
            </Reservas>
          </VazioOuLista>
        </Secao>
        <Secao titulo={T.historico}>
          <VazioOuLista
            vazio={passadas.length === 0}
            aviso={<p className="text-sm text-muted-foreground">{T.vazioHistorico}</p>}
          >
            <Reservas reservas={passadas}>
              {(reserva) => <ItemDeAgendamento fuso={fuso} reserva={reserva} />}
            </Reservas>
          </VazioOuLista>
        </Secao>
      </div>
    );
  }

  return (
    <div className="grid min-w-0 gap-4" data-aba-agendamentos="">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">{T.titulo}</h2>
        {pode && (
          <Button onClick={() => setAgendando(true)} size="sm" type="button">
            <CalendarPlus aria-hidden="true" data-icon="inline-start" />
            {T.agendar}
          </Button>
        )}
      </div>

      {corpo}

      {pode && (
        <>
          <AgendarDialog
            aberto={agendando}
            mover={mover}
            onAbertoChange={setAgendando}
            onConcluido={setAviso}
            pessoaId={lead.id}
          />
          <RemarcarDialog
            fuso={fuso}
            onAbertoChange={(aberto) => !aberto && setRemarcando(null)}
            onConcluido={setAviso}
            pessoaId={lead.id}
            reserva={remarcando}
          />
          <ModalPresence>
            {cancelando && (
              <ConfirmationDialog
                cancelLabel={T.cancelarDialogo.manter}
                confirmLabel={T.cancelarDialogo.confirmar}
                description={T.cancelarDialogo.descricao}
                onClose={() => setCancelando(null)}
                onConfirm={async () => {
                  await cancelar.mutateAsync(cancelando.id);
                  setAviso(T.cancelarDialogo.sucesso);
                }}
                pendingLabel="Cancelando…"
                title={T.cancelarDialogo.titulo}
              />
            )}
          </ModalPresence>
        </>
      )}

      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </div>
  );
}
