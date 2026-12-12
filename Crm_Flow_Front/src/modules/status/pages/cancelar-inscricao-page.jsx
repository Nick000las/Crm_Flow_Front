/**
 * @file Cancelamento da inscrição por e-mail (`/status/cancelar?token=`): envia o token uma vez e
 * confirma. O back responde 200 sempre, sem dizer se o token existia.
 */
import { useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Alert } from '@/components/ui/alert';

import { cancelarInscricao } from '../api/status.api';
import { LayoutDoStatus } from '../components/layout-do-status';

export default function CancelarInscricaoPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const enviadoRef = useRef(false);
  const mutation = useMutation({ mutationFn: cancelarInscricao });
  const { mutate } = mutation;

  useEffect(() => {
    if (token && !enviadoRef.current) {
      enviadoRef.current = true;
      mutate(token);
    }
  }, [mutate, token]);

  return (
    <LayoutDoStatus>
      {!token ? (
        <p className="text-sm text-muted-foreground">
          Link de cancelamento incompleto. Use o link do e-mail que você recebeu.
        </p>
      ) : mutation.isError ? (
        <ApiErrorAlert error={mutation.error} title="Não foi possível cancelar a inscrição" />
      ) : mutation.isSuccess ? (
        <Alert icon={CheckCircle2} variant="success">
          <p className="text-sm">
            Inscrição cancelada. Você não vai mais receber avisos por e-mail.{' '}
            <Link className="font-medium underline underline-offset-4" to="/status">
              Ver o status
            </Link>
          </p>
        </Alert>
      ) : (
        <LoadingState label="Cancelando a inscrição…" />
      )}
    </LayoutDoStatus>
  );
}
