/**
 * @file Página pública de um incidente ou manutenção (`/status/incidentes/:id`): dados e linha do
 * tempo completa, com volta para a página de status.
 */
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import { CartaoDeIncidente } from '../components/cartao-de-incidente';
import { LayoutDoStatus } from '../components/layout-do-status';
import { useIncidente } from '../hooks/use-status';

export default function IncidentePage() {
  const { incidenteId } = useParams();
  const incidente = useIncidente(incidenteId);

  return (
    <LayoutDoStatus>
      <div>
        <Link
          className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'gap-1.5')}
          to="/status"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Voltar ao status
        </Link>
      </div>
      {incidente.isPending ? (
        <Skeleton className="h-48 rounded-xl" />
      ) : incidente.isError ? (
        <ApiErrorAlert error={incidente.error} title="Incidente não encontrado" />
      ) : (
        <CartaoDeIncidente incidente={incidente.data} />
      )}
    </LayoutDoStatus>
  );
}
