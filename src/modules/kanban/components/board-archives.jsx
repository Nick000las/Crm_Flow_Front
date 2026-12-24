/**
 * @file Renderiza board archives, na área de Kanban, expondo os estados e eventos necessários à
 * interface.
 */
import { useEffect, useState } from 'react';
import { Archive, Columns3, RefreshCw, RotateCcw, Search, UserRound, X } from 'lucide-react';

import { LoadingState } from '@/components/loading-state';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { VazioOuLista } from '@/components/motion/lista-que-abre';
import { ItemPresente, Presenca, PresencaDeItens } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import { EditorDialog } from './editor-dialog';

export function BoardArchives({
  boardId,
  authApi,
  canEdit,
  columns = [],
  members = [],
  onClose,
  onRestored,
}) {
  const [rows, setRows] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(null);
  const [revision, setRevision] = useState(0);

  const columnNameById = new Map(columns.map((column) => [column.id, column.nome]));
  const memberNameById = new Map(members.map((member) => [member.id, member.nome]));
  const normalizedQuery = query.trim().toLocaleLowerCase('pt-BR');
  const visibleRows = rows.filter((card) => {
    if (!normalizedQuery) {
      return true;
    }

    const columnName = columnNameById.get(card.colunaId) ?? card.colunaNome ?? '';
    const memberName = memberNameById.get(card.responsavelId) ?? card.responsavelNome ?? '';
    const code = `#${card.id.slice(0, 6)}`;

    return [card.titulo, code, columnName, memberName].some((value) =>
      String(value ?? '')
        .toLocaleLowerCase('pt-BR')
        .includes(normalizedQuery),
    );
  });

  useEffect(() => {
    let active = true;

    authApi
      .get(`/kanban/boards/${boardId}/arquivados`)
      .then((data) => {
        if (active) {
          setRows(data);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [boardId, authApi, revision]);

  async function restore(card) {
    setPending(card.id);
    setError('');

    try {
      await authApi.patch(`/kanban/cards/${card.id}/restaurar`, {
        expectedUpdatedAt: card.updatedAt,
      });

      setRows((current) => current.filter((row) => row.id !== card.id));
      await onRestored();
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(null);
    }
  }

  return (
    <EditorDialog
      busy={Boolean(pending)}
      onClose={onClose}
      titleId="kb-archives-title"
      className="kb-card-editor max-w-xl"
    >
      <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border bg-card px-6 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground"
            aria-hidden="true"
          >
            <Archive className="size-4" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <h2
                id="kb-archives-title"
                className="text-base font-semibold tracking-tight text-foreground"
              >
                Cards arquivados
              </h2>
              <Presenca
                as="span"
                className="inline-flex"
                deslocar={false}
                visivel={rows.length > 0}
              >
                <span className="inline-flex items-center rounded-full bg-muted px-2 py-0.5 text-2xs font-medium tabular-nums text-muted-foreground">
                  {rows.length}
                </span>
              </Presenca>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              Conteúdo e comentários são preservados. Restaurar devolve o card ao final da coluna
              original.
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label="Fechar"
          disabled={Boolean(pending)}
          onClick={onClose}
        >
          <X className="size-4" />
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-5">
        <Recolhivel aberto={Boolean(error)}>
          <div className="pb-4">
            <Alert variant="destructive" role="alert">
              {error}
            </Alert>
          </div>
        </Recolhivel>

        {loading && rows.length === 0 ? (
          <div className="py-8">
            <LoadingState label="Carregando arquivo…" />
          </div>
        ) : (
          <div className="flow-entra">
            <Recolhivel aberto={rows.length === 0 && !error}>
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 px-6 py-10 text-center">
                <span
                  className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-surface text-muted-foreground"
                  aria-hidden="true"
                >
                  <Archive className="size-4" />
                </span>
                <p className="text-sm font-medium text-foreground">Nenhum card arquivado</p>
                <p className="max-w-xs text-xs text-muted-foreground">
                  Quando você arquivar um card neste quadro, ele aparecerá aqui para consulta ou
                  restauração.
                </p>
              </div>
            </Recolhivel>
            <Recolhivel aberto={rows.length > 0}>
              <div className="space-y-3">
                <Input
                  startIcon={Search}
                  type="search"
                  aria-label="Buscar cards arquivados"
                  placeholder="Buscar por título, código, coluna ou responsável…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />

                <VazioOuLista
                  vazio={visibleRows.length === 0}
                  aviso={
                    <div className="rounded-xl border border-dashed border-border bg-muted/20 px-4 py-8 text-center">
                      <p className="text-sm font-medium text-foreground">Nenhum card encontrado</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Tente outro termo ou limpe a busca.
                      </p>
                    </div>
                  }
                >
                  <ListaAnimada
                    className="relative space-y-2"
                    entrar={false}
                    ordem={visibleRows.map((card) => card.id)}
                  >
                    <PresencaDeItens>
                      {visibleRows.map((card) => {
                        const columnName =
                          columnNameById.get(card.colunaId) ?? card.colunaNome ?? null;
                        const memberName =
                          memberNameById.get(card.responsavelId) ?? card.responsavelNome ?? null;

                        return (
                          <ItemPresente
                            as="li"
                            data-item-animado={card.id}
                            key={card.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:border-border-strong"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-col sm:flex-row sm:items-center sm:gap-2">
                                <span className="font-mono text-2xs text-muted-foreground/75">
                                  #{card.id.slice(0, 6).toUpperCase()}
                                </span>
                                <TextoCortado className="truncate text-sm font-medium text-foreground">
                                  {card.titulo}
                                </TextoCortado>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                {columnName && (
                                  <span className="inline-flex items-center gap-1">
                                    <Columns3 className="size-3 shrink-0" aria-hidden="true" />
                                    {columnName}
                                  </span>
                                )}
                                {memberName && (
                                  <span className="inline-flex items-center gap-1">
                                    <UserRound className="size-3 shrink-0" aria-hidden="true" />
                                    {memberName}
                                  </span>
                                )}
                                {card.updatedAt && (
                                  <span>
                                    Arquivado em{' '}
                                    {new Date(card.updatedAt).toLocaleString('pt-BR', {
                                      dateStyle: 'short',
                                      timeStyle: 'short',
                                    })}
                                  </span>
                                )}
                              </div>
                            </div>

                            {canEdit && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={Boolean(pending)}
                                loading={pending === card.id}
                                loadingText="Restaurando…"
                                onClick={() => restore(card)}
                                className="shrink-0"
                              >
                                <RotateCcw className="size-3.5" aria-hidden="true" />
                                Restaurar
                              </Button>
                            )}
                          </ItemPresente>
                        );
                      })}
                    </PresencaDeItens>
                  </ListaAnimada>
                </VazioOuLista>
              </div>
            </Recolhivel>
          </div>
        )}
      </div>

      <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-border bg-surface/80 px-6 py-3.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={Boolean(pending)}
          loading={loading}
          loadingText="Atualizando…"
          onClick={() => {
            setLoading(true);
            setRevision((v) => v + 1);
          }}
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Atualizar arquivo
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={Boolean(pending)}
          onClick={onClose}
        >
          Fechar
        </Button>
      </footer>
    </EditorDialog>
  );
}
