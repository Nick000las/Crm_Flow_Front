/**
 * @file Bloqueio do contato no cabeçalho da conversa (S2-G08, INB-09): selo "Contato bloqueado"
 * (com quem e quando no `title`), item do menu "⋯" e o AlertDialog de confirmação. Bloqueado = o
 * bot, as automações e os lembretes calam; a equipe segue atendendo à mão.
 */
import { useState } from 'react';
import { Ban, CircleCheck } from 'lucide-react';

import { StatusToast } from '@/components/status-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';

import { useDefinirBloqueio } from '../hooks/use-moderacao';
import { ajudaDoSelo, linhaDoBloqueio } from '../lib/moderacao';
import { TEXTOS_MODERACAO as T } from '../lib/moderacao-textos';

const formatoDaData = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
});

const formatar = (iso) => formatoDaData.format(new Date(iso));

/**
 * Selo discreto; some quando o contato não está bloqueado (ou o estado ainda não chegou).
 *
 * @param {{ bloqueio?: import('../api/moderacao.api').BloqueioDoContato }} props
 */
export function SeloDoBloqueio({ bloqueio }) {
  if (!bloqueio?.bloqueado) {
    return null;
  }

  return (
    <Badge data-bloqueado="" title={ajudaDoSelo(bloqueio, formatar)} variant="destructive">
      <Ban aria-hidden="true" data-icon="inline-start" />
      {T.selo}
    </Badge>
  );
}

/**
 * Item do menu: bloquear ou desbloquear conforme o estado. Desabilitado enquanto o estado carrega.
 *
 * @param {{ bloqueio?: import('../api/moderacao.api').BloqueioDoContato, onEscolher: () => void }} props
 */
export function ItemDoBloqueio({ bloqueio, onEscolher }) {
  const bloqueado = bloqueio?.bloqueado === true;

  return (
    <DropdownMenuItem disabled={!bloqueio} onClick={onEscolher}>
      {bloqueado ? <CircleCheck aria-hidden="true" /> : <Ban aria-hidden="true" />}
      {bloqueado ? T.desbloquear : T.bloquear}
    </DropdownMenuItem>
  );
}

/**
 * Confirmação (AlertDialog) de bloquear ou desbloquear, com quem e quando bloqueou.
 *
 * @param {{
 *   conversaId: string,
 *   bloqueio?: import('../api/moderacao.api').BloqueioDoContato,
 *   open: boolean,
 *   onOpenChange: (aberto: boolean) => void,
 * }} props
 */
export function BloqueioDialog({ conversaId, bloqueio, open, onOpenChange }) {
  const definir = useDefinirBloqueio(conversaId);
  const [aviso, setAviso] = useState('');
  const bloqueado = bloqueio?.bloqueado === true;
  const quando = bloqueado ? linhaDoBloqueio(bloqueio, formatar) : null;

  function confirmar() {
    onOpenChange(false);
    definir.mutate(!bloqueado, { onError: () => setAviso(T.erroBloqueio) });
  }

  return (
    <>
      <AlertDialog onOpenChange={onOpenChange} open={open}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {bloqueado ? T.desbloquearTitulo : T.bloquearTitulo}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {bloqueado ? T.desbloquearCorpo : T.bloquearCorpo}
              {quando && <span className="mt-2 block">{quando}</span>}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{T.cancelar}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmar}>
              {bloqueado ? T.confirmarDesbloquear : T.confirmarBloquear}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}
