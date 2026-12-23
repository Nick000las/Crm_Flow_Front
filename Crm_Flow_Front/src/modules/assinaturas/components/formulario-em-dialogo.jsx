/**
 * @file Diálogo com formulário das ações da assinatura (M9.2): título, campos, erro e os dois botões.
 * O que não tem volta passa por uma segunda pergunta.
 */
import { useEffect, useRef, useState } from 'react';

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

/** A segunda pergunta, com o foco: a tela trocou debaixo do botão que a pessoa apertou. */
function Conferencia({ conferencia, gravacao, confirmando, perigo, onVoltar, onConfirmar }) {
  const { titulo, texto, confirmar } = conferencia;
  const pergunta = useRef(null);

  useEffect(() => pergunta.current?.focus(), []);

  return (
    <div className="grid gap-4">
      <div className="grid gap-1 outline-none" ref={pergunta} role="group" tabIndex={-1}>
        <p className="font-semibold">{titulo}</p>
        <p className="text-sm">{texto}</p>
      </div>
      <DialogFooter>
        <Button disabled={gravacao.isPending} onClick={onVoltar} type="button" variant="outline">
          Voltar e mudar
        </Button>
        <Button
          loading={gravacao.isPending}
          loadingText={confirmando}
          onClick={onConfirmar}
          type="button"
          variant={perigo ? 'destructive' : 'default'}
        >
          {confirmar}
        </Button>
      </DialogFooter>
    </div>
  );
}

/**
 * Monte ao abrir: o estado do formulário nasce e morre com o diálogo.
 *
 * @param {{ titulo: string, descricao: string, confirmar: string, confirmando: string,
 *   perigo?: boolean, bloqueado?: boolean, campos: string[],
 *   gravacao: import('@tanstack/react-query').UseMutationResult<any, any, any>,
 *   ler: () => { corpo?: any, erros?: Record<string, string> },
 *   onErros: (erros: Record<string, string>) => void, onClose: () => void,
 *   onFeito: (assinatura: any, corpo: any) => void, children: import('react').ReactNode,
 *   conferir?: (corpo: any) => { titulo: string, texto: string, confirmar: string } | false }} props
 *   `ler`: o corpo a enviar, ou os erros da tela; `conferir`: a pergunta antes de enviar, se houver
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
  conferir,
  onErros,
  onClose,
  onFeito,
  children,
}) {
  const form = useRef(null);
  // O corpo que espera a segunda confirmação.
  const [conferido, setConferido] = useState(null);
  const conferencia = conferido && conferir?.(conferido);

  function gravar(corpo) {
    gravacao.mutate(corpo, {
      onSuccess: onFeito,
      onError: () => {
        setConferido(null);
        focarPrimeiroErro(form);
      },
    });
  }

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

    if (conferir?.(corpo)) {
      setConferido(corpo);
    } else {
      gravar(corpo);
    }
  }

  return (
    <Dialog onOpenChange={(aberto) => !aberto && !gravacao.isPending && onClose()} open>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>
        {conferencia && (
          <Conferencia
            conferencia={conferencia}
            confirmando={confirmando}
            gravacao={gravacao}
            onConfirmar={() => gravar(conferido)}
            onVoltar={() => setConferido(null)}
            perigo={perigo}
          />
        )}
        <Form
          className={conferencia ? 'hidden' : 'grid gap-4'}
          noValidate
          onSubmit={enviar}
          ref={form}
        >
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
