# Exemplo canônico: Página autenticada com skeleton, erro e tutorial

Template base para páginas em `src/modules/<modulo>/pages/`.

```jsx
/**
 * @file Organiza a tela de exemplo do módulo e coordena consultas, estados e ações do usuário.
 */
import { useState } from 'react';
import { FolderOpen, Plus } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, TableSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Button } from '@/components/ui/button';
import { isAccessError } from '@/services/api';

const ERROR_ID = 'modulo-exemplo-erro';

export default function ExemploPage() {
  const [notice, setNotice] = useState('');
  const { data, isPending, error } = useExemploLista();

  if (isAccessError(error)) {
    return (
      <>
        <PageHeader eyebrow="Módulo" title="Exemplo" description="Resumo claro da área." />
        <AcessoIndisponivel error={error} />
      </>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Módulo"
        title="Exemplo"
        description="Resumo claro da finalidade desta tela."
        actions={
          <Button
            type="button"
            data-tour="exemplo-novo"
            onClick={() => setNotice('Ação executada.')}
          >
            <Plus className="size-4" aria-hidden="true" />
            Novo item
          </Button>
        }
      />

      <StatusToast message={notice} onDismiss={() => setNotice('')} />

      <AsyncContent
        loading={isPending}
        skeleton={<TableSkeleton rows={6} columns={4} label="Carregando itens…" />}
      >
        {error ? (
          <ApiErrorAlert error={error} id={ERROR_ID} />
        ) : data.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title="Nenhum item cadastrado"
            description="Crie o primeiro item para começar."
          />
        ) : (
          <section data-tour="exemplo-lista">{/* Tabela ou cards */}</section>
        )}
      </AsyncContent>
    </div>
  );
}
```
