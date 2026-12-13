/**
 * @file Página "Exportar dados" (`/exportar`, M5): só para quem pode exportar
 * (`GET /crm/export/permissao`); quem não pode volta ao painel.
 */
import { Navigate } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';

import { ExportarDados } from '../components/exportacao/exportar-dados';
import { usePermissaoDeExportar } from '../hooks/use-exportacao';

export default function ExportarPage() {
  const permissao = usePermissaoDeExportar();

  if (permissao.isPending) {
    return <FormSkeleton label="Carregando exportação…" />;
  }

  if (permissao.error) {
    return <ApiErrorAlert error={permissao.error} title="Não foi possível abrir a exportação" />;
  }

  if (!permissao.podeExportar) {
    return <Navigate replace to="/dashboard" />;
  }

  return (
    <>
      <PageHeader
        description="Baixe pessoas, oportunidades e tarefas em planilha, com as colunas que você escolher."
        eyebrow="Dados"
        title="Exportar dados"
      />
      <ExportarDados />
    </>
  );
}
