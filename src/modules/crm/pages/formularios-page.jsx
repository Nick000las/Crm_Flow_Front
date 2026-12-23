/**
 * @file Página dedicada de Formulários do CRM (`/crm/formularios`): gestão de formulários de
 * captação, versões publicadas e alertas sem precisar navegar até Configurações.
 */
import { PageHeader } from '@/components/page-header';
import { useRecarregarSessaoAoAbrir } from '@/hooks/use-recarregar-sessao';

import { SecaoFormularios } from '../components/config-formularios/secao-formularios';
import { RascunhoConfigProvider } from '../components/rascunho-config-provider';

/**
 * Página dedicada de Formulários do CRM (`/crm/formularios`, flag `crm.formularios`, gestão).
 */
export default function FormulariosPage() {
  useRecarregarSessaoAoAbrir('formularios');

  return (
    <div className="mx-auto w-full min-w-0 max-w-painel">
      <RascunhoConfigProvider>
        <PageHeader
          eyebrow="CRM"
          title="Formulários"
          description="Crie formulários para coletar dados dos leads."
        />
        <SecaoFormularios />
      </RascunhoConfigProvider>
    </div>
  );
}
