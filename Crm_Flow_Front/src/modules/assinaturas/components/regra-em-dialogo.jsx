/**
 * @file Moldura do formulário de uma regra das assinaturas (M9.2 e M9.4): título, aviso, de onde vêm os
 * dados, erro e botões. Salvar só grava o rascunho; quem ativa é a prévia.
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
import { DadosDaRegraAtiva } from '@/modules/regras/components/dados-da-regra-ativa';

import { focarPrimeiroErro } from '../lib/foco';
import { ErroAoSalvar } from './erro-ao-salvar';

/**
 * @param {{ campos: string[], salvar: import('@tanstack/react-query').UseMutationResult<any, any, any>,
 *   ler: () => { dados?: any, erros?: Record<string, string> },
 *   onErros?: (erros: Record<string, string>) => void, onSalva: (regra: any) => void,
 *   children: import('react').ReactNode }} props `campos`: os que mostram o próprio erro
 */
export function FormularioDaRegra({ campos, salvar, ler, onErros, onSalva, children }) {
  const form = useRef(null);

  function enviar(event) {
    event.preventDefault();

    if (salvar.isPending) {
      return;
    }

    const { dados, erros } = ler();

    if (erros) {
      onErros?.(erros);
      focarPrimeiroErro(form);

      return;
    }

    salvar.mutate(dados, { onSuccess: onSalva, onError: () => focarPrimeiroErro(form) });
  }

  return (
    <Form className="grid gap-5" noValidate onSubmit={enviar} ref={form}>
      {children}
      <ErroAoSalvar campos={campos} error={salvar.error} title="Não foi possível salvar a regra" />
      <DialogFooter>
        <DialogClose
          render={<Button disabled={salvar.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button loading={salvar.isPending} loadingText="Salvando…" type="submit">
          Salvar e ver prévia
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{ aberto: { regra?: any, erros?: Record<string, string> } | null, nome: string, iniciais: any, onClose: () => void,
 *   children: (dados: any, regra?: any) => import('react').ReactNode }} props
 *   `iniciais`: os dados de uma regra nova
 */
export function RegraEmDialogo({ aberto, nome, iniciais, onClose, children }) {
  const regra = aberto?.regra;

  return (
    <Dialog onOpenChange={(valor) => !valor && onClose()} open={Boolean(aberto)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{nome}</DialogTitle>
          <DialogDescription>
            {regra?.versaoAtiva
              ? 'A versão ativa segue valendo até você confirmar a prévia da nova.'
              : 'A regra só passa a valer depois que você confirmar a prévia.'}
          </DialogDescription>
        </DialogHeader>
        {aberto &&
          (regra && !regra.rascunho ? (
            <DadosDaRegraAtiva regra={regra}>{(dados) => children(dados, regra)}</DadosDaRegraAtiva>
          ) : (
            children(regra?.rascunho ?? iniciais, regra)
          ))}
      </DialogContent>
    </Dialog>
  );
}
