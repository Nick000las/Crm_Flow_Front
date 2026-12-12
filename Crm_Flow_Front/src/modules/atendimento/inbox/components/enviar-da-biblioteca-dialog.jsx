/**
 * @file Diálogo "Enviar da biblioteca" do compositor (S2-D01): a equipe escolhe um arquivo ativo
 * da biblioteca e manda nesta conversa. O envio é o normal (fila e janela de 24 h); o back recusa
 * fora da janela e arquivo arquivado.
 */
import { useState } from 'react';
import { FileText, Image, Music } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';

import { useArquivosEnviaveis, useEnviarDaBiblioteca } from '../../hooks/use-arquivos-enviaveis';
import { rotuloDoTipo } from '../../lib/arquivos-enviaveis';
import { TEXTOS_ARQUIVOS } from '../../lib/arquivos-enviaveis-textos';
import { formatarTamanho } from '../lib/anexo';

const T = TEXTOS_ARQUIVOS.compositor;
const ICONE = Object.freeze({ documento: FileText, imagem: Image, audio: Music });
const FALHOU = 'falhou';

/** @param {{ conversaId: string, onEnviado: (nome: string) => void }} props */
function ListaDaBiblioteca({ conversaId, onEnviado }) {
  const { data, isPending, error } = useArquivosEnviaveis();
  const envio = useEnviarDaBiblioteca(conversaId);
  const [enviandoId, setEnviandoId] = useState(null);
  const ativos = (data?.itens ?? []).filter((item) => item.estado === 'ativo');
  const naoSaiu = envio.data?.envioEstado === FALHOU;

  function enviar(item) {
    setEnviandoId(item.id);

    envio.mutate(item.id, {
      onSuccess: (resposta) => (resposta.envioEstado === FALHOU ? undefined : onEnviado(item.nome)),
    });
  }

  if (isPending && !error) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <Spinner aria-hidden="true" />
        {T.carregando}
      </p>
    );
  }

  if (error) {
    return <ApiErrorAlert error={error} />;
  }

  if (ativos.length === 0) {
    return (
      <EmptyState
        className="px-4 py-8"
        description={T.vazioDescricao}
        icon={FileText}
        title={T.vazioTitulo}
      />
    );
  }

  return (
    <div className="grid gap-3">
      {envio.error && <ApiErrorAlert error={envio.error} title={T.naoSaiu} />}
      {naoSaiu && <Alert variant="destructive">{envio.data.erroMotivo ?? T.naoSaiu}</Alert>}
      <ul className="grid max-h-80 divide-y divide-border overflow-y-auto rounded-lg border border-border">
        {ativos.map((item) => {
          const Icone = ICONE[item.tipo] ?? FileText;
          const enviando = envio.isPending && enviandoId === item.id;

          return (
            <li className="flex items-start gap-3 px-3 py-2.5" key={item.id}>
              <Icone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium break-words text-foreground">{item.nome}</p>
                <p className="text-xs break-words text-muted-foreground">{item.quandoEnviar}</p>
                <p className="text-2xs text-muted-foreground">
                  {rotuloDoTipo(item.tipo)} · {formatarTamanho(item.tamanhoBytes)}
                </p>
              </div>
              <Button
                aria-label={T.enviarArquivo(item.nome)}
                disabled={envio.isPending && !enviando}
                loading={enviando}
                loadingText={TEXTOS_ARQUIVOS.enviando}
                onClick={() => enviar(item)}
                size="sm"
                type="button"
              >
                {T.enviar}
              </Button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * @param {{
 *   conversaId: string,
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   onEnviado?: (nome: string) => void,
 * }} props
 */
export function EnviarDaBibliotecaDialog({ conversaId, open, onOpenChange, onEnviado }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{T.titulo}</DialogTitle>
          <DialogDescription>{T.descricao}</DialogDescription>
        </DialogHeader>
        {open && (
          <ListaDaBiblioteca
            conversaId={conversaId}
            onEnviado={(nome) => {
              onOpenChange(false);
              onEnviado?.(nome);
            }}
          />
        )}
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" />}>{T.fechar}</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
