/**
 * @file Diálogo administrativo para edição do teto mensal de uso de IA de uma empresa
 * (`PUT /admin/tenants/:tenantId/atendimento/teto-ia`).
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getFieldError, toApiError } from '@/services/api-error';

import { avisoDoTeto, tetoParaEnvio, valoresDoTeto } from '../lib/uso-ia';
import { TEXTOS_USO_IA_ADMIN as T } from '../lib/uso-ia-textos';

/** Montado só com o dialog aberto, com a chave do tenant: sempre reabre com o valor atual. */
function FormTeto({ adminApi, item, onSalvo, onSalvandoChange }) {
  const prefixo = useId();
  const [valores, setValores] = useState(() => valoresDoTeto(item));
  const [erroCliente, setErroCliente] = useState(null);
  const [erroApi, setErroApi] = useState(null);
  const [salvando, setSalvando] = useState(false);

  const campoId = `${prefixo}-teto`;
  const ajudaId = `${campoId}-ajuda`;
  const erroId = `${campoId}-erro`;
  const erroDoCampo = erroCliente ?? (erroApi ? getFieldError(erroApi, 'tetoCentavos') : null);
  const erroGeral = erroApi && !getFieldError(erroApi, 'tetoCentavos') ? erroApi : null;
  const aviso = avisoDoTeto(valores);

  function alterar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErroCliente(null);
    setErroApi(null);
  }

  async function enviar(event) {
    event.preventDefault();

    const envio = tetoParaEnvio(valores);

    if ('erro' in envio) {
      setErroCliente(envio.erro);
      document.getElementById(campoId)?.focus();

      return;
    }

    setSalvando(true);
    onSalvandoChange(true);
    setErroApi(null);

    try {
      await adminApi.put(
        `/admin/tenants/${encodeURIComponent(item.tenantId)}/atendimento/teto-ia`,
        { tetoCentavos: envio.valor },
      );

      onSalvandoChange(false);
      onSalvo();
    } catch (error) {
      setErroApi(toApiError(error));
      setSalvando(false);
      onSalvandoChange(false);
    }
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={enviar}>
      <Surge primeiro visivel={Boolean(erroGeral)}>
        <ApiErrorAlert error={erroGeral} />
      </Surge>

      <div className="grid gap-1.5">
        <Label htmlFor={campoId}>{T.campoTeto}</Label>
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="text-sm font-medium text-muted-foreground">
            R$
          </span>
          <Input
            aria-describedby={`${ajudaId}${erroDoCampo ? ` ${erroId}` : ''}`}
            aria-invalid={erroDoCampo ? true : undefined}
            autoComplete="off"
            autoFocus
            className="tabular-nums"
            disabled={valores.semTeto || salvando}
            id={campoId}
            inputMode="decimal"
            onChange={(event) => alterar({ reais: event.target.value })}
            value={valores.reais}
          />
        </div>
        <p className="text-xs text-muted-foreground" id={ajudaId}>
          {T.ajudaTeto}
        </p>
        <Surge gap={1.5} visivel={Boolean(erroDoCampo)}>
          <FieldError id={erroId} message={erroDoCampo} />
        </Surge>
      </div>

      <div className="flex items-center gap-2">
        <Checkbox
          checked={valores.semTeto}
          disabled={salvando}
          id={`${prefixo}-sem-teto`}
          onCheckedChange={(marcado) => alterar({ semTeto: Boolean(marcado) })}
        />
        <Label className="cursor-pointer font-normal" htmlFor={`${prefixo}-sem-teto`}>
          {T.campoSemTeto}
        </Label>
      </div>

      <Surge visivel={Boolean(aviso)}>
        <p
          className="rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning-foreground dark:text-warning"
          role="status"
        >
          {aviso}
        </p>
      </Surge>

      <DialogFooter>
        <DialogClose render={<Button disabled={salvando} type="button" variant="outline" />}>
          {T.cancelar}
        </DialogClose>
        <Button
          aria-busy={salvando}
          disabled={salvando}
          loading={salvando}
          loadingText={T.salvando}
          type="submit"
        >
          {T.salvar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * Edita o limite mensal de IA de uma empresa.
 *
 * @param {{
 *   item: import('../lib/uso-ia').UsoIaDoTenant | null,
 *   adminApi: { put(path: string, body?: unknown): Promise<unknown> },
 *   onOpenChange: (open: boolean) => void,
 *   onSalvo: () => void,
 * }} props `item` nulo = fechado
 */
export function TetoIaDialog({ item, adminApi, onOpenChange, onSalvo }) {
  const [salvando, setSalvando] = useState(false);

  return (
    <Dialog
      onOpenChange={(proximo) => {
        if (!salvando) {
          onOpenChange(proximo);
        }
      }}
      open={Boolean(item)}
    >
      <DialogContent className="sm:max-w-md" showCloseButton={!salvando}>
        <DialogHeader>
          <DialogTitle>{T.tituloDialog}</DialogTitle>
          <DialogDescription>{item?.nome}</DialogDescription>
        </DialogHeader>
        {item && (
          <FormTeto
            adminApi={adminApi}
            item={item}
            key={item.tenantId}
            onSalvandoChange={setSalvando}
            onSalvo={() => {
              onOpenChange(false);
              onSalvo();
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
