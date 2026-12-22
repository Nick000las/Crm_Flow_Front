/**
 * @file Entrada da rota `/agenda/lista-de-espera` (S3-B02): mesma regra da tela da agenda (módulo
 * contratado, flag e papel da equipe; sem eles leva ao painel) e carrega a tela sob demanda.
 */
import { lazy, Suspense } from 'react';
import { Navigate } from 'react-router-dom';

import { TableSkeleton } from '@/components/loading-skeletons';
import { useAuth } from '@/hooks/useAuth';

import { podeVerATelaDaAgenda } from '../lib/acesso-da-agenda';

const ListaDeEsperaPage = lazy(() => import('./lista-de-espera-page'));

export default function ListaDeEsperaRoute() {
  const { user } = useAuth();

  if (!podeVerATelaDaAgenda(user)) {
    return <Navigate replace to="/dashboard" />;
  }

  return (
    <Suspense fallback={<TableSkeleton columns={2} rows={4} />}>
      <ListaDeEsperaPage />
    </Suspense>
  );
}
