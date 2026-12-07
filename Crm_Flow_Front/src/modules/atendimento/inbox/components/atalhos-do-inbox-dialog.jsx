/**
 * @file Diálogo com a lista de atalhos da caixa de entrada (S1-E09), aberto por ⌘/ ou pelo botão
 * "Atalhos". Os rótulos mostram ⌘ no Mac e Ctrl no Windows/Linux.
 */
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { isMacPlatform } from '@/lib/keyboard-shortcuts';
import { cn } from '@/lib/utils';

import { ATALHOS_DO_INBOX, teclasDoAtalho } from '../lib/atalhos';

/** @param {{ children: string, className?: string }} props */
export function TeclaDoAtalho({ children, className }) {
  return (
    <kbd
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-border bg-surface px-1.5 font-sans text-2xs font-medium text-muted-foreground shadow-2xs',
        className,
      )}
    >
      {children}
    </kbd>
  );
}

/** @param {{ teclas: string[], mac: boolean, className?: string }} props */
export function TeclasDoAtalho({ teclas, mac, className }) {
  return (
    <span className={cn('flex shrink-0 items-center gap-1', className)}>
      {teclasDoAtalho(teclas, mac).map((tecla, indice) => (
        <TeclaDoAtalho key={`${tecla}-${indice}`}>{tecla}</TeclaDoAtalho>
      ))}
    </span>
  );
}

/** @param {{ open: boolean, onOpenChange: (aberto: boolean) => void }} props */
export function AtalhosDoInboxDialog({ open, onOpenChange }) {
  const mac = isMacPlatform();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Atalhos da caixa de entrada</DialogTitle>
          <DialogDescription>
            Atendimento sem o mouse. As teclas de letra única ficam desligadas enquanto você digita
            numa resposta.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 py-1">
          {ATALHOS_DO_INBOX.map((grupo) => (
            <section key={grupo.grupo} className="grid gap-2.5">
              <h3 className="eyebrow text-muted-foreground">{grupo.grupo}</h3>
              <ul className="grid gap-2 text-sm">
                {grupo.itens.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-4">
                    <span className="text-foreground">{item.descricao}</span>
                    <TeclasDoAtalho mac={mac} teclas={item.teclas} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
