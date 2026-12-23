/**
 * @file Diálogo com formulário das ações da assinatura (M9.2): título, campos, erro e os dois botões.
 */
import { useRef } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';

import { focarPrimeiroErro } from '../lib/foco';
import { ErroAoSalvar } from './erro-ao-salvar';

/**
 * Monte ao abrir: o estado do formulário nasce e morre com o diálogo.
 *
 * @param {{ titulo: string, descricao: string, confirmar: string, confirmando: string,
 *   perigo?: boolean, bloqueado?: boolean, campos: string[],
 *   gravacao: import('@tanstack/react-query').UseMutationResult<any, any, any>,
 *   ler: () => { corpo?: any, erros?: Record<string, string> },
 *   onErros: (erros: Record<string, string>) => void, onClose: () => void,
 *   onFeito: (assinatura: any) => void, children: import('react').ReactNode }} props
 *   `ler`: o corpo a enviar, ou os erros da tela
 */
export function FormularioEmDialogo({
  titulo,
  descricao,
  confirmar,
  confirmando,
  perigo = false,
  bloqueado = false,
  campos,
  gravacao,
  ler,
  onErros,
  onClose,
  onFeito,
  children,
}) {
  const form = useRef(null);

  function enviar(event) {
    event.preventDefault();

    if (gravacao.isPending || bloqueado) {
      return;
    }

    const { corpo, erros } = ler();

    if (erros) {
      onErros(erros);
      focarPrimeiroErro(form);

      return;
    }

    gravacao.mutate(corpo, { onSuccess: onFeito, onError: () => focarPrimeiroErro(form) });
  }

  return (
    <Dialog onOpenChange={(aberto) => !aberto && !gravacao.isPending && onClose()} open>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>
        <Form className="grid gap-4" noValidate onSubmit={enviar} ref={form}>
          {children}
          <ErroAoSalvar campos={campos} error={gravacao.error} title="Não foi possível concluir" />
          <DialogFooter>
            <DialogClose
              render={<Button disabled={gravacao.isPending} type="button" variant="outline" />}
            >
              Voltar
            </DialogClose>
            <Button
              disabled={bloqueado}
              loading={gravacao.isPending}
              loadingText={confirmando}
              type="submit"
              variant={perigo ? 'destructive' : 'default'}
            >
              {confirmar}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
