/**
 * @file Renderiza dialog, na área de interface compartilhada, expondo os estados e eventos
 * necessários à interface.
 */
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { XIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useDialogOpenTransition } from '@/hooks/use-dialog-open-transition';
import { cn } from '@/lib/utils';

function Dialog({ open, onOpenChangeComplete, ...props }) {
  const transition = useDialogOpenTransition(open, onOpenChangeComplete);

  return <DialogPrimitive.Root data-slot="dialog" {...props} {...transition} />;
}

function DialogTrigger({ ...props }) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({ ...props }) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({ ...props }) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({ className, ...props }) {
  return (
    <DialogPrimitive.Backdrop
      data-slot="dialog-overlay"
      className={cn('fixed inset-0 isolate z-50 ', className)}
      {...props}
    />
  );
}

// No celular o diálogo ocupa a tela, abaixo da área do sistema, e o formulário leva o rodapé ao fim.
const TELA_CHEIA_NO_CELULAR =
  'max-sm:top-[env(safe-area-inset-top)] max-sm:bottom-0 max-sm:left-0 max-sm:flex max-sm:h-auto max-sm:max-h-none max-sm:max-w-none max-sm:translate-none max-sm:flex-col max-sm:rounded-none max-sm:border-0';

/** `telaCheia={false}` mantém o diálogo flutuante também no celular. */
function DialogContent({
  className,
  children,
  showCloseButton = true,
  telaCheia = true,
  ...props
}) {
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        data-slot="dialog-content"
        className={cn(
          'fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] scroll-pb-24 -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-xl border border-border bg-popover p-5 text-sm text-popover-foreground shadow-lg outline-none sm:max-w-md',
          className,
          telaCheia && TELA_CHEIA_NO_CELULAR,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close
            data-slot="dialog-close"
            render={
              <Button
                variant="ghost"
                className="absolute top-3 right-3 z-10 pointer-coarse:top-1.5 pointer-coarse:right-1.5"
                size="icon-sm"
              />
            }
          >
            <XIcon />
            <span className="sr-only">Fechar</span>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }) {
  return (
    <div data-slot="dialog-header" className={cn('flex flex-col gap-2', className)} {...props} />
  );
}

function DialogFooter({ className, showCloseButton = false, children, ...props }) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        'sticky -bottom-5 z-10 -mx-5 -mb-5 flex flex-wrap-reverse justify-end gap-2 border-t bg-surface px-5 py-3.5 max-sm:mt-auto max-sm:pb-[max(0.875rem,env(safe-area-inset-bottom))] max-sm:*:grow sm:flex-nowrap sm:rounded-b-xl',
        className,
      )}
      {...props}
    >
      {children}
      {showCloseButton && (
        <DialogPrimitive.Close render={<Button variant="outline" />}>Fechar</DialogPrimitive.Close>
      )}
    </div>
  );
}

function DialogTitle({ className, ...props }) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('font-heading text-base leading-none font-medium', className)}
      {...props}
    />
  );
}

function DialogDescription({ className, ...props }) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn(
        'text-sm text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
        className,
      )}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
