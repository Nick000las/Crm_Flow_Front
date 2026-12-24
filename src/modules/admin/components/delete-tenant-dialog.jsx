/**
 * @file `DELETE /admin/tenants/:id`. Digitar o subdomínio é a trava: é o gesto mais destrutivo
 * da área master e não pode depender de acertar um botão.
 */
import { useState } from 'react';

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
import { Surge } from '@/modules/crm/components/surge';
import { isAbortError } from '@/services/api';

import { erroDaExclusao } from '../lib/tenant-exclusao';

const CONFIRM_ERROR_ID = 'delete-tenant-confirm-error';
const SUBMIT_ERROR_ID = 'delete-tenant-submit-error';

/**
 * `DELETE /admin/tenants/:id`.
 *
 * Digitar o subdomínio é a trava: é o gesto mais destrutivo da área master e
 * não pode depender de acertar um botão. Mesma lógica do `DisableMfaDialog`,
 * que pede a senha para reduzir proteção — aqui a confirmação é local, já que
 * o backend não exige credencial nesta rota.
 */
export function DeleteTenantDialog({ open, onOpenChange, adminApi, tenant, onDeleted }) {
  const [submitError, setSubmitError] = useState(null);
  const [confirmacaoError, setConfirmacaoError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleOpenChange(nextOpen) {
    if (isSubmitting) {
      return;
    }

    if (!nextOpen) {
      setSubmitError(null);
      setConfirmacaoError(null);
    }

    onOpenChange(nextOpen);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const confirmacao = String(formData.get('confirmacao') ?? '').trim();

    setSubmitError(null);
    setConfirmacaoError(null);

    if (confirmacao !== tenant.subdomain) {
      setConfirmacaoError('O subdomínio não confere.');

      return;
    }

    setIsSubmitting(true);

    try {
      await adminApi.delete(`/admin/tenants/${tenant.id}`);

      await onDeleted();
    } catch (error) {
      if (!isAbortError(error)) {
        // 503 do armazenamento (B8): a empresa continua; dá para tentar de novo.
        setSubmitError(erroDaExclusao(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md" showCloseButton={!isSubmitting}>
        <Form noValidate onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Excluir empresa</DialogTitle>
            <DialogDescription>
              Remove {tenant.nome} e os dados associados. A ação não pode ser desfeita.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="delete-tenant-confirm">
                {/* Um só filho: o `Label` é flex e partiria a frase em três colunas. */}
                <span className="leading-snug wrap-anywhere">
                  Digite <span className="font-mono text-foreground">{tenant.subdomain}</span> para
                  confirmar
                </span>
              </Label>
              <Input
                size="lg"
                aria-describedby={confirmacaoError ? CONFIRM_ERROR_ID : undefined}
                aria-invalid={Boolean(confirmacaoError)}
                autoComplete="off"
                className="font-mono"
                disabled={isSubmitting}
                id="delete-tenant-confirm"
                name="confirmacao"
                onChange={() => setConfirmacaoError(null)}
              />
              <Surge gap={2} visivel={Boolean(confirmacaoError)}>
                <FieldError id={CONFIRM_ERROR_ID} message={confirmacaoError} />
              </Surge>
            </div>

            <Surge gap={4} visivel={Boolean(submitError)}>
              <ApiErrorAlert error={submitError} id={SUBMIT_ERROR_ID} />
            </Surge>
          </div>

          <DialogFooter>
            <DialogClose
              render={
                <Button type="button" variant="outline" disabled={isSubmitting}>
                  Cancelar
                </Button>
              }
            />
            <Button
              loading={isSubmitting}
              disabled={isSubmitting}
              type="submit"
              variant="destructive"
            >
              {isSubmitting ? 'Excluindo...' : 'Excluir empresa'}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
