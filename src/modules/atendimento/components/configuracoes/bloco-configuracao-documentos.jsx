/**
 * @file Bloco "Documentos e páginas" da Base de conhecimento (S2-C02, S2-C05 e S3-F07): envio de
 * arquivo, importação de página do site, histórico de mudanças e uma lista só, com o tipo de cada
 * item. Só DONO com `atendimento.ia`.
 */
import { useState } from 'react';
import { FileText } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, LinhasSkeleton } from '@/components/loading-skeletons';
import { ListaQueAbre, VazioOuLista } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Card } from '@/components/ui/card';

import { useDocumentosDaBase } from '../../hooks/use-configuracao-documentos';
import { useExcluirPagina } from '../../hooks/use-paginas-importadas';
import { TEXTOS_CONFIGURACAO_DOCUMENTO as T } from '../../lib/configuracao-documentos';
import { paginasImportadas, quantidadeDePaginas } from '../../lib/paginas-importadas';
import { TEXTOS_PAGINAS as TP } from '../../lib/paginas-importadas-textos';
import { FormularioEnviarDocumento } from './formulario-enviar-documento';
import { FormularioImportarPagina } from './formulario-importar-pagina';
import { HistoricoDosDocumentos } from './historico-dos-documentos';
import { LinhaConfiguracaoDocumento } from './linha-configuracao-documento';

/** @param {{ onAviso: (texto: string) => void }} props */
export function BlocoConfiguracaoDocumentos({ onAviso }) {
  const { data, isPending, error } = useDocumentosDaBase();
  const documentos = data?.itens ?? [];
  const [excluindo, setExcluindo] = useState(null);
  const excluir = useExcluirPagina();
  const maximo = data?.limites.paginasImportadas ?? 0;
  const paginas = quantidadeDePaginas(paginasImportadas(documentos));
  const noLimite = Boolean(data) && paginas >= maximo;

  async function confirmarExclusao() {
    await excluir.mutateAsync(excluindo.id);
    onAviso(TP.excluida);
  }

  return (
    <Card as="section" aria-label={T.titulo} className="overflow-hidden p-0" layout="plain">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="grid min-w-0 flex-1 basis-64 gap-0.5">
          <h3 className="text-sm font-semibold text-foreground">{T.titulo}</h3>
          <p className="text-xs text-muted-foreground">{T.descricao}</p>
        </div>
        <HistoricoDosDocumentos />
      </div>

      <FormularioEnviarDocumento maximoBytes={data?.limites.tamanhoMaximoBytes} onAviso={onAviso} />
      <FormularioImportarPagina noLimite={noLimite} onAviso={onAviso} />
      <Recolhivel aberto={noLimite}>
        <p className="border-b border-border bg-surface/60 px-5 py-2 text-xs text-muted-foreground">
          {TP.limiteDePaginas(maximo)}
        </p>
      </Recolhivel>

      {error ? (
        <div className="px-5 py-4">
          <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />
        </div>
      ) : (
        <AsyncContent
          loading={isPending}
          skeleton={
            <LinhasSkeleton
              controles={['size-8']}
              label={T.carregando}
              linha="px-5 py-3.5"
              linhas={2}
            />
          }
        >
          <VazioOuLista
            vazio={documentos.length === 0}
            aviso={
              <EmptyState
                className="rounded-none border-0 bg-transparent px-5 py-10"
                description={T.vazioDescricao}
                icon={FileText}
                title={T.vazioTitulo}
              />
            }
          >
            <ListaQueAbre
              className="divide-y divide-border"
              ordem={documentos.map((documento) => documento.id)}
            >
              {documentos.map((documento) => (
                <LinhaConfiguracaoDocumento
                  documento={documento}
                  key={documento.id}
                  onAviso={onAviso}
                  onExcluir={setExcluindo}
                />
              ))}
            </ListaQueAbre>
          </VazioOuLista>
        </AsyncContent>
      )}

      <ModalPresence>
        {excluindo && (
          <ConfirmationDialog
            cancelLabel={TP.cancelar}
            confirmLabel={TP.confirmarExclusaoAcao}
            description={TP.confirmarExclusaoDescricao(excluindo.nome)}
            onClose={() => setExcluindo(null)}
            onConfirm={confirmarExclusao}
            pendingLabel={TP.excluindo}
            title={TP.confirmarExclusaoTitulo}
          />
        )}
      </ModalPresence>
    </Card>
  );
}
