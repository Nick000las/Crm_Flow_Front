/**
 * @file Lê uma versão de documento legal (`GET path`) e mostra o texto em Markdown sanitizado.
 * Serve ao tenant (`/legal/documentos/:id`) e ao MASTER (`/admin/documentos-legais/:id`).
 */
import { useEffect, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { MarkdownSeguro } from '@/components/markdown-seguro';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatarDataLegal, rotuloDoDocumento } from '@/lib/legal';
import { isAbortError, toApiError } from '@/services/api-error';

/**
 * @param {{
 *   api: { get(path: string, options?: object): Promise<unknown> },
 *   path: string | null,
 *   rotulo?: string,
 *   onClose: () => void,
 * }} props `path` nulo = fechado; `rotulo` é o título enquanto carrega
 */
export function DocumentoLegalDialog({ api, path, rotulo, onClose }) {
  const [estado, setEstado] = useState({ path: null, documento: null, erro: null });

  useEffect(() => {
    if (!path) {
      return undefined;
    }

    const controller = new AbortController();

    api
      .get(path, { signal: controller.signal })
      .then((documento) => {
        if (!controller.signal.aborted) {
          setEstado({ path, documento, erro: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted && !isAbortError(error)) {
          setEstado({ path, documento: null, erro: toApiError(error) });
        }
      });

    return () => controller.abort();
  }, [api, path]);

  const atual = estado.path === path ? estado : { documento: null, erro: null };
  const { documento, erro } = atual;
  const carregando = Boolean(path) && !documento && !erro;
  const titulo = documento
    ? `${rotuloDoDocumento(documento.tipo)} · versão ${documento.versao}`
    : (rotulo ?? 'Documento');

  return (
    <Dialog onOpenChange={(aberto) => !aberto && onClose()} open={Boolean(path)}>
      <DialogContent className="flex max-h-[85vh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>
            {documento ? `Vale a partir de ${formatarDataLegal(documento.vigenteDesde)}.` : ' '}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          {carregando && <LoadingState label="Carregando documento…" />}
          {erro && <ApiErrorAlert error={erro} title="Não foi possível abrir o documento" />}
          {documento && <MarkdownSeguro>{documento.conteudo}</MarkdownSeguro>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
