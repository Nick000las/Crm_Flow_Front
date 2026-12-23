/**
 * @file Textos anteriores de uma nota interna editada (S3-F08). A equipe que vê a conversa vê.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { useVersoesDaNota } from '../hooks/use-notas';
import { TEXTOS_NOTAS as T } from '../lib/notas-textos';

function Lista({ nota }) {
  const { data, isPending, error } = useVersoesDaNota(nota);
  const [veioDoCarregamento] = useState(isPending);

  if (error) {
    return <ApiErrorAlert error={error} title={T.erroVersoes} />;
  }

  if (isPending) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {T.carregandoVersoes}
      </p>
    );
  }

  return (
    <ol
      className={
        veioDoCarregamento
          ? 'flow-aparece grid max-h-[60dvh] gap-3 overflow-y-auto'
          : 'grid max-h-[60dvh] gap-3 overflow-y-auto'
      }
    >
      {data.map((versao) => (
        <li className="grid gap-1 rounded-lg border border-border p-3" key={versao.id}>
          <p className="text-sm wrap-anywhere whitespace-pre-wrap text-foreground">
            {versao.texto}
          </p>
          <p className="text-xs text-muted-foreground">
            {T.substituidaEm(new Date(versao.substituidaEm).toLocaleString('pt-BR'))}
          </p>
        </li>
      ))}
    </ol>
  );
}

/** @param {{ nota: import('../api/notas.api').NotaInterna }} props */
export function VersoesDaNota({ nota }) {
  const [aberto, setAberto] = useState(false);

  return (
    <>
      <Button onClick={() => setAberto(true)} size="xs" type="button" variant="ghost">
        {T.verVersoes}
      </Button>
      <Dialog onOpenChange={setAberto} open={aberto}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{T.versoesTitulo}</DialogTitle>
            <DialogDescription>{T.versoesDescricao}</DialogDescription>
          </DialogHeader>
          {aberto && <Lista nota={nota} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
