/**
 * @file Diálogo que pede o motivo (10 a 500 caracteres) antes de trocar o status ou a origem
 * da cobrança de um tenant. O motivo vai para o histórico que só o MASTER vê.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { getFieldError, isAbortError, toApiError } from '@/services/api-error';

import { MOTIVO_MAX, MOTIVO_MIN, validarMotivo } from '../lib/motivo';

/** Montado só com o diálogo aberto: sempre reabre com o campo vazio. */
function FormMotivo({ confirmLabel, destructive, destino, onConfirm, onSalvandoChange }) {
  const prefixo = useId();
  const [texto, setTexto] = useState('');
  const [erroCliente, setErroCliente] = useState(null);
  const [erroApi, setErroApi] = useState(null);
  const [salvando, setSalvando] = useState(false);

  const campoId = `${prefixo}-motivo`;
  const ajudaId = `${campoId}-ajuda`;
  const erroId = `${campoId}-erro`;
  const erroDoCampo = erroCliente ?? (erroApi ? getFieldError(erroApi, 'motivo') : null);
  const erroGeral = erroApi && !getFieldError(erroApi, 'motivo') ? erroApi : null;
  const tamanho = texto.trim().length;

  async function enviar(event) {
    event.preventDefault();

    if (salvando) {
      return;
    }

    const validacao = validarMotivo(texto);

    if ('erro' in validacao) {
      setErroCliente(validacao.erro);
      document.getElementById(campoId)?.focus();

      return;
    }

    setSalvando(true);
    onSalvandoChange(true);
    setErroApi(null);

    try {
      await onConfirm(validacao.motivo);
    } catch (error) {
      if (!isAbortError(error)) {
        setErroApi(toApiError(error));
      }
    } finally {
      setSalvando(false);
      onSalvandoChange(false);
    }
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      {erroGeral && <ApiErrorAlert error={erroGeral} />}

      <div className="grid gap-1.5">
        <Label htmlFor={campoId}>Motivo</Label>
        <Textarea
          aria-describedby={`${ajudaId}${erroDoCampo ? ` ${erroId}` : ''}`}
          aria-invalid={erroDoCampo ? true : undefined}
          autoFocus
          disabled={salvando}
          id={campoId}
          maxLength={MOTIVO_MAX + 50}
          onChange={(event) => {
            setTexto(event.target.value);
            setErroCliente(null);
            setErroApi(null);
          }}
          value={texto}
        />
        <div className="flex justify-between gap-3 text-xs text-muted-foreground" id={ajudaId}>
          <span>
            De {MOTIVO_MIN} a {MOTIVO_MAX} caracteres. {destino}
          </span>
          <span className={tamanho > MOTIVO_MAX ? 'text-destructive tabular-nums' : 'tabular-nums'}>
            {tamanho}/{MOTIVO_MAX}
          </span>
        </div>
        <FieldError id={erroId} message={erroDoCampo} />
      </div>

      <DialogFooter>
        <DialogClose render={<Button disabled={salvando} type="button" variant="outline" />}>
          Voltar
        </DialogClose>
        <Button
          aria-busy={salvando}
          disabled={salvando}
          loading={salvando}
          loadingText="Aplicando…"
          type="submit"
          variant={destructive ? 'destructive' : 'default'}
        >
          {confirmLabel}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * Pede o motivo e chama `onConfirm(motivo)`. Se a promessa rejeitar, o erro
 * aparece no diálogo, que continua aberto; quem fecha é o chamador.
 *
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   title: string,
 *   description?: string,
 *   confirmLabel: string,
 *   destructive?: boolean,
 *   destino?: string,
 *   onConfirm: (motivo: string) => Promise<unknown>,
 * }} props `destino`: onde o motivo fica
 */
export function MotivoDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  destructive = false,
  destino = 'Fica no histórico do tenant.',
  onConfirm,
}) {
  const [salvando, setSalvando] = useState(false);

  return (
    <Dialog
      onOpenChange={(proximo) => {
        if (!salvando) {
          onOpenChange(proximo);
        }
      }}
      open={open}
    >
      <DialogContent className="sm:max-w-lg" showCloseButton={!salvando}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {open && (
          <FormMotivo
            confirmLabel={confirmLabel}
            destino={destino}
            destructive={destructive}
            onConfirm={onConfirm}
            onSalvandoChange={setSalvando}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
