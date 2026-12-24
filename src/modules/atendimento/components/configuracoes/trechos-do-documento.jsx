/**
 * @file Validade por trecho de um documento (S3-F07), com o aviso de que reprocessar recria os
 * trechos e perde essas datas.
 */
import { useId } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent, LinhasSkeleton } from '@/components/loading-skeletons';
import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useAtualizarValidadeDoTrecho, useTrechosDoDocumento } from '../../hooks/use-documentos';
import { TEXTOS_DOCUMENTOS as T } from '../../lib/documentos-da-base';

function LinhaDoTrecho({ documentoId, trecho, onAviso }) {
  const id = useId();
  const gravar = useAtualizarValidadeDoTrecho();

  async function salvar(validoAte) {
    try {
      await gravar.mutateAsync({ documentoId, trechoId: trecho.id, validoAte: validoAte || null });
      onAviso(T.salvo);
    } catch {
      // O erro aparece no alerta do trecho (`gravar.error`).
    }
  }

  return (
    <li className="grid gap-2 py-3" data-trecho={trecho.id}>
      <p className="text-xs font-medium text-foreground">
        {T.trecho(trecho.posicao, trecho.pagina)}
      </p>
      <TextoCortado
        as="p"
        className="line-clamp-3 text-sm break-words whitespace-pre-line text-muted-foreground"
      >
        {trecho.texto}
      </TextoCortado>
      <div className="flex flex-wrap items-center gap-2">
        <Label htmlFor={id}>{T.validadeDoTrecho(trecho.posicao)}</Label>
        <Input
          className="w-auto"
          disabled={gravar.isPending}
          id={id}
          onChange={(evento) => salvar(evento.target.value)}
          type="date"
          value={trecho.validoAte ?? ''}
        />
        <Presenca visivel={Boolean(trecho.validoAte)} deslocar={false}>
          <Button
            disabled={gravar.isPending}
            onClick={() => salvar(null)}
            size="sm"
            type="button"
            variant="ghost"
          >
            {T.limpar}
          </Button>
        </Presenca>
      </div>
      <Recolhivel aberto={trecho.situacao === 'vencido'}>
        <p className="text-xs font-medium text-destructive">{T.trechoVencido}</p>
      </Recolhivel>
      <Recolhivel aberto={!trecho.validoAte}>
        <p className="text-xs text-muted-foreground">{T.semValidade}</p>
      </Recolhivel>
      {gravar.error && <ApiErrorAlert error={gravar.error} title={T.erroTrecho} />}
    </li>
  );
}

/** @param {{ documentoId: string, onAviso: (texto: string) => void }} props */
export function TrechosDoDocumento({ documentoId, onAviso }) {
  const { data, isPending, error } = useTrechosDoDocumento(documentoId);

  return (
    <div className="grid gap-2 rounded-lg border border-border bg-surface/60 p-3">
      <Alert variant="warning">{T.avisoReprocessar}</Alert>
      {error ? (
        <ApiErrorAlert error={error} title={T.erroTrechos} />
      ) : (
        <AsyncContent
          loading={isPending}
          skeleton={
            <LinhasSkeleton
              label={T.carregandoTrechos}
              linha="py-3"
              linhas={2}
              textos={['h-3 w-20', 'h-15 w-full', 'h-8 w-48']}
            />
          }
        >
          <ul className="max-h-96 divide-y divide-border overflow-y-auto">
            {(data ?? []).map((trecho) => (
              <LinhaDoTrecho
                documentoId={documentoId}
                key={trecho.id}
                onAviso={onAviso}
                trecho={trecho}
              />
            ))}
          </ul>
        </AsyncContent>
      )}
    </div>
  );
}
