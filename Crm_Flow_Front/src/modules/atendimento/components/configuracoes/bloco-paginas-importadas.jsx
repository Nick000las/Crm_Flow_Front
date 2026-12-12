/**
 * @file Bloco "Páginas do site" da Base de conhecimento (S2-C02): importar uma página por URL,
 * acompanhar o processamento, reimportar e excluir. Só DONO com a flag `atendimento.ia`.
 */
import { useState } from 'react';
import { Globe } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, TableSkeleton } from '@/components/loading-skeletons';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Card } from '@/components/ui/card';

import { useExcluirPagina, usePaginasImportadas } from '../../hooks/use-paginas-importadas';
import { quantidadeDePaginas } from '../../lib/paginas-importadas';
import { TEXTOS_PAGINAS as T } from '../../lib/paginas-importadas-textos';
import { FormularioImportarPagina } from './formulario-importar-pagina';
import { LinhaDaPagina } from './linha-da-pagina';

/** @param {{ onAviso: (texto: string) => void }} props */
export function BlocoPaginasImportadas({ onAviso }) {
  const { data, isPending, error } = usePaginasImportadas();
  const [excluindo, setExcluindo] = useState(null);
  const excluir = useExcluirPagina();
  const paginas = data?.paginas ?? [];
  const maximo = data?.limites.paginasImportadas ?? 0;
  const noLimite = Boolean(data) && quantidadeDePaginas(paginas) >= maximo;

  async function confirmarExclusao() {
    await excluir.mutateAsync(excluindo.id);
    onAviso(T.excluida);
  }

  return (
    <Card as="section" aria-label={T.titulo} className="overflow-hidden p-0" layout="plain">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="grid min-w-0 gap-0.5">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground">{T.titulo}</h3>
            {data && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {T.contador(quantidadeDePaginas(paginas), maximo)}
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground">{T.descricao}</p>
        </div>
      </div>

      <FormularioImportarPagina noLimite={noLimite} onAviso={onAviso} />

      {noLimite && (
        <p className="border-b border-border bg-surface/60 px-5 py-2 text-xs text-muted-foreground">
          {T.limiteDePaginas(maximo)}
        </p>
      )}

      {error ? (
        <div className="px-5 py-4">
          <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />
        </div>
      ) : (
        <AsyncContent
          loading={isPending}
          skeleton={<TableSkeleton columns={2} label={T.carregando} rows={2} />}
        >
          {paginas.length === 0 ? (
            <EmptyState
              className="rounded-none border-0 bg-transparent px-5 py-10"
              description={T.vazioDescricao}
              icon={Globe}
              title={T.vazioTitulo}
            />
          ) : (
            <ul className="divide-y divide-border">
              {paginas.map((pagina) => (
                <LinhaDaPagina
                  key={pagina.id}
                  onAviso={onAviso}
                  onExcluir={setExcluindo}
                  pagina={pagina}
                />
              ))}
            </ul>
          )}
        </AsyncContent>
      )}

      <ModalPresence>
        {excluindo && (
          <ConfirmationDialog
            cancelLabel={T.cancelar}
            confirmLabel={T.confirmarExclusaoAcao}
            description={T.confirmarExclusaoDescricao(excluindo.nome)}
            onClose={() => setExcluindo(null)}
            onConfirm={confirmarExclusao}
            pendingLabel={T.excluindo}
            title={T.confirmarExclusaoTitulo}
          />
        )}
      </ModalPresence>
    </Card>
  );
}
