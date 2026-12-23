/**
 * @file Bloqueio do contato no cabeçalho da conversa (S2-G08, INB-09): selo "Contato bloqueado"
 * (com quem e quando no `title`), item do menu "⋯" e a confirmação. Bloqueado = o
 * bot, as automações e os lembretes calam; a equipe segue atendendo à mão.
 */
import { useState } from 'react';
import { Ban, CircleCheck } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Presenca } from '@/components/motion/presenca';
import { StatusToast } from '@/components/status-toast';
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
  const bloqueado = Boolean(bloqueio?.bloqueado);

  return (
    <Presenca as="span" className="inline-flex" deslocar={false} visivel={bloqueado}>
      {bloqueado && (
        <Badge data-bloqueado="" title={ajudaDoSelo(bloqueio, formatar)} variant="destructive">
          <Ban aria-hidden="true" data-icon="inline-start" />
          {T.selo}
        </Badge>
      )}
    </Presenca>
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
 * Confirmação de bloquear ou desbloquear, com quem e quando bloqueou.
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
    definir.mutate(!bloqueado, { onError: () => setAviso(T.erroBloqueio) });
  }

  return (
    <>
      <ModalPresence>
        {open && (
          <ConfirmationDialog
            cancelLabel={T.cancelar}
            confirmLabel={bloqueado ? T.confirmarDesbloquear : T.confirmarBloquear}
            pendingLabel={bloqueado ? T.desbloqueando : T.bloqueando}
            confirmVariant={bloqueado ? 'default' : 'destructive'}
            description={
              <>
                {bloqueado ? T.desbloquearCorpo : T.bloquearCorpo}
                {quando && <span className="mt-2 block">{quando}</span>}
              </>
            }
            onClose={() => onOpenChange(false)}
            onConfirm={confirmar}
            title={bloqueado ? T.desbloquearTitulo : T.bloquearTitulo}
          />
        )}
      </ModalPresence>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}
