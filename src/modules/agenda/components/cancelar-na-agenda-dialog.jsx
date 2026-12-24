/**
 * @file "Cancelar" um agendamento com o motivo (S2-B03): o cliente pediu ou a equipe cancelou. O
 * horário volta a ficar livre; o cliente não é avisado automaticamente.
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
import { Label } from '@/components/ui/label';
import { Radio } from '@/components/ui/radio';

import { useCancelarNaAgenda } from '../hooks/use-quadro';
import { TEXTOS_AGENDA as T } from '../lib/agenda-textos';
import { formatarDataHora } from '../lib/agendamentos';
import { AvisoDeRecusa } from './aviso-de-recusa';

const C = T.cancelarDialogo;
const MOTIVOS = [
  { valor: 'cliente', rotulo: C.motivoCliente },
  { valor: 'equipe', rotulo: C.motivoEquipe },
];

/** @param {{ reserva: object, fuso: string, onConcluido: (aviso: string) => void }} props */
function FormCancelar({ reserva, fuso, onConcluido }) {
  const cancelar = useCancelarNaAgenda();
  const [motivo, setMotivo] = useState('cliente');

  async function confirmar(evento) {
    evento.preventDefault();

    try {
      await cancelar.mutateAsync({ reserva, motivo });
      onConcluido(C.sucesso);
    } catch {
      // O alerta do diálogo mostra o motivo; a agenda já foi relida.
    }
  }

  return (
    <Form className="flex min-w-0 flex-col gap-4" noValidate onSubmit={confirmar}>
      <p className="text-sm wrap-anywhere">
        <span className="font-medium">{reserva.pessoaNome || T.semNome}</span> ·{' '}
        {formatarDataHora(reserva.inicio, fuso)}
        {reserva.servicoNome ? ` · ${reserva.servicoNome}` : ''}
      </p>
      <fieldset className="grid gap-2">
        <legend className="mb-1 text-sm font-medium">{C.motivo}</legend>
        {MOTIVOS.map((opcao) => (
          <div className="flex items-center gap-2" key={opcao.valor}>
            <Radio
              checked={motivo === opcao.valor}
              id={`cancelar-motivo-${opcao.valor}`}
              name="motivo"
              onChange={() => setMotivo(opcao.valor)}
              value={opcao.valor}
            />
            <Label className="text-sm font-normal" htmlFor={`cancelar-motivo-${opcao.valor}`}>
              {opcao.rotulo}
            </Label>
          </div>
        ))}
      </fieldset>
      <AvisoDeRecusa erro={cancelar.error} titulo={C.erro} />
      <DialogFooter>
        <DialogClose
          render={<Button disabled={cancelar.isPending} type="button" variant="outline" />}
        >
          {C.manter}
        </DialogClose>
        <Button
          loading={cancelar.isPending}
          loadingText={C.confirmando}
          type="submit"
          variant="destructive"
        >
          {C.confirmar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   reserva: object | null,
 *   fuso: string,
 *   onAbertoChange: (aberto: boolean) => void,
 *   onConcluido: (aviso: string) => void,
 * }} props  aberto enquanto houver `reserva`
 */
export function CancelarNaAgendaDialog({ reserva, fuso, onAbertoChange, onConcluido }) {
  return (
    <Dialog onOpenChange={onAbertoChange} open={Boolean(reserva)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{C.titulo}</DialogTitle>
          <DialogDescription>{C.descricao}</DialogDescription>
        </DialogHeader>
        {reserva && (
          <FormCancelar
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
