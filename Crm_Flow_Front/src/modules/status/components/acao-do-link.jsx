/**
 * @file Página aberta por um link de e-mail (M6: página de status e lembretes de tarefa): lê `?token=`, faz o POST uma
 * vez só (StrictMode monta o efeito duas vezes) e entrega o resultado para a página decidir o texto.
 */
import { useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';

import { LayoutDoStatus } from './layout-do-status';

/**
 * @param {{
 *   enviar: (token: string) => Promise<unknown>,
 *   carregando: string,
 *   tituloDoErro: string,
 *   children: (dados: unknown) => import('react').ReactNode,
 *   layout?: import('react').ComponentType<{ children: import('react').ReactNode }>,
 * }} props `children` recebe a resposta do back; `layout` = a moldura (padrão: a da página de
 *   status; o descadastro dos lembretes de tarefa usa outra)
 */
export function AcaoDoLink({
  enviar,
  carregando,
  tituloDoErro,
  children,
  layout: Layout = LayoutDoStatus,
}) {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const enviadoRef = useRef(false);
  const mutation = useMutation({ mutationFn: enviar });
  const { mutate } = mutation;

  useEffect(() => {
    if (token && !enviadoRef.current) {
      enviadoRef.current = true;
      mutate(token);
    }
  }, [mutate, token]);

  return (
    <Layout>
      {!token ? (
        <p className="text-sm text-muted-foreground">
          Link incompleto. Use o link do e-mail que você recebeu.
        </p>
      ) : mutation.isError ? (
        <ApiErrorAlert error={mutation.error} title={tituloDoErro} />
      ) : mutation.isSuccess ? (
        children(mutation.data)
      ) : (
        <LoadingState label={carregando} />
      )}
    </Layout>
  );
}
