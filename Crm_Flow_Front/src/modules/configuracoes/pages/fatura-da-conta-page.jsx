/**
 * @file Uma fatura da própria empresa (`/configuracoes/faturas/:faturaId`, M9.5), só para o DONO.
 */
import { useQuery } from '@tanstack/react-query';
import { Navigate, useParams } from 'react-router-dom';

import { useAuth } from '@/hooks/useAuth';
import { PaginaDaFatura } from '@/modules/assinaturas/components/fatura';

import { podeVerPagamentosDaConta } from '../lib/pagamentos-da-conta';

const MINHA_CONTA = '/configuracoes';

export default function FaturaDaContaPage() {
  const { faturaId } = useParams();
  const { authApi, user } = useAuth();
  const podeVer = podeVerPagamentosDaConta(user);
  const consulta = useQuery({
    queryKey: ['conta', 'faturas', faturaId],
    queryFn: ({ signal }) =>
      authApi.get(`/conta/faturas/${encodeURIComponent(faturaId)}`, { signal }),
    enabled: podeVer,
  });

  return podeVer ? (
    <PaginaDaFatura
      consulta={consulta}
      paraPagar
      trilha={[{ label: 'Minha conta', to: MINHA_CONTA }]}
    />
  ) : (
    <Navigate replace to={MINHA_CONTA} />
  );
}
