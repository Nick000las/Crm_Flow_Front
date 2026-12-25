/**
 * @file `POST /admin/tenants` — provisiona o tenant e a conta do responsável numa tacada só. O
 * Zod do servidor é quem valida; o formulário apenas espelha as mensagens de campo que
 * voltarem.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { DialogoComRascunho } from '@/components/dialogo-com-rascunho';
import { Button } from '@/components/ui/button';
import {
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
import { useRascunhoDoDialogo } from '@/hooks/use-rascunho-do-dialogo';
import { getFieldError, isAbortError, toApiError } from '@/services/api';

import { useContractableModules } from '../hooks/use-contractable-modules';
import { modulosDaEmpresa } from '../lib/modulos';
import { ModulesCheckboxGroup } from './modules-checkbox-group';

const SUBMIT_ERROR_ID = 'create-tenant-submit-error';

const RESPONSAVEL_VAZIO = Object.freeze({ nome: '', email: '' });

/** Dentro do conteúdo do diálogo: monta a cada abertura, com os campos já limpos. */
function RascunhoDoTenant({ valores, salvando }) {
  useRascunhoDoDialogo(valores, salvando);

  return null;
}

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
  const [responsavel, setResponsavel] = useState(RESPONSAVEL_VAZIO);
  const [modulosSelecionados, setModulosSelecionados] = useState([]);
  const { modulos, carregando: loadingModules, erro: erroModulos } = useContractableModules();

  function limparCampos() {
    setSubmitError(null);
    setNome('');
    setSubdomain('');
    setSubdomainEditado(false);
    setResponsavel(RESPONSAVEL_VAZIO);
    setModulosSelecionados([]);
  }

  function fechar() {
    limparCampos();
    onOpenChange(false);
  }

  function alterarResponsavel(parcial) {
    setResponsavel((atual) => ({ ...atual, ...parcial }));
    setSubmitError(null);
  }

  function alternarModulo(moduleKey, marcado) {
    setSubmitError(null);

    setModulosSelecionados((atual) =>
      marcado ? [...atual, moduleKey] : atual.filter((chave) => chave !== moduleKey),
    );
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      const created = await adminApi.post('/admin/tenants', {
        nome: nome.trim(),
        subdomain: subdomain.trim(),
        owner: {
          nome: responsavel.nome.trim(),
          email: responsavel.email.trim(),
        },
        modulosContratados: modulosDaEmpresa(modulosSelecionados, subdomain.trim()),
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
    <DialogoComRascunho onClose={fechar} open={open}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!isSubmitting}>
        <RascunhoDoTenant
          salvando={isSubmitting}
          valores={{ nome, subdomain, responsavel, modulosSelecionados }}
        />
        <Form noValidate onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Novo tenant</DialogTitle>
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
                onChange={(event) => alterarResponsavel({ nome: event.target.value })}
                placeholder="Maria Souza"
                value={responsavel.nome}
              />

              <Campo
                disabled={isSubmitting}
                erro={getFieldError(submitError, 'owner.email')}
                id="tenant-owner-email"
                label="E-mail"
                name="ownerEmail"
                onChange={(event) => alterarResponsavel({ email: event.target.value })}
                placeholder="maria@acme.com"
                value={responsavel.email}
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
                modulos={modulosDaEmpresa(modulos, subdomain.trim())}
                onToggle={alternarModulo}
                selecionados={modulosSelecionados}
              />
            </fieldset>

            <ApiErrorAlert error={submitError} id={SUBMIT_ERROR_ID} />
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
              {isSubmitting ? 'Criando...' : 'Criar tenant'}
            </Button>
          </DialogFooter>
        </Form>
      </DialogContent>
    </DialogoComRascunho>
  );
}

function Campo({ erro, id, label, className, ...props }) {
  const erroId = `${id}-error`;

  return (
    <div className="grid gap-2">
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
      {erro && (
        <p className="text-sm text-destructive" id={erroId}>
          {erro}
        </p>
      )}
    </div>
  );
}
