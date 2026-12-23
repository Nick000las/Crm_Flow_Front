/**
 * @file Métricas das assinaturas no painel do MASTER (`/admin/metricas`, M9.7), só leitura: a mesma tela
 * e a mesma resposta do módulo. O 404 diz que o módulo está desligado na plataforma.
 */
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { PainelDeMetricas } from '@/modules/assinaturas/components/metricas/painel-de-metricas';
import { MESES_DAS_METRICAS } from '@/modules/assinaturas/lib/metricas';

import { useAdminRecurso } from '../hooks/use-admin-lista';

const NAO_ENCONTRADO = 404;

export default function MetricasAdminPage() {
  const { authApi } = useAdminAuth();
  const consulta = useAdminRecurso(authApi, `/admin/metricas?meses=${MESES_DAS_METRICAS}`);

  return (
    <PainelDeMetricas consulta={consulta} desligado={consulta.erro?.status === NAO_ENCONTRADO} />
  );
}
