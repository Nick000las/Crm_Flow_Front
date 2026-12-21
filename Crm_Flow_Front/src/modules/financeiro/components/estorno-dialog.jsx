/**
 * @file Estorno de baixa ou transferência (M7.1): motivo obrigatório, até 500 caracteres. O item
 * fica no histórico, riscado, e o saldo volta.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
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
import { toApiError } from '@/services/api-error';

import { MOTIVO_ESTORNO_MAX } from '../lib/financeiro';
import { erroDoCampo } from '../lib/formulario';
import { CampoDeTextoLongo } from './campos';

function FormDoEstorno({ onConfirm, onFeito }) {
  const [motivo, setMotivo] = useState('');
  const [erroLocal, setErroLocal] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erroDaApi, setErroDaApi] = useState(null);
  const erro = erroDoCampo(erroLocal ? { motivo: erroLocal } : {}, erroDaApi);

  async function enviar(event) {
    event.preventDefault();

    const texto = motivo.trim();

    if (!texto) {
      setErroLocal('Conte o motivo do estorno.');

      return;
    }

    if (texto.length > MOTIVO_ESTORNO_MAX) {
      setErroLocal(`Use até ${MOTIVO_ESTORNO_MAX} caracteres.`);

      return;
    }

    setErroLocal(null);
    setErroDaApi(null);
    setEnviando(true);

    try {
      await onConfirm(texto);
      onFeito();
    } catch (error) {
      setErroDaApi(toApiError(error));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      <CampoDeTextoLongo
        ajuda={`${motivo.trim().length}/${MOTIVO_ESTORNO_MAX}`}
        erro={erro('motivo')}
        id="estorno-motivo"
        maxLength={MOTIVO_ESTORNO_MAX}
        onChange={setMotivo}
        rotulo="Motivo"
        rows={3}
        value={motivo}
      />
      <ApiErrorAlert error={erroDaApi} title="Não foi possível estornar" />
      <DialogFooter>
        <DialogClose render={<Button disabled={enviando} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button loading={enviando} loadingText="Estornando…" type="submit" variant="destructive">
          Estornar
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * @param {{
 *   open: boolean,
 *   onOpenChange: (aberto: boolean) => void,
 *   titulo: string,
 *   descricao: string,
 *   onConfirm: (motivo: string) => Promise<unknown>,
 * }} props
 */
export function EstornoDialog({ open, onOpenChange, titulo, descricao, onConfirm }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>
        {open && <FormDoEstorno onConfirm={onConfirm} onFeito={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
