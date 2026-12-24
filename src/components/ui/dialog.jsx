/**
 * @file Renderiza dialog, na área de interface compartilhada, expondo os estados e eventos
 * necessários à interface.
 */
import { createContext, useContext, useLayoutEffect, useRef } from 'react';
import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { XIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { CongelaAoFechar, ModalFechandoContext } from '@/components/ui/congela-ao-fechar';
import { useDialogOpenTransition } from '@/hooks/use-dialog-open-transition';
import { ROLA_POR_INTEIRO } from '@/lib/tela-baixa';
import { cn } from '@/lib/utils';

/** Quem tinha o foco antes de abrir. Com `autoFocus` no conteúdo, o Base UI só veria o campo. */
const OrigemDoFocoContext = createContext(null);

/** `true` dentro da janela que rola por inteiro: título e rodapé ficam presos nas bordas dela. */
const JanelaRolaContext = createContext(false);

const LINHA_AO_ROLAR = 'transition-[border-color] duration-150';

// O navegador conta a posição a partir do conteúdo: o negativo desconta o espaço interno da janela.
const TITULO_PRESO = cn(
  'sticky -top-5 z-10 -mx-5 -mt-5 -mb-3 border-b border-transparent bg-popover px-5 pt-5 pb-3 group-data-rolada/janela:border-border',
  LINHA_AO_ROLAR,
  '[@media(max-height:500px)]:static',
);

const RODAPE_PRESO = 'sticky -bottom-5 z-10 [@media(max-height:500px)]:static';

/** Marca a janela no DOM, sem renderizar de novo a cada passo da rolagem. */
function marcarRolagem({ currentTarget }) {
  currentTarget.toggleAttribute('data-rolada', currentTarget.scrollTop > 0);
}

function Dialog({ open, onOpenChangeComplete, ...props }) {
  const transition = useDialogOpenTransition(open, onOpenChangeComplete);
  const origemDoFoco = useRef(null);

  // Roda antes de o conteúdo montar no portal, então antes do `autoFocus`.
  useLayoutEffect(() => {
    if (open) {
      origemDoFoco.current = document.activeElement;
    }
  }, [open]);

  return (
    <OrigemDoFocoContext.Provider value={origemDoFoco}>
      <ModalFechandoContext.Provider value={open === false}>
        <DialogPrimitive.Root data-slot="dialog" {...props} {...transition} />
      </ModalFechandoContext.Provider>
    </OrigemDoFocoContext.Provider>
  );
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
      // Sem isto, a janela aberta por cima de um painel não escurece o painel.
      forceRender
      data-slot="dialog-overlay"
      className={cn('fixed inset-0 isolate z-50 ', className)}
      {...props}
    />
  );
}

/**
 * Janela alta rola por inteiro, com o título (`DialogHeader`) e os botões (`DialogFooter`) à vista.
 *
 * @param {import('react').ComponentProps<typeof DialogPrimitive.Popup> & {
 *   showCloseButton?: boolean,
 *   rolagemPropria?: boolean,
 * }} props `rolagemPropria`: a janela já tem uma área de rolagem entre o título e os botões
 */
function DialogContent({
  className,
  children,
  showCloseButton = true,
  rolagemPropria = false,
  onScroll,
  ...props
}) {
  const origemDoFoco = useContext(OrigemDoFocoContext);
  const janela = useRef(null);

  // Com uma função em `finalFocus`, o Base UI devolve o foco mesmo que ele já esteja em outro
  // lugar. Outra janela aberta no fim desta não pode perdê-lo: `false` não mexe.
  // `true` deixa o Base UI decidir: item de menu que já saiu da tela, por exemplo.
  function devolverFoco() {
    const ativo = document.activeElement;

    if (ativo && ativo !== document.body && !janela.current?.contains(ativo)) {
      return false;
    }

    const origem = origemDoFoco?.current;

    return origem?.isConnected && origem !== document.body ? origem : true;
  }

  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Popup
        ref={janela}
        data-slot="dialog-content"
        finalFocus={devolverFoco}
        onScroll={(event) => {
          // O `scroll` de uma lista interna sobe pela árvore React.
          if (!rolagemPropria && event.target === event.currentTarget) {
            marcarRolagem(event);
          }

          onScroll?.(event);
        }}
        className={cn(
          'group/janela fixed top-1/2 left-1/2 z-50 flex flex-col max-h-[calc(100dvh-2rem)] w-full max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto rounded-xl border border-border bg-popover p-5 text-sm text-popover-foreground shadow-lg outline-none sm:max-w-md',
          // O campo focado pelo teclado não para atrás do título nem dos botões.
          !rolagemPropria && 'scroll-pt-24 scroll-pb-24 [:where(&>*)]:shrink-0',
          ROLA_POR_INTEIRO,
          '[@media(max-height:500px)]:max-h-[calc(100dvh-1rem)]',
          className,
        )}
        {...props}
      >
        <CongelaAoFechar>
          <JanelaRolaContext.Provider value={!rolagemPropria}>
            {children}
          </JanelaRolaContext.Provider>
          {showCloseButton && (
            // No fim do DOM, para o foco inicial ir ao primeiro campo. Sem altura e com a margem do
            // espaçamento descontada, não ocupa lugar na coluna.
            <div
              className={
                rolagemPropria
                  ? 'absolute top-5 right-5'
                  : 'sticky top-0 z-20 order-first -mb-4 h-0 self-end [@media(max-height:500px)]:relative'
              }
            >
              <DialogPrimitive.Close
                data-slot="dialog-close"
                render={
                  <Button variant="ghost" className="absolute -top-2 -right-2" size="icon-sm" />
                }
              >
                <XIcon />
                <span className="sr-only">Fechar</span>
              </DialogPrimitive.Close>
            </div>
          )}
        </CongelaAoFechar>
      </DialogPrimitive.Popup>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }) {
  const preso = useContext(JanelaRolaContext);

  return (
    <div
      data-slot="dialog-header"
      className={cn('flex flex-col gap-2', preso && TITULO_PRESO, className)}
      {...props}
    />
  );
}

function DialogFooter({ className, showCloseButton = false, children, ...props }) {
  const preso = useContext(JanelaRolaContext);

  return (
    <div
      data-slot="dialog-footer"
      className={cn(
        '-mx-5 -mb-5 flex flex-col-reverse gap-2 rounded-b-xl border-t bg-surface px-5 py-3.5 sm:flex-row sm:justify-end',
        preso && RODAPE_PRESO,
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
