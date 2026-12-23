/**
 * @file Erro de uma gravação das Configurações: o texto do campo que o back recusou ou, sem campo, o
 * alerta com a mensagem geral.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';

/** @param {{ erro: import('@/services/api-error').ApiError | null }} props */
export function ErroDeGravacao({ erro }) {
  const erroDoCampo = Object.values(erro?.fields ?? {}).flat()[0];

  if (!erro) {
    return null;
  }

  return (
    <div className="px-5 pb-4">
      {erroDoCampo ? <FieldError message={erroDoCampo} /> : <ApiErrorAlert error={erro} />}
    </div>
  );
}
