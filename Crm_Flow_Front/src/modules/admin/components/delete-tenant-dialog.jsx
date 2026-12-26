/**
 * @file Exclusão de uma empresa cancelada (`DELETE /admin/tenants/:id`): o MASTER digita o nome dela
 * e o motivo. É o gesto mais destrutivo da área master e não pode depender de acertar um botão.
 */
import { useRef, useState } from 'react';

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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { getFieldError, isAbortError } from '@/services/api';

import { erroDaExclusao, validarExclusao } from '../lib/tenant-exclusao';
import { CampoDoMotivo } from './campo-do-motivo';

const IDS = Object.freeze({
  confirmacaoNome: 'delete-tenant-nome',
  motivo: 'delete-tenant-motivo',
});
const CAMPOS = Object.keys(IDS);

/** Montado só com o diálogo aberto: sempre reabre com os campos vazios. */
function Formulario({ adminApi, tenant, onDeleted, onEnviandoChange }) {
  const enviandoRef = useRef(false);
  const [valores, setValores] = useState({ confirmacaoNome: '', motivo: '' });
  const [errosLocais, setErrosLocais] = useState({});
  const [erroApi, setErroApi] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const erroDo = (campo) =>
    errosLocais[campo] ?? (erroApi ? getFieldError(erroApi, campo) : null) ?? null;
  const erroGeral = erroApi && !CAMPOS.some((campo) => getFieldError(erroApi, campo));

  function alterar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErrosLocais({});
    setErroApi(null);
  }

  function marcarEnvio(valor) {
    enviandoRef.current = valor;
    setEnviando(valor);
    onEnviandoChange(valor);
  }

  async function enviar(event) {
    event.preventDefault();

    if (enviandoRef.current) {
      return;
    }

    const { corpo, erros } = validarExclusao(valores, tenant.nome);

    setErroApi(null);
    setErrosLocais(erros ?? {});

    if (erros) {
      document.getElementById(IDS[CAMPOS.find((campo) => erros[campo])])?.focus();

      return;
    }

    marcarEnvio(true);

    try {
      await adminApi.delete(`/admin/tenants/${encodeURIComponent(tenant.id)}`, { json: corpo });
      await onDeleted();
    } catch (error) {
      if (!isAbortError(error)) {
        // 503 do armazenamento (B8): a empresa continua; dá para tentar de novo.
        setErroApi(erroDaExclusao(error));
      }
    } finally {
      marcarEnvio(false);
    }
  }

  const erroDoNome = erroDo('confirmacaoNome');

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      <div className="grid gap-1.5">
        <Label className="block leading-relaxed" htmlFor={IDS.confirmacaoNome}>
          Digite <span className="font-semibold wrap-anywhere">{tenant.nome}</span> para confirmar
        </Label>
        <Input
          aria-describedby={`${IDS.confirmacaoNome}-ajuda${erroDoNome ? ` ${IDS.confirmacaoNome}-erro` : ''}`}
          aria-invalid={erroDoNome ? true : undefined}
          autoComplete="off"
          disabled={enviando}
          id={IDS.confirmacaoNome}
          onChange={(event) => alterar({ confirmacaoNome: event.target.value })}
          size="lg"
          value={valores.confirmacaoNome}
        />
        <p className="text-xs text-muted-foreground" id={`${IDS.confirmacaoNome}-ajuda`}>
          Maiúsculas e acentos contam.
        </p>
        <FieldError id={`${IDS.confirmacaoNome}-erro`} message={erroDoNome} />
      </div>

      <CampoDoMotivo
        destino="Fica registrado mesmo depois da exclusão."
        disabled={enviando}
        erro={erroDo('motivo')}
        id={IDS.motivo}
        onChange={(motivo) => alterar({ motivo })}
        value={valores.motivo}
      />

      {erroGeral && <ApiErrorAlert error={erroApi} title="Não foi possível excluir" />}

      <DialogFooter>
        <DialogClose render={<Button disabled={enviando} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button loading={enviando} loadingText="Excluindo…" type="submit" variant="destructive">
          Excluir tenant
        </Button>
      </DialogFooter>
    </Form>
  );
}

/** @param {{ open: boolean, onOpenChange: (open: boolean) => void, adminApi: any, tenant: any, onDeleted: () => unknown }} props */
export function DeleteTenantDialog({ open, onOpenChange, adminApi, tenant, onDeleted }) {
  const [enviando, setEnviando] = useState(false);

  return (
    <Dialog onOpenChange={(proximo) => !enviando && onOpenChange(proximo)} open={open}>
      <DialogContent className="sm:max-w-md" showCloseButton={!enviando}>
        <DialogHeader>
          <DialogTitle>Excluir tenant</DialogTitle>
          <DialogDescription>
            Apaga de vez usuários, conversas, financeiro e arquivos da empresa. A ação não pode ser
            desfeita.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <Formulario
            adminApi={adminApi}
            onDeleted={onDeleted}
            onEnviandoChange={setEnviando}
            tenant={tenant}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
