/**
 * @file Aviso breve flutuante com ação opcional "Desfazer" por alguns segundos: o dono reverte uma
 * mudança reversível (ativar ou desativar) sem passar por um "tem certeza?".
 */
import { useEffect } from 'react';
import { Info } from 'lucide-react';

import { Button } from '@/components/ui/button';

/**
 * @param {{
 *   aviso: { texto: string, acao?: { rotulo: string, aoClicar: () => void } } | null,
 *   onDispensar: () => void,
 *   duracao?: number,
 * }} props `aviso` é recriado a cada mudança (o tempo recomeça).
 */
export function AvisoComDesfazer({ aviso, onDispensar, duracao = 8000 }) {
  useEffect(() => {
    if (!aviso) {
      return undefined;
    }

    const timer = window.setTimeout(onDispensar, duracao);

    return () => window.clearTimeout(timer);
  }, [aviso, duracao, onDispensar]);

  if (!aviso) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      className="fixed right-5 bottom-5 z-40 flex max-w-md items-center gap-2.5 rounded-xl border border-border bg-popover px-4 py-3 text-xs font-medium text-popover-foreground shadow-lg"
      role="status"
    >
      <Info aria-hidden="true" className="size-4 shrink-0 text-primary" />
      <p className="leading-relaxed">{aviso.texto}</p>
      {aviso.acao && (
        <Button
          onClick={() => {
            onDispensar();
            aviso.acao.aoClicar();
          }}
          size="xs"
          type="button"
          variant="outline"
        >
          {aviso.acao.rotulo}
        </Button>
      )}
    </div>
  );
}
