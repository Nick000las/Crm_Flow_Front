/**
 * @file "Remarcar" um agendamento (S2-B08): outro horário livre do mesmo recurso e serviço, com a
 * mesma duração. Quem confere e trava é o back; um horário ocupado entre a consulta e o clique
 * volta como 409 e a tela pede outro.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Alert } from '@/components/ui/alert';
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
import { toApiError } from '@/services/api';

import { useRemarcarReserva } from '../hooks/use-reservas';
import { formatarDataHora, textoDoConflito } from '../lib/agendamentos';
import { TEXTOS_AGENDAMENTOS as T } from '../lib/agendamentos-textos';
import { SeletorDeHorario } from './seletor-de-horario';

const R = T.remarcarDialogo;

/** @param {{ reserva: import('../api/reservas.api').Reserva, fuso: string, pessoaId: string, onConcluido: (aviso: string) => void }} props */
function FormRemarcar({ reserva, fuso, pessoaId, onConcluido }) {
  const remarcar = useRemarcarReserva(pessoaId);
  const [inicio, setInicio] = useState('');
  const erro = remarcar.error ? toApiError(remarcar.error) : null;
  const conflito = textoDoConflito(erro);

  async function confirmar(evento) {
    evento.preventDefault();

    if (!inicio) {
      return;
    }

    try {
      await remarcar.mutateAsync({ reservaId: reserva.id, inicio });
      onConcluido(R.sucesso);
    } catch {
      // O alerta do diálogo mostra o motivo; o horário escolhido segue marcado.
    }
  }

  return (
    <Form className="grid min-w-0 gap-4" noValidate onSubmit={confirmar}>
      <p className="text-sm wrap-anywhere text-muted-foreground">
        Agora:{' '}
        <span className="font-medium text-foreground">
          {formatarDataHora(reserva.inicio, fuso)}
        </span>{' '}
        · {[reserva.servicoNome, reserva.recursoNome].filter(Boolean).join(` ${T.com} `)}
      </p>
      <SeletorDeHorario
        inicioAtual={reserva.inicio}
        onChange={(valor) => {
          setInicio(valor);
          remarcar.reset();
        }}
        recursoId={reserva.recursoId}
        servicoId={reserva.servicoId}
        valor={inicio}
      />
      {conflito && (
        <Alert variant="warning">
          <p className="text-foreground" role="alert">
            {conflito}
          </p>
        </Alert>
      )}
      {remarcar.error && !conflito && <ApiErrorAlert error={remarcar.error} title={R.erro} />}
      <DialogFooter>
        <DialogClose
          render={<Button disabled={remarcar.isPending} type="button" variant="outline" />}
        >
          {T.dialogo.cancelar}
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
 *   reserva: import('../api/reservas.api').Reserva | null,
 *   fuso: string,
 *   pessoaId: string,
 *   onAbertoChange: (aberto: boolean) => void,
 *   onConcluido: (aviso: string) => void,
 * }} props  aberto enquanto houver `reserva`
 */
export function RemarcarDialog({ reserva, fuso, pessoaId, onAbertoChange, onConcluido }) {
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
            pessoaId={pessoaId}
            reserva={reserva}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
