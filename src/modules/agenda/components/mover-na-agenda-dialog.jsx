/**
 * @file Confirma o arraste de um bloco (S2-B03): mostra de onde para onde e só então remarca. É
 * uma etapa a mais de propósito: arrastar sem querer não muda o horário de ninguém. A recusa do
 * back (409) aparece aqui, com a saída para "Remarcar" escolhendo entre os horários livres.
 */
import { Presenca } from '@/components/motion/presenca';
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

import { useRemarcarNaAgenda } from '../hooks/use-quadro';
import { TEXTOS_AGENDA as T } from '../lib/agenda-textos';
import { formatarDataHora } from '../lib/agendamentos';
import { AvisoDeRecusa } from './aviso-de-recusa';

const M = T.moverDialogo;

/**
 * @param {{ reserva: object, destino: { inicio: string, bate: boolean }, fuso: string,
 *   onEscolherOutro: (reserva: object) => void, onConcluido: (aviso: string) => void }} props
 */
function ConteudoDoMover({ reserva, destino, fuso, onEscolherOutro, onConcluido }) {
  const mover = useRemarcarNaAgenda();

  async function confirmar() {
    try {
      await mover.mutateAsync({ reserva, inicio: destino.inicio });
      onConcluido(M.sucesso);
    } catch {
      // O aviso mostra a recusa; a agenda já foi relida.
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid gap-2 text-sm">
        <div className="grid gap-0.5 sm:grid-cols-[4rem_1fr] sm:gap-3">
          <dt className="text-xs font-medium text-muted-foreground">{M.de}</dt>
          <dd>{formatarDataHora(reserva.inicio, fuso)}</dd>
        </div>
        <div className="grid gap-0.5 sm:grid-cols-[4rem_1fr] sm:gap-3">
          <dt className="text-xs font-medium text-muted-foreground">{M.para}</dt>
          <dd className="font-semibold" data-destino="">
            {formatarDataHora(destino.inicio, fuso)}
          </dd>
        </div>
      </dl>
      {destino.bate && !mover.error && (
        <Alert variant="warning">
          <p className="text-foreground">{M.aviso}</p>
        </Alert>
      )}
      <AvisoDeRecusa erro={mover.error} titulo={M.erro} />
      <DialogFooter>
        <DialogClose render={<Button disabled={mover.isPending} type="button" variant="outline" />}>
          {M.manter}
        </DialogClose>
        <Presenca visivel={Boolean(mover.error)} deslocar={false}>
          <Button onClick={() => onEscolherOutro(reserva)} type="button" variant="outline">
            {M.escolherOutro}
          </Button>
        </Presenca>
        <Button
          loading={mover.isPending}
          loadingText={M.confirmando}
          onClick={confirmar}
          type="button"
        >
          {M.confirmar}
        </Button>
      </DialogFooter>
    </div>
  );
}

/**
 * @param {{
 *   pedido: { reserva: object, destino: { inicio: string, fim: string, bate: boolean } } | null,
 *   fuso: string,
 *   onAbertoChange: (aberto: boolean) => void,
 *   onEscolherOutro: (reserva: object) => void,
 *   onConcluido: (aviso: string) => void,
 * }} props  aberto enquanto houver `pedido`
 */
export function MoverNaAgendaDialog({
  pedido,
  fuso,
  onAbertoChange,
  onEscolherOutro,
  onConcluido,
}) {
  return (
    <Dialog onOpenChange={onAbertoChange} open={Boolean(pedido)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{M.titulo}</DialogTitle>
          <DialogDescription>{M.descricao}</DialogDescription>
        </DialogHeader>
        {pedido && (
          <ConteudoDoMover
            destino={pedido.destino}
            fuso={fuso}
            key={`${pedido.reserva.id}-${pedido.destino.inicio}`}
            onConcluido={(aviso) => {
              onAbertoChange(false);
              onConcluido(aviso);
            }}
            onEscolherOutro={(reserva) => {
              onAbertoChange(false);
              onEscolherOutro(reserva);
            }}
            reserva={pedido.reserva}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
