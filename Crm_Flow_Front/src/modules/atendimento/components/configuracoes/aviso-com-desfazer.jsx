/**
 * @file Aviso breve flutuante com ação opcional "Desfazer" por alguns segundos: o dono reverte uma
 * mudança reversível (ativar ou desativar) sem passar por um "tem certeza?".
 */
import { useEffect } from 'react';
import { Info } from 'lucide-react';

import { Presenca } from '@/components/motion/presenca';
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

  return (
    <Presenca
      aria-live="polite"
      className="fixed inset-x-3 top-[calc(4rem+env(safe-area-inset-top,0px))] z-40 mx-auto flex w-fit max-w-md items-center gap-2.5 rounded-xl border border-border bg-popover px-4 py-3 text-xs font-medium text-popover-foreground shadow-lg lg:top-auto lg:right-5 lg:bottom-5 lg:left-auto lg:mx-0"
      role="status"
      visivel={Boolean(aviso)}
    >
      <Info aria-hidden="true" className="size-4 shrink-0 text-primary" />
      <p className="leading-relaxed">{aviso?.texto}</p>
      {aviso?.acao && (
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
    </Presenca>
  );
}
