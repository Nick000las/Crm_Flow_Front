/**
 * @file Log de acessos da plataforma (`/admin/acessos`, M4): logins, falhas, verificações,
 * renovações e saídas de todos os tenants e do painel, com IP e dispositivo. Só o MASTER vê.
 */
import { PageHeader } from '@/components/page-header';
import { useAdminAuth } from '@/hooks/use-admin-auth';

import { TabelaDeAcessos } from '../components/tabela-de-acessos';

export default function AcessosPage() {
  const { authApi } = useAdminAuth();

  return (
    <>
      <PageHeader
        description="Guardado por 6 meses. O e-mail digitado num login que falhou nunca é gravado, nem senha nem código."
        title="Log de acessos"
      />
      <TabelaDeAcessos adminApi={authApi} />
    </>
  );
}
