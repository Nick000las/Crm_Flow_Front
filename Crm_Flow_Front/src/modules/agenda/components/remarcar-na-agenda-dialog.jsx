/**
 * @file "Remarcar" na tela da agenda (S2-B03): a alternativa por teclado ao arraste. Escolhe outro
 * horário livre do mesmo recurso e serviço (a duração é mantida). Se alguém ocupar o horário no
 * meio (409 do C14), o aviso diz isso, a agenda é relida e a lista de horários livres também.
 */
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';

import { useRemarcarNaAgenda } from '../hooks/use-quadro';
import { TEXTOS_AGENDA as T } from '../lib/agenda-textos';
import { formatarDataHora } from '../lib/agendamentos';
import { AvisoDeRecusa } from './aviso-de-recusa';
import { SeletorDeHorario } from './seletor-de-horario';

const R = T.remarcarDialogo;
const UM_DIA_MS = 86_400_000;

/** @param {{ reserva: import('../api/quadro.api').ReservaDaTela, fuso: string, onConcluido: (aviso: string) => void }} props */
function FormRemarcar({ reserva, fuso, onConcluido }) {
  const remarcar = useRemarcarNaAgenda();
  const [inicio, setInicio] = useState('');
  // A primeira semana parte de um dia antes do agendamento (ou de agora, se for mais tarde).
  const [comecandoEm] = useState(
    () => new Date(Math.max(Date.now(), Date.parse(reserva.inicio) - UM_DIA_MS)),
  );

  async function confirmar(evento) {
    evento.preventDefault();

    if (!inicio) {
      return;
    }

    try {
      await remarcar.mutateAsync({ reserva, inicio });
      onConcluido(R.sucesso);
    } catch {
      // O aviso do diálogo diz o que houve; o horário escolhido sai da lista ao reler.
      setInicio('');
    }
  }

  return (
    <Form className="grid min-w-0 gap-4" noValidate onSubmit={confirmar}>
      <p className="text-sm wrap-anywhere text-muted-foreground">
        {R.agora}:{' '}
        <span className="font-medium text-foreground">
          {formatarDataHora(reserva.inicio, fuso)}
        </span>{' '}
        ·{' '}
        {[reserva.pessoaNome, reserva.servicoNome, reserva.recursoNome].filter(Boolean).join(' · ')}
      </p>
      <SeletorDeHorario
        comecandoEm={comecandoEm}
        inicioAtual={reserva.inicio}
        onChange={(valor) => {
          setInicio(valor);
          remarcar.reset();
        }}
        recursoId={reserva.recursoId}
        servicoId={reserva.servicoId}
        valor={inicio}
      />
      <AvisoDeRecusa erro={remarcar.error} titulo={R.erro} />
      <DialogFooter>
        <DialogClose
          render={<Button disabled={remarcar.isPending} type="button" variant="outline" />}
        >
          {R.cancelar}
        </DialogClose>
        <Button
          disabled={!inicio}
          loading={remarcar.isPending}
          loadingText={R.confirmando}
          type="submit"
        >
          {R.confirmar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   reserva: import('../api/quadro.api').ReservaDaTela | null,
 *   fuso: string,
 *   onAbertoChange: (aberto: boolean) => void,
 *   onConcluido: (aviso: string) => void,
 * }} props  aberto enquanto houver `reserva`
 */
export function RemarcarNaAgendaDialog({ reserva, fuso, onAbertoChange, onConcluido }) {
  return (
    <Dialog onOpenChange={onAbertoChange} open={Boolean(reserva)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{R.titulo}</DialogTitle>
          <DialogDescription>{R.descricao}</DialogDescription>
        </DialogHeader>
        {reserva && (
          <FormRemarcar
            fuso={fuso}
            key={reserva.id}
            onConcluido={(aviso) => {
              onAbertoChange(false);
              onConcluido(aviso);
            }}
            reserva={reserva}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
