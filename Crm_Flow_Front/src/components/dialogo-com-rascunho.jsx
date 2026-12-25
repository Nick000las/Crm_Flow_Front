/**
 * @file `Dialog` de formulário longo: fechar com algo preenchido (Esc, X, Cancelar ou clique fora)
 * pede confirmação, e durante o envio ele não fecha. O formulário usa `useRascunhoDoDialogo`.
 */
import { useCallback, useRef, useState } from 'react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Dialog } from '@/components/ui/dialog';
import { RascunhoContext, SEM_RASCUNHO } from '@/hooks/use-rascunho-do-dialogo';

/**
 * Salvou? Feche pelo `open`: só o fechamento pedido pela pessoa passa pela confirmação.
 *
 * @param {{
 *   open: boolean,
 *   onClose: () => void,
 *   tituloDoDescarte?: string,
 *   children: import('react').ReactNode,
 * }} props
 */
export function DialogoComRascunho({
  open,
  onClose,
  tituloDoDescarte = 'Descartar alterações?',
  children,
}) {
  const rascunhoRef = useRef(SEM_RASCUNHO);
  const [descartando, setDescartando] = useState(false);

  const registrar = useCallback((rascunho) => {
    rascunhoRef.current = rascunho;

    if (!rascunho.mudou) {
      setDescartando(false);
    }
  }, []);

  function pedirFechar(motivo) {
    // Com a confirmação aberta, o Esc chega aqui e não nela: volta ao formulário.
    if (descartando) {
      if (motivo === 'escape-key') {
        setDescartando(false);
      }

      return;
    }

    // Durante o envio não fecha: a pessoa ficaria sem saber se salvou.
    if (rascunhoRef.current.salvando) {
      return;
    }

    if (rascunhoRef.current.mudou) {
      setDescartando(true);
    } else {
      onClose();
    }
  }

  return (
    <RascunhoContext value={registrar}>
      <Dialog onOpenChange={(proximo, { reason }) => !proximo && pedirFechar(reason)} open={open}>
        {children}
      </Dialog>

      <ModalPresence>
        {open && descartando && (
          <ConfirmationDialog
            cancelLabel="Continuar editando"
            confirmLabel="Descartar"
            description="O que você preencheu ainda não foi salvo e será perdido."
            onClose={() => setDescartando(false)}
            onConfirm={() => {
              setDescartando(false);
              onClose();
            }}
            pendingLabel="Descartar"
            title={tituloDoDescarte}
          />
        )}
      </ModalPresence>
    </RascunhoContext>
  );
}
