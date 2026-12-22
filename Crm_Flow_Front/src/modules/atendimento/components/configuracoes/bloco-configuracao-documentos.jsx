/**
 * @file Bloco "Validade e categoria" da Base de conhecimento (S2-C05 e S3-F07): envio de documento,
 * histórico de mudanças e, para cada documento (arquivo ou página), até quando vale, se está
 * arquivado, em que categoria entra e a validade por trecho. Só DONO com `atendimento.ia`.
 */
import { CalendarClock } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent, TableSkeleton } from '@/components/loading-skeletons';
import { Card } from '@/components/ui/card';

import { useDocumentosDaBase } from '../../hooks/use-configuracao-documentos';
import { TEXTOS_CONFIGURACAO_DOCUMENTO as T } from '../../lib/configuracao-documentos';
import { FormularioEnviarDocumento } from './formulario-enviar-documento';
import { HistoricoDosDocumentos } from './historico-dos-documentos';
import { LinhaConfiguracaoDocumento } from './linha-configuracao-documento';

/** @param {{ onAviso: (texto: string) => void }} props */
export function BlocoConfiguracaoDocumentos({ onAviso }) {
  const { data, isPending, error } = useDocumentosDaBase();
  const documentos = data?.itens ?? [];

  return (
    <Card as="section" aria-label={T.titulo} className="overflow-hidden p-0" layout="plain">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
        <div className="grid min-w-0 gap-0.5">
          <h3 className="text-sm font-semibold text-foreground">{T.titulo}</h3>
          <p className="text-xs text-muted-foreground">{T.descricao}</p>
        </div>
        <HistoricoDosDocumentos />
      </div>

      <FormularioEnviarDocumento maximoBytes={data?.limites.tamanhoMaximoBytes} onAviso={onAviso} />

      {error ? (
        <div className="px-5 py-4">
          <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />
        </div>
      ) : (
        <AsyncContent
          loading={isPending}
          skeleton={<TableSkeleton columns={2} label={T.carregando} rows={2} />}
        >
          {documentos.length === 0 ? (
            <EmptyState
              className="rounded-none border-0 bg-transparent px-5 py-10"
              description={T.vazioDescricao}
              icon={CalendarClock}
              title={T.vazioTitulo}
            />
          ) : (
            <ul className="divide-y divide-border">
              {documentos.map((documento) => (
                <LinhaConfiguracaoDocumento
                  documento={documento}
                  key={documento.id}
                  onAviso={onAviso}
                />
              ))}
            </ul>
          )}
        </AsyncContent>
      )}
    </Card>
  );
}
