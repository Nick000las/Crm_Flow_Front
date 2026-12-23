/**
 * @file Painel lateral deslizante (Drawer/Sheet) compartilhado com tamanhos configuráveis,
 * fechamento animado via Base UI e espaçamento padronizado de cabeçalho e rodapé.
 */
import { Dialog as SheetPrimitive } from '@base-ui/react/dialog';
import { cva } from 'class-variance-authority';
import { XIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { CongelaAoFechar, ModalFechandoContext } from '@/components/ui/congela-ao-fechar';
import { useDialogOpenTransition } from '@/hooks/use-dialog-open-transition';
import { ROLA_POR_INTEIRO } from '@/lib/tela-baixa';
import { cn } from '@/lib/utils';

const sheetContentVariants = cva(
  'fixed z-50 flex flex-col gap-4 bg-background bg-clip-padding text-sm text-foreground shadow-lg ring-1 ring-border/60 outline-none',
  {
    variants: {
      side: {
        right: 'inset-y-0 right-0 h-full w-full border-l border-border-strong/70',
        left: 'inset-y-0 left-0 h-full w-3/4 border-r border-border-strong/70',
        top: 'inset-x-0 top-0 h-auto border-b border-border-strong/70',
        bottom: 'inset-x-0 bottom-0 h-auto border-t border-border-strong/70',
      },
      size: {
        sm: '',
        default: '',
        lg: '',
        xl: '',
      },
    },
    compoundVariants: [
      { side: ['left', 'right'], size: 'sm', className: 'sm:max-w-sm' },
      { side: ['left', 'right'], size: 'default', className: 'sm:max-w-md' },
      { side: ['left', 'right'], size: 'lg', className: 'sm:max-w-xl' },
      { side: ['left', 'right'], size: 'xl', className: 'sm:max-w-xl lg:max-w-2xl' },
    ],
    defaultVariants: {
      side: 'right',
      size: 'default',
    },
  },
);

function Sheet({ open, onOpenChangeComplete, ...props }) {
  const transition = useDialogOpenTransition(open, onOpenChangeComplete);

  return (
    <ModalFechandoContext.Provider value={open === false}>
      <SheetPrimitive.Root data-slot="sheet" {...props} {...transition} />
    </ModalFechandoContext.Provider>
  );
}

function SheetTrigger({ ...props }) {
  return <SheetPrimitive.Trigger data-slot="sheet-trigger" {...props} />;
}

function SheetClose({ ...props }) {
  return <SheetPrimitive.Close data-slot="sheet-close" {...props} />;
}

function SheetPortal({ ...props }) {
  return <SheetPrimitive.Portal data-slot="sheet-portal" {...props} />;
}

function SheetOverlay({ className, ...props }) {
  return (
    <SheetPrimitive.Backdrop
      data-slot="sheet-overlay"
      className={cn(
        'fixed inset-0 z-50 data-ending-style:opacity-0 data-starting-style:opacity-0',
        className,
      )}
      {...props}
    />
  );
}

function SheetContent({
  className,
  children,
  side = 'right',
  size = 'default',
  showCloseButton = true,
  ...props
}) {
  return (
    <SheetPortal>
      <SheetOverlay />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-side={side}
        className={cn(sheetContentVariants({ side, size }), ROLA_POR_INTEIRO, className)}
        {...props}
      >
        <CongelaAoFechar>
          {children}
          {showCloseButton && (
            <SheetPrimitive.Close
              data-slot="sheet-close"
              render={
                <Button
                  variant="ghost"
                  className="absolute top-3.5 right-3.5 text-muted-foreground hover:text-foreground"
                  size="icon-sm"
                />
              }
            >
              <XIcon />
              <span className="sr-only">Fechar</span>
            </SheetPrimitive.Close>
          )}
        </CongelaAoFechar>
      </SheetPrimitive.Popup>
    </SheetPortal>
  );
}

function SheetHeader({ className, ...props }) {
  return (
    <div
      data-slot="sheet-header"
      className={cn('flex flex-col gap-1 px-6 py-5', className)}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }) {
  return (
    <div
      data-slot="sheet-footer"
      className={cn(
        'mt-auto flex flex-row items-center justify-end gap-2 border-t border-border bg-surface/60 px-6 py-3.5',
        className,
      )}
      {...props}
    />
  );
}

function SheetTitle({ className, ...props }) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      className={cn(
        'font-heading text-lg leading-snug font-semibold tracking-tight text-foreground',
        className,
      )}
      {...props}
    />
  );
}

function SheetDescription({ className, ...props }) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn('text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
};
