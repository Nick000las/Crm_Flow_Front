/**
 * @file Trilha do que o suporte fez num acesso (M4): método, rota com os ids, status e horário,
 * paginada. Serve ao DONO (`/impersonacoes/:id/acoes`) e ao MASTER (`/admin/impersonacoes/...`).
 */
import { useEffect, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { descreverRotaDaAcao, rotuloDoModo } from '@/lib/impersonacao';
import { formatarMomento } from '@/lib/status-plataforma';
import { cn } from '@/lib/utils';
import { isAbortError, toApiError } from '@/services/api-error';

const TAMANHO = 100;

/**
 * @param {{
 *   api: { get(path: string, options?: object): Promise<any> },
 *   path: string | null,
 *   onClose: () => void,
 * }} props `path` nulo = fechado; sem query (a página entra aqui)
 */
export function TrilhaDoSuporteDialog({ api, path, onClose }) {
  const [pagina, setPagina] = useState(1);
  const [estado, setEstado] = useState({ chave: null, dados: null, erro: null });
  const chave = path ? `${path}?pagina=${pagina}&tamanho=${TAMANHO}` : null;

  useEffect(() => {
    if (!chave) {
      return undefined;
    }

    const controller = new AbortController();

    api
      .get(chave, { signal: controller.signal })
      .then((dados) => {
        if (!controller.signal.aborted) {
          setEstado({ chave, dados, erro: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted && !isAbortError(error)) {
          setEstado({ chave, dados: null, erro: toApiError(error) });
        }
      });

    return () => controller.abort();
  }, [api, chave]);

  const atual = estado.chave === chave ? estado : { dados: null, erro: null };
  const { dados, erro } = atual;
  const itens = Array.isArray(dados?.itens) ? dados.itens : [];
  const total = Number(dados?.total) || 0;
  const paginas = Math.max(1, Math.ceil(total / TAMANHO));
  const pedido = dados?.impersonacao;

  return (
    <Dialog
      onOpenChange={(aberto) => {
        if (!aberto) {
          setPagina(1);
          onClose();
        }
      }}
      open={Boolean(path)}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>O que o suporte fez</DialogTitle>
          <DialogDescription>
            {pedido
              ? `Quem agiu: ${pedido.solicitante?.email ?? 'suporte da Matiz'} · modo ${rotuloDoModo(pedido.modo).toLowerCase()}. A trilha não pode ser alterada e não guarda o conteúdo enviado.`
              : 'Cada requisição feita na sessão de suporte, sem o conteúdo enviado.'}
          </DialogDescription>
        </DialogHeader>

        {erro ? (
          <ApiErrorAlert error={erro} id="trilha-suporte-erro" />
        ) : !dados ? (
          <LoadingState label="Carregando a trilha…" />
        ) : itens.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma ação registrada neste acesso.</p>
        ) : (
          <div className="grid gap-3">
            <div className="theme-data-table overflow-x-auto rounded-xl border border-border">
              <Table aria-label="Ações do suporte">
                <TableHeader>
                  <TableRow>
                    <TableHead scope="col">Quando</TableHead>
                    <TableHead scope="col">Método</TableHead>
                    <TableHead scope="col">Rota</TableHead>
                    <TableHead scope="col">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {itens.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatarMomento(item.criadoEm)}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{item.metodo}</TableCell>
                      <TableCell className="max-w-80 font-mono text-xs break-all">
                        {descreverRotaDaAcao(item)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          'tabular-nums',
                          Number(item.statusCode) >= 400 && 'text-destructive',
                        )}
                      >
                        {item.statusCode}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {paginas > 1 && (
              <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  Página {pagina} de {paginas}
                </span>
                <Button
                  disabled={pagina <= 1}
                  onClick={() => setPagina((atualPagina) => atualPagina - 1)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Anterior
                </Button>
                <Button
                  disabled={pagina >= paginas}
                  onClick={() => setPagina((atualPagina) => atualPagina + 1)}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  Próxima
                </Button>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
