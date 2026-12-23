/**
 * @file Renderiza avisos breves flutuantes (`role="status"`) sem causar deslocamento de layout.
 */
import { useEffect, useState } from 'react';
import { Info, X } from 'lucide-react';

import { Presenca } from '@/components/motion/presenca';
import { Button } from '@/components/ui/button';

/**
 * Aviso discreto flutuante (`role="status"`): comunica confirmações breves
 * sem deslocar colunas, tabelas ou formulários no fluxo da página. Abaixo de `lg` fica no topo,
 * sob a barra do menu: embaixo, cobria a barra de salvar e os botões do rodapé.
 */
export function StatusToast({ message, onDismiss, duration = 5000 }) {
  const [dismissed, setDismissed] = useState(null);
  const visible = Boolean(message) && message !== dismissed;

  // Aviso limpo por quem chama: o mesmo texto volta a aparecer na próxima vez.
  if (!message && dismissed !== null) {
    setDismissed(null);
  }

  useEffect(() => {
    if (!visible || !duration) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setDismissed(message);
      onDismiss?.();
    }, duration);

    return () => window.clearTimeout(timer);
  }, [visible, message, duration, onDismiss]);

  return (
    <Presenca
      visivel={visible}
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 top-[calc(4rem+env(safe-area-inset-top,0px))] z-40 mx-auto flex w-fit max-w-md items-start gap-2.5 rounded-xl border border-border bg-popover px-4 py-3 text-xs font-medium text-popover-foreground shadow-lg lg:top-auto lg:right-5 lg:bottom-5 lg:left-auto lg:mx-0"
    >
      <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <p className="min-w-0 leading-relaxed wrap-anywhere">{message}</p>
      <Button
        type="button"
        variant="ghost"
        size="icon-xs"
        aria-label="Fechar aviso"
        className="-mt-0.5 -mr-1.5 shrink-0 text-muted-foreground hover:text-foreground"
        onClick={() => {
          setDismissed(message);
          onDismiss?.();
        }}
      >
        <X className="size-3.5" aria-hidden="true" />
      </Button>
    </Presenca>
  );
}
