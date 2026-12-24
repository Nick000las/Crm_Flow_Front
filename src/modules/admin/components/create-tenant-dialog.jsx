/**
 * @file `POST /admin/tenants` — provisiona o tenant e a conta do responsável numa tacada só. O
 * Zod do servidor é quem valida; o formulário apenas espelha as mensagens de campo que
 * voltarem.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Surge } from '@/components/motion/surge';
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
import { getFieldError, isAbortError, toApiError } from '@/services/api';

import { useContractableModules } from '../hooks/use-contractable-modules';
import { ModulesCheckboxGroup } from './modules-checkbox-group';

const SUBMIT_ERROR_ID = 'create-tenant-submit-error';

function gerarSubdominio(nome) {
  return String(nome ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

/**
 * `POST /admin/tenants` — provisiona o tenant e a conta do responsável numa
 * tacada só. O Zod do servidor é quem valida; o formulário apenas espelha as
 * mensagens de campo que voltarem.
 */
export function CreateTenantDialog({ open, onOpenChange, adminApi, onCreated }) {
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [nome, setNome] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [subdomainEditado, setSubdomainEditado] = useState(false);
  const [modulosSelecionados, setModulosSelecionados] = useState([]);
  const { modulos, carregando: loadingModules, erro: erroModulos } = useContractableModules();

  function limparCampos() {
    setSubmitError(null);
    setNome('');
    setSubdomain('');
    setSubdomainEditado(false);
    setModulosSelecionados([]);
  }

  function handleOpenChange(nextOpen) {
    if (isSubmitting) {
      return;
    }

    if (!nextOpen) {
      limparCampos();
    }

    onOpenChange(nextOpen);
  }

  function alternarModulo(moduleKey, marcado) {
    setSubmitError(null);

    setModulosSelecionados((atual) =>
      marcado ? [...atual, moduleKey] : atual.filter((chave) => chave !== moduleKey),
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const created = await adminApi.post('/admin/tenants', {
        nome: nome.trim(),
        subdomain: subdomain.trim(),
        owner: {
          nome: String(formData.get('ownerNome') ?? '').trim(),
          email: String(formData.get('ownerEmail') ?? '').trim(),
        },
        modulosContratados: modulosSelecionados,
      });

      await onCreated(created);
      onOpenChange(false);
      limparCampos();
    } catch (error) {
      if (!isAbortError(error)) {
        setSubmitError(toApiError(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!isSubmitting}>
        <Form noValidate onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Nova empresa</DialogTitle>
            <DialogDescription>
              A conta do responsável é criada junto e recebe o acesso inicial.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <Campo
              disabled={isSubmitting}
              erro={getFieldError(submitError, 'nome')}
              id="tenant-nome"
              label="Nome da empresa"
              name="nome"
              onChange={(event) => {
                const proximo = event.target.value;

                setNome(proximo);
                setSubmitError(null);

                if (!subdomainEditado) {
                  setSubdomain(gerarSubdominio(proximo));
                }
              }}
              placeholder="Acme Ltda"
              value={nome}
            />

            <Campo
              disabled={isSubmitting}
              erro={getFieldError(submitError, 'subdomain')}
              id="tenant-subdomain"
              label="Subdomínio"
              name="subdomain"
              onChange={(event) => {
                setSubdomainEditado(true);
                setSubdomain(event.target.value);
                setSubmitError(null);
              }}
              placeholder="acme"
              value={subdomain}
            />

            <fieldset className="grid gap-4 border-t border-border pt-4">
              <legend className="meta-label text-muted-foreground">Responsável</legend>

              <Campo
                disabled={isSubmitting}
                erro={getFieldError(submitError, 'owner.nome')}
                id="tenant-owner-nome"
                label="Nome"
                name="ownerNome"
                onChange={() => setSubmitError(null)}
                placeholder="Maria Souza"
              />

              <Campo
                disabled={isSubmitting}
                erro={getFieldError(submitError, 'owner.email')}
                id="tenant-owner-email"
                label="E-mail"
                name="ownerEmail"
                onChange={() => setSubmitError(null)}
                placeholder="maria@acme.com"
                type="email"
              />
            </fieldset>

            <fieldset className="grid gap-3 border-t border-border pt-4">
              <legend className="meta-label text-muted-foreground">Módulos contratados</legend>

              <ModulesCheckboxGroup
                loading={loadingModules}
                disabled={isSubmitting}
                erro={erroModulos}
                idPrefix="novo-modulo"
                modulos={modulos}
                onToggle={alternarModulo}
                selecionados={modulosSelecionados}
              />
            </fieldset>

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
            <Button type="submit" disabled={isSubmitting} loading={isSubmitting}>
              {isSubmitting ? 'Criando...' : 'Criar empresa'}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function Campo({ erro, id, label, className, ...props }) {
  const erroId = `${id}-error`;

  return (
    <div className="relative flex min-w-0 flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        aria-describedby={erro ? erroId : undefined}
        aria-invalid={Boolean(erro)}
        size="lg"
        className={className}
        id={id}
        required
        {...props}
      />
      <Surge gap={2} visivel={Boolean(erro)}>
        <FieldError id={erroId} message={erro} />
      </Surge>
    </div>
  );
}
