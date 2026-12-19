/**
 * @file Inscrição por e-mail na página de status, com confirmação dupla (M6): o back responde 202
 * (não revela se o e-mail já estava inscrito) e manda o e-mail de confirmação. 503
 * `EMAIL_UNAVAILABLE` tem texto próprio; 429 mostra a mensagem do back.
 */
import { useId, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { BellRing, CheckCircle2 } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ApiError, toApiError } from '@/services/api-error';

import { inscrever } from '../api/status.api';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** 503 sem a chave dos links: o back não consegue mandar a confirmação. */
function erroDaInscricao(error) {
  const apiError = toApiError(error);

  return apiError.code === 'EMAIL_UNAVAILABLE'
    ? new ApiError('A inscrição está indisponível no momento. Tente mais tarde.', {
        status: apiError.status,
        code: apiError.code,
      })
    : apiError;
}

export function InscricaoStatus() {
  const id = useId();
  const [email, setEmail] = useState('');
  const [erro, setErro] = useState(null);
  const mutation = useMutation({ mutationFn: inscrever });

  function enviar(event) {
    event.preventDefault();

    if (!EMAIL.test(email.trim())) {
      setErro('Informe um e-mail válido.');
      document.getElementById(id)?.focus();

      return;
    }

    mutation.mutate(email.trim());
  }

  if (mutation.isSuccess) {
    return (
      <Alert icon={CheckCircle2} variant="success">
        <p className="text-sm">
          Enviamos um e-mail para confirmar a inscrição. Os avisos começam depois da confirmação.
        </p>
      </Alert>
    );
  }

  return (
    <section
      aria-labelledby={`${id}-titulo`}
      className="grid gap-3 rounded-xl border border-border bg-card p-4"
    >
      <h2 className="flex items-center gap-2 text-sm font-semibold" id={`${id}-titulo`}>
        <BellRing aria-hidden="true" className="size-4 text-primary" />
        Receber avisos por e-mail
      </h2>
      {mutation.isError && (
        <ApiErrorAlert
          error={erroDaInscricao(mutation.error)}
          title="Não foi possível fazer a inscrição"
        />
      )}
      <Form className="flex flex-wrap items-start gap-2" noValidate onSubmit={enviar}>
        <div className="grid min-w-60 flex-1 gap-1">
          <Label className="sr-only" htmlFor={id}>
            E-mail
          </Label>
          <Input
            aria-describedby={erro ? `${id}-erro` : undefined}
            aria-invalid={erro ? true : undefined}
            autoComplete="email"
            id={id}
            onChange={(event) => {
              setEmail(event.target.value);
              setErro(null);
            }}
            placeholder="voce@empresa.com.br"
            type="email"
            value={email}
          />
          <FieldError id={`${id}-erro`} message={erro} />
        </div>
        <Button disabled={mutation.isPending} type="submit">
          {mutation.isPending ? 'Inscrevendo…' : 'Inscrever'}
        </Button>
      </Form>
    </section>
  );
}
