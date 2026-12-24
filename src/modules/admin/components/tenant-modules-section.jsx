/**
 * @file Módulos contratados do tenant: uma lista de marcação e `PUT /admin/tenants/:id/modules`,
 * que substitui a lista inteira. Desmarcar pede confirmação antes de salvar.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Surge } from '@/modules/crm/components/surge';
import { isAbortError, toApiError } from '@/services/api';

import { useContractableModules } from '../hooks/use-contractable-modules';
import { rotuloDoModulo } from '../lib/modulos';
import { ModulesCheckboxGroup } from './modules-checkbox-group';

const SUBMIT_ERROR_ID = 'tenant-modules-error';

/**
 * Uma única lista de marcação mostra o que está contratado e muda a contratação. Um módulo
 * contratado que não está mais no catálogo continua aparecendo, para poder ser desmarcado.
 */
export function TenantModulesSection({ tenant, adminApi, onSaved }) {
  const contratados = Array.isArray(tenant.modulosContratados) ? tenant.modulosContratados : [];
  const [selecionados, setSelecionados] = useState(contratados);
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState(null);
  const { modulos, carregando: loadingModules, erro: erroModulos } = useContractableModules();
  const opcoes = [...new Set([...modulos, ...contratados])];

  const inalterado =
    selecionados.length === contratados.length &&
    selecionados.every((chave) => contratados.includes(chave));

  function alternarModulo(moduleKey, marcado) {
    setSubmitError(null);

    setSelecionados((atual) =>
      marcado ? [...atual, moduleKey] : atual.filter((chave) => chave !== moduleKey),
    );
  }

  function handleSubmit(event) {
    event.preventDefault();

    const removed = contratados.filter((key) => !selecionados.includes(key));

    if (removed.length) {
      setSubmitError(null);
      setPendingRemoval({ removed, selected: [...selecionados] });

      return;
    }

    salvarModulos([...selecionados]);
  }

  async function salvarModulos(modules) {
    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await adminApi.put(`/admin/tenants/${tenant.id}/modules`, { modulosContratados: modules });
      setPendingRemoval(null);
      await onSaved();
    } catch (error) {
      if (!isAbortError(error)) {
        setSubmitError(toApiError(error));
      }

      return false;
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Módulos</CardTitle>
        <CardDescription>Define o que esta empresa enxerga na plataforma.</CardDescription>
      </CardHeader>

      <CardContent>
        <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
          <fieldset className="grid gap-3">
            <legend className="sr-only">Módulos contratados</legend>

            <ModulesCheckboxGroup
              loading={loadingModules}
              disabled={isSubmitting}
              erro={erroModulos}
              idPrefix={`tenant-modulo-${tenant.id}`}
              modulos={opcoes}
              onToggle={alternarModulo}
              selecionados={selecionados}
            />
          </fieldset>

          <Surge gap={4} visivel={Boolean(submitError)}>
            <ApiErrorAlert error={submitError} id={SUBMIT_ERROR_ID} />
          </Surge>

          <div>
            <Button
              loading={isSubmitting}
              disabled={isSubmitting || inalterado || loadingModules}
              type="submit"
            >
              {isSubmitting ? 'Salvando...' : 'Salvar módulos'}
            </Button>
          </div>
        </Form>
      </CardContent>
      <ModalPresence>
        {pendingRemoval && (
          <ConfirmationDialog
            title="Remover acesso a módulos?"
            description={`Os usuários deixarão de acessar: ${pendingRemoval.removed
              .map(rotuloDoModulo)
              .join(', ')}.`}
            confirmLabel="Remover acesso"
            pendingLabel="Removendo acesso…"
            busy={isSubmitting}
            error={submitError?.message}
            onConfirm={() => salvarModulos(pendingRemoval.selected)}
            onClose={() => setPendingRemoval(null)}
          />
        )}
      </ModalPresence>
    </Card>
  );
}
