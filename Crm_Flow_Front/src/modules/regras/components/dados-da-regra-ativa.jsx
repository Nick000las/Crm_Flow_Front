/**
 * @file Lê os dados da versão que está valendo: a lista de regras não os traz (`rascunho: null`).
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { ApiError } from '@/services/api-error';

import { useVersoes } from '../hooks/use-regras';

const VERSAO_SUMIU = new ApiError(
  'A versão que está valendo não foi encontrada. Recarregue a página.',
);

/** @param {{ regra: { id: string, versaoAtiva: number }, children: (dados: any) => import('react').ReactNode }} props */
export function DadosDaRegraAtiva({ regra, children }) {
  const versoes = useVersoes(regra.id);
  const ativa = versoes.data?.find(({ versao }) => versao === regra.versaoAtiva);

  if (ativa) {
    return children(ativa.dados);
  }

  if (versoes.isFetching) {
    return <LoadingState inline label="Carregando a regra…" />;
  }

  return (
    <ApiErrorAlert error={versoes.error ?? VERSAO_SUMIU} title="Não foi possível abrir a regra" />
  );
}
