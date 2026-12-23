/**
 * @file O detalhe de um agendamento (S2-B03): quem, o quê, quando, com quem, a situação e a
 * origem, com "Remarcar" e "Cancelar" para quem pode editar. Abre pelo clique, por Enter no bloco
 * ou pelo item da lista do celular.
 */
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/badge';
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
import { cn } from '@/lib/utils';
import { SituacaoDosLembretes } from '@/modules/atendimento/components/situacao-dos-lembretes';
import { useEstadoDosLembretes } from '@/modules/atendimento/hooks/use-lembretes';
import { linhasDosLembretes } from '@/modules/atendimento/lib/lembretes';
import { ROTAS_CRM } from '@/modules/crm/rotas';

import { TEXTOS_AGENDA as T } from '../lib/agenda-textos';
import { estadoDaReserva, formatarDataHora, podeMudarReserva } from '../lib/agendamentos';
import { textoDoEstado } from '../lib/reserva-visual';

const D = T.detalhe;

/** @param {{ rotulo: string, className?: string, children: import('react').ReactNode }} props */
function Linha({ rotulo, className, children }) {
  return (
    <div className={cn('grid gap-0.5 sm:grid-cols-[7rem_1fr] sm:gap-3', className)}>
      <dt className="text-xs font-medium text-muted-foreground">{rotulo}</dt>
      <dd className="min-w-0 text-sm break-words">{children}</dd>
    </div>
  );
}

/**
 * @param {{
 *   reserva: import('../api/quadro.api').ReservaDaTela | null,
 *   fuso: string,
 *   podeEditar: boolean,
 *   onAbertoChange: (aberto: boolean) => void,
 *   onRemarcar: (reserva: object) => void,
 *   onCancelar: (reserva: object) => void,
 * }} props  aberto enquanto houver `reserva`
 */
export function DetalheDaReservaDialog({
  reserva,
  fuso,
  podeEditar,
  onAbertoChange,
  onRemarcar,
  onCancelar,
}) {
  const mutavel = Boolean(reserva) && podeMudarReserva(reserva);
  const estado = reserva ? estadoDaReserva(reserva) : null;
  const lembretes = useEstadoDosLembretes(reserva ? [reserva.id] : []);

  return (
    <Dialog onOpenChange={onAbertoChange} open={Boolean(reserva)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{D.titulo}</DialogTitle>
          <DialogDescription>
            {reserva ? formatarDataHora(reserva.inicio, fuso) : ''}
          </DialogDescription>
        </DialogHeader>
        {reserva && (
          <dl className="grid gap-3" data-detalhe-da-reserva="">
            <Linha rotulo={D.cliente}>
              <span className="font-medium">{reserva.pessoaNome || T.semNome}</span>
              {reserva.pessoaId && (
                <>
                  {' · '}
                  <Link
                    className="text-primary underline-offset-4 hover:underline"
                    to={ROTAS_CRM.lead(reserva.pessoaId)}
                  >
                    {D.abrirFicha}
                  </Link>
                </>
              )}
            </Linha>
            <Linha rotulo={D.servico}>{reserva.servicoNome ?? '—'}</Linha>
            <Linha rotulo={D.recurso}>{reserva.recursoNome}</Linha>
            <Linha rotulo={D.estado}>
              <Badge variant={estado.variante}>{textoDoEstado(reserva)}</Badge>
            </Linha>
            {reserva.expiraEm && reserva.estado === 'pendente_confirmacao' && (
              <Linha rotulo={D.expiraEm}>{formatarDataHora(reserva.expiraEm, fuso)}</Linha>
            )}
            {linhasDosLembretes(lembretes.data?.[reserva.id]).length > 0 && (
              <Linha className="flow-aparece" rotulo={D.lembretes}>
                <SituacaoDosLembretes estado={lembretes.data[reserva.id]} />
              </Linha>
            )}
            <Linha rotulo={D.origem}>{T.origens[reserva.origem] ?? reserva.origem}</Linha>
            {podeEditar && mutavel && !reserva.servicoId && (
              <p className="text-xs text-muted-foreground">{D.semServico}</p>
            )}
          </dl>
        )}
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>{D.fechar}</DialogClose>
          {podeEditar && mutavel && (
            <>
              <Button onClick={() => onCancelar(reserva)} type="button" variant="destructive">
                {D.cancelar}
              </Button>
              <Button
                disabled={!reserva.servicoId}
                onClick={() => onRemarcar(reserva)}
                type="button"
              >
                {D.remarcar}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
