/**
 * @file Aba "Guia" do tenant no painel: o guia de configuração do DONO (M3) só para leitura, com
 * estado, peso efetivo de cada item e a conclusão, quando houver.
 */
import { EyeOff } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ChecklistDoGuia } from '@/components/checklist-do-guia';
import { FormSkeleton } from '@/components/loading-skeletons';
import { Alert } from '@/components/ui/alert';

import { useOnboardingAdmin } from '../hooks/use-onboarding-admin';

/** @param {{ adminApi: { get: Function }, tenantId: string }} props */
export function TenantGuiaTab({ adminApi, tenantId }) {
  const { dados, carregando, erro } = useOnboardingAdmin(adminApi, tenantId);

  if (carregando) {
    return <FormSkeleton fields={6} label="Carregando o guia…" />;
  }

  if (erro || !dados) {
    return <ApiErrorAlert error={erro} id="admin-tenant-guia-erro" />;
  }

  return (
    <div className="grid max-w-3xl gap-4">
      {dados.oculto && (
        <Alert icon={EyeOff}>
          <p className="text-sm">O DONO dispensou o guia; ele não aparece mais na conta.</p>
        </Alert>
      )}
      <ChecklistDoGuia guia={dados} />
    </div>
  );
}
