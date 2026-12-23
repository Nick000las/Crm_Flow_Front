/**
 * @file Implementa a integração de pwa status, na área de aplicação, mantendo seus recursos e
 * contratos compartilhados.
 */
import { useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Button } from '@/components/ui/button';

import { pwaStore } from './pwa-store';
import { usePwa } from './use-pwa';

export function PwaStatus() {
  const { online, updateAvailable } = usePwa();
  const [confirmUpdate, setConfirmUpdate] = useState(false);

  return (
    <>
      {!online && (
        <div
          role="status"
          className="shrink-0 border-b border-warning/30 bg-warning/10 px-4 py-2 text-xs text-foreground"
        >
          <div className="flow-entra flex items-start justify-center gap-2">
            <WifiOff aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
            <p>Você está offline. Conecte-se para carregar dados e salvar alterações.</p>
          </div>
        </div>
      )}
      {online && updateAvailable && (
        <div
          role="status"
          className="shrink-0 border-b border-info/25 bg-info/10 px-4 py-2 text-xs text-foreground"
        >
          <div className="flow-entra flex flex-wrap items-center justify-center gap-2">
            <RefreshCw aria-hidden="true" className="size-4 text-info" />
            <p>Uma nova versão do Matiz está disponível.</p>
            <Button size="sm" variant="outline" onClick={() => setConfirmUpdate(true)}>
              Atualizar aplicativo
            </Button>
          </div>
        </div>
      )}
      <ModalPresence>
        {confirmUpdate && (
          <ConfirmationDialog
            title="Atualizar o aplicativo?"
            description="A página será recarregada. Salve suas alterações antes de continuar; rascunhos não salvos nesta aba serão perdidos."
            confirmLabel="Atualizar agora"
            pendingLabel="Atualizando…"
            onConfirm={() => pwaStore.activateUpdate()}
            onClose={() => setConfirmUpdate(false)}
          />
        )}
      </ModalPresence>
    </>
  );
}
