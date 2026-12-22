/**
 * @file Entrada da rota `/agenda/cadastro` (S3-A01): mesma regra da tela da agenda (módulo
 * contratado, flag e papel da equipe; sem eles leva ao painel) e carrega a tela sob demanda.
 */
import { lazy, Suspense } from 'react';
import { Navigate } from 'react-router-dom';

import { FormSkeleton } from '@/components/loading-skeletons';
import { useAuth } from '@/hooks/useAuth';

import { podeVerATelaDaAgenda } from '../lib/acesso-da-agenda';

const AgendaCadastroPage = lazy(() => import('./agenda-cadastro-page'));

export default function AgendaCadastroRoute() {
  const { user } = useAuth();

  if (!podeVerATelaDaAgenda(user)) {
    return <Navigate replace to="/dashboard" />;
  }

  return (
    <Suspense fallback={<FormSkeleton fields={4} label="Carregando o cadastro da agenda…" />}>
      <AgendaCadastroPage />
    </Suspense>
  );
}
