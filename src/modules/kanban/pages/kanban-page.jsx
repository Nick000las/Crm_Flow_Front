/**
 * @file Coordena a interação com um quadro nativo: consultas, editor, filtros, movimentação e
 * ações em lote.
 */
import './kanban.css';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Columns3,
  Eye,
  FileText,
  ListChecks,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { BoardSkeleton } from '@/components/loading-skeletons';
import { BarraSkeleton } from '@/components/loading-skeletons-telas';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { VazioOuLista } from '@/components/motion/lista-que-abre';
import { ModalPresence } from '@/components/motion/modal-presence';
import { ItemPresente, Presenca, PresencaDeItens } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { PageTrail } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { TextoCortado } from '@/components/texto-cortado';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { recordRecentDestination } from '@/lib/recent-destinations';
import { cn } from '@/lib/utils';

import { BoardArchives } from '../components/board-archives';
import { BoardFilters } from '../components/board-filters';
import { BoardReport } from '../components/board-report';
import { BulkCardActions } from '../components/bulk-card-actions';
import { CardEditor } from '../components/card-editor';
import { ColumnFlowFields } from '../components/column-flow-fields';
import { EditorDialog } from '../components/editor-dialog';
import { EmailPreferences } from '../components/email-preferences';
import { CardsDoQuadro, KanbanCard, LugarDoCard } from '../components/kanban-card';
import { useKanbanEvents } from '../hooks/use-kanban-events';
import { formatDueDate, getCardDetails, getDueState } from '../lib/card-details';
import { pedeConclusaoDoPrazo, TEXTOS_DA_CONCLUSAO as C } from '../lib/conclusao-do-prazo';
import { columnRulesFromForm } from '../lib/flow';
import { podeVincular, TIPO_PESSOA } from '../lib/vinculo';

/** Valor de `arraste` enquanto o card está no ponteiro. */
const ARRASTANDO = 'arrastando';

export default function KanbanPage({ boardId }) {
  const { authApi, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [reportOpen, setReportOpen] = useState(false);
  const [selectionMode, setSelectionMode] = useState(false);
  const [selection, setSelection] = useState(new Set());
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);

    return () => clearInterval(timer);
  }, []);

  const [loadedBoard, setBoard] = useState(null);
  const board = loadedBoard?.id === boardId ? loadedBoard : null;
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [pendingOperation, setPendingOperation] = useState(null);
  const busy = pendingOperation !== null;
  const inFlightMutations = useRef(0);
  const quickAddInputRef = useRef(null);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState('');
  const [editor, setEditor] = useState(null);
  const [deleting, setDeleting] = useState(null);
  // Card que acabou de chegar à coluna final com o prazo em aberto.
  const [concluindo, setConcluindo] = useState(null);
  const [comments, setComments] = useState([]);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [emailOpen, setEmailOpen] = useState(false);
  const [dropTarget, setDropTarget] = useState(null);
  // `ARRASTANDO`, ou o id do card solto na mesma coluna: ele já está sob o ponteiro e não desliza.
  const [arraste, setArraste] = useState(null);
  // Id definitivo -> provisório: o card criado mantém a mesma `key` ao ser salvo e não anima de novo.
  const [chavesProvisorias, setChavesProvisorias] = useState({});
  const [quickAddColumnId, setQuickAddColumnId] = useState(null);
  const [quickAddTitle, setQuickAddTitle] = useState('');
  const [query, setQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [dueFilter, setDueFilter] = useState('');
  const [assigneeFilter, setAssigneeFilter] = useState('');
  const requestVersion = useRef(0);
  const [tentativa, setTentativa] = useState(0);
  const canManage = ['DONO', 'MASTER'].includes(user?.role);
  const canEdit = board?.canEdit !== false;
  const chaveDoCard = (card) => chavesProvisorias[card.id] ?? card.id;
  const members = board?.participantes?.filter((member) => member.ativo) ?? [];
  const reload = useCallback(
    async ({ clearError = true } = {}) => {
      if (!boardId) {
        setBoard(null);

        return;
      }

      const version = ++requestVersion.current;

      try {
        const result = await authApi.get(`/kanban/boards/${boardId}`);

        if (version === requestVersion.current) {
          setBoard(result);

          if (clearError) {
            setError('');
          }
        }
      } catch (error) {
        if (error.status === 404 && version === requestVersion.current) {
          setBoard(null);
        }

        throw error;
      }
    },
    [authApi, boardId],
  );

  useEffect(() => {
    if (!boardId) {
      return;
    }

    let active = true;
    const version = ++requestVersion.current;

    authApi
      .get(`/kanban/boards/${boardId}`)
      .then((result) => {
        if (active && version === requestVersion.current) {
          setBoard(result);
        }
      })
      .catch((e) => {
        if (active) {
          setError(e.message);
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
  }, [authApi, boardId, tentativa]);

  const pendingSync = useRef(false);
  const commentsVersion = useRef(0);
  const loadComments = useCallback(
    async (cardId) => {
      const version = ++commentsVersion.current;

      setCommentsLoading(true);
      setCommentsError('');

      try {
        const rows = await authApi.get(`/kanban/cards/${cardId}/comments`);

        if (version === commentsVersion.current) {
          setComments(rows);
        }
      } catch (error) {
        if (version === commentsVersion.current) {
          setCommentsError(error.message);
        }

        throw error;
      } finally {
        if (version === commentsVersion.current) {
          setCommentsLoading(false);
        }
      }
    },
    [authApi],
  );
  const synchronize = useCallback(async () => {
    await Promise.all([
      reload(),
      editor?.kind === 'card' && editor.id ? loadComments(editor.id) : Promise.resolve(),
    ]);
  }, [reload, editor, loadComments]);

  useKanbanEvents(
    (event) => {
      if (event.type === 'access.revoked' || event.type === 'board.delete') {
        requestVersion.current++;
        commentsVersion.current++;
        pendingSync.current = false;
        setBoard(null);
        closeCard();
        setDeleting(null);
        setArchiveOpen(false);

        setError(
          event.type === 'board.delete'
            ? 'Este quadro foi excluído.'
            : 'Você não participa mais deste quadro.',
        );

        return;
      }

      if (event.type === 'card.delete' && event.cardId === deleting?.id) {
        setDeleting(null);
      }

      const archivedInBatch =
        event.type === 'card.batch' &&
        event.batchAction === 'arquivar' &&
        event.cardIds?.includes(editor?.id);

      if (
        (['card.delete', 'card.archive'].includes(event.type) && event.cardId === editor?.id) ||
        archivedInBatch
      ) {
        closeCard();
        setDeleting(null);
        commentsVersion.current++;

        if (event.actorId !== user?.id) {
          setNotice(
            event.type === 'card.archive' || archivedInBatch
              ? 'Este card foi arquivado por outra pessoa.'
              : 'Este card foi excluído por outra pessoa.',
          );
        }

        if (busy) {
          pendingSync.current = true;
        } else {
          reload().catch((error) => setError(error.message));
        }

        return;
      }

      if (event.conflito && event.actorId !== user?.id) {
        setNotice(
          'Houve uma movimentação concorrente neste quadro. O estado atual foi sincronizado.',
        );
      }

      const selfHandledEvent =
        event.actorId === user?.id &&
        !event.conflito &&
        ['card.move', 'card.create', 'card.update', 'card.archive', 'column.reorder'].includes(
          event.type,
        );

      if (selfHandledEvent) {
        return;
      }

      if (busy || inFlightMutations.current > 0) {
        pendingSync.current = true;

        return;
      }

      synchronize().catch((error) => setError(error.message));
    },
    { boardId, ...(editor?.kind === 'card' && editor.id && { cardId: editor.id }) },
  );

  useEffect(() => {
    if (busy || !pendingSync.current) {
      return;
    }

    let active = true;

    Promise.resolve()
      .then(() => {
        if (active) {
          pendingSync.current = false;

          return synchronize();
        }
      })
      .catch((error) => {
        if (active) {
          setError(error.message);
        }
      });

    return () => {
      active = false;
    };
  }, [busy, synchronize]);

  async function run(operation, scope = 'board.refresh') {
    requestVersion.current++;
    setPendingOperation(scope);
    setError('');
    setNotice('');

    try {
      await operation();

      return true;
    } catch (e) {
      setError(e.message);

      return false;
    } finally {
      setPendingOperation(null);
    }
  }

  /**
   * Vincular muda o `updatedAt` do card: o editor recebe o novo, senão o
   * salvar daria conflito, mas não remonta, para o rascunho ficar. O DELETE
   * não devolve o card, então a versão vem sempre do GET.
   */
  async function changeLink(entidadeId) {
    const path = `/kanban/cards/${editor.id}/vinculo`;

    await run(async () => {
      if (entidadeId) {
        await authApi.put(path, { entidadeTipo: TIPO_PESSOA, entidadeId });
      } else {
        await authApi.delete(path);
      }

      const { updatedAt, vinculo } = await authApi.get(`/kanban/cards/${editor.id}`);

      setEditor((current) => current && { ...current, updatedAt, vinculo });
      await reload();
    }, 'card.link');
  }

  async function openCard(card, tab = 'details') {
    if (String(card.id).startsWith('temp-')) {
      return;
    }

    setEditor({ kind: 'card', ...card, initialTab: tab });

    setSearchParams(
      (current) => {
        current.set('card', card.id);

        return current;
      },
      { replace: true },
    );

    setComments([]);
    setError('');
    await loadComments(card.id).catch(() => {});
  }

  const linkedCardId = searchParams.get('card');
  // O editor fecha antes de o `?card=` sair da URL: sem isto, o link reabriria o card recém-fechado.
  const cardFechado = useRef(null);

  useEffect(() => {
    if (linkedCardId !== cardFechado.current) {
      cardFechado.current = null;
    }

    if (!linkedCardId || editor || cardFechado.current) {
      return;
    }

    let active = true;

    authApi
      .get(`/kanban/cards/${encodeURIComponent(linkedCardId)}`)
      .then((linked) => {
        if (!active) {
          return;
        }

        if (linked.boardId !== boardId || linked.archivedAt) {
          throw new Error('Card indisponível neste quadro.');
        }

        setEditor({ kind: 'card', ...linked });
        loadComments(linked.id).catch(() => {});
      })
      .catch((error) => {
        if (active) {
          setError(error.message);
        }
      });

    return () => {
      active = false;
    };
  }, [linkedCardId, editor, authApi, boardId, loadComments]);

  function closeCard() {
    cardFechado.current = linkedCardId;
    setEditor(null);

    setSearchParams(
      (current) => {
        current.delete('card');

        return current;
      },
      { replace: true },
    );
  }

  async function duplicateCard(modelo = false) {
    const asModel = modelo === true;

    return run(async () => {
      const copy = await authApi.post(`/kanban/cards/${editor.id}/duplicar`, { modelo: asModel });

      await reload();

      if (asModel) {
        setNotice('Modelo salvo. Use a opção Modelos do quadro.');
      } else {
        await openCard(copy);
      }
    }, 'card.duplicate');
  }

  useEffect(() => {
    if (board?.id && board?.nome && user) {
      const scopeKey = `${user.tenantId ?? 'global'}:${user.id ?? user.email ?? ''}`;

      recordRecentDestination(scopeKey, {
        id: `board:${board.id}`,
        path: `/kanban?quadro=${encodeURIComponent(board.id)}`,
        label: board.nome,
        kind: 'board',
      });
    }
  }, [board?.id, board?.nome, user]);

  /** Evita re-renders a cada pixel de `dragover` quando o alvo de soltura não mudou. */
  const updateDropTarget = useCallback((next) => {
    setDropTarget((current) => {
      if (!next) {
        return current ? null : current;
      }

      if (
        current?.columnId === next.columnId &&
        current?.cardId === next.cardId &&
        current?.side === next.side
      ) {
        return current;
      }

      return next;
    });
  }, []);

  /**
   * Executa uma mutação otimista sem travar o quadro nem exibir loading global;
   * sincroniza silenciosamente em segundo plano quando a última mutação em voo terminar.
   */
  async function runOptimistic(operation, { onSettledReload = true } = {}) {
    inFlightMutations.current += 1;

    try {
      await operation();

      return true;
    } catch (e) {
      setError(e.message);

      return false;
    } finally {
      inFlightMutations.current -= 1;

      if (inFlightMutations.current === 0 && onSettledReload) {
        pendingSync.current = false;
        reload({ clearError: false }).catch(() => {});
      }
    }
  }

  async function quickCreateCard(columnId) {
    const trimmed = quickAddTitle.trim();

    if (!trimmed || busy) {
      return;
    }

    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const optimisticCard = {
      id: tempId,
      titulo: trimmed,
      colunaId: columnId,
      responsavelId: null,
      dadosExtras: {},
      commentsCount: 0,
      updatedAt: new Date().toISOString(),
    };

    setError('');
    setQuickAddTitle('');
    quickAddInputRef.current?.focus();

    setBoard((current) =>
      current
        ? {
            ...current,
            colunas: current.colunas.map((col) =>
              col.id === columnId ? { ...col, cards: [...col.cards, optimisticCard] } : col,
            ),
          }
        : current,
    );

    const ok = await runOptimistic(async () => {
      const created = await authApi.post(`/kanban/boards/${boardId}/cards`, {
        titulo: trimmed,
        colunaId: columnId,
      });

      if (created?.id) {
        setChavesProvisorias((current) => ({ ...current, [created.id]: tempId }));

        setBoard((current) =>
          current
            ? {
                ...current,
                colunas: current.colunas.map((col) =>
                  col.id === columnId
                    ? {
                        ...col,
                        cards: col.cards.map((item) =>
                          item.id === tempId ? { ...optimisticCard, ...created } : item,
                        ),
                      }
                    : col,
                ),
              }
            : current,
        );
      }
    });

    if (!ok) {
      setQuickAddColumnId(columnId);
      setQuickAddTitle(trimmed);
    }
  }

  async function archiveQuickCard(card) {
    if (busy) {
      return;
    }

    setError('');

    setBoard((current) =>
      current
        ? {
            ...current,
            colunas: current.colunas.map((col) => ({
              ...col,
              cards: col.cards.filter((item) => item.id !== card.id),
            })),
          }
        : current,
    );

    const ok = await runOptimistic(async () => {
      await authApi.patch(`/kanban/cards/${card.id}/arquivar`, {
        expectedUpdatedAt: card.updatedAt,
      });
    });

    if (ok) {
      setNotice('Card arquivado. Você pode restaurá-lo em Mais › Cards arquivados.');
    }
  }

  async function moveEditorCardToColumn(nextColumnId) {
    if (!editor?.id || !board) {
      return;
    }

    const targetCol = board.colunas.find((col) => col.id === nextColumnId);

    if (!targetCol) {
      return;
    }

    await run(async () => {
      await authApi.patch(`/kanban/cards/${editor.id}/mover`, {
        novaColunaId: nextColumnId,
        novaOrdem: targetCol.cards.length,
        ...(editor.updatedAt ? { expectedUpdatedAt: editor.updatedAt } : {}),
      });

      const refreshed = await authApi.get(`/kanban/cards/${editor.id}`);

      setEditor((current) =>
        current && current.id === editor.id
          ? {
              ...current,
              ...refreshed,
              kind: 'card',
              vinculo: refreshed.vinculo ?? current.vinculo,
            }
          : current,
      );

      setNotice(`Card movido para ${targetCol.nome}.`);
      await reload();
      oferecerConclusao(refreshed, editor.colunaId, targetCol);
    }, 'card.move');
  }

  function oferecerConclusao(card, de, coluna) {
    if (pedeConclusaoDoPrazo(card, { colunas: board.colunas, de, para: coluna.id })) {
      setConcluindo({ card, coluna: coluna.nome });
    }
  }

  /** Conclui só o prazo; o rascunho do editor, se estiver aberto, fica como está. */
  async function concluirPrazo() {
    const { id } = concluindo.card;
    // A releitura depois de mover pode já ter trazido uma versão mais nova.
    const atual =
      board?.colunas.flatMap((column) => column.cards).find((card) => card.id === id) ??
      concluindo.card;

    return run(async () => {
      const salvo = await authApi.patch(`/kanban/cards/${id}`, {
        dadosExtras: { prazoConcluido: true },
        expectedUpdatedAt: atual.updatedAt,
      });

      setEditor((current) =>
        current?.kind === 'card' && current.id === id
          ? {
              ...current,
              updatedAt: salvo.updatedAt,
              dadosExtras: { ...current.dadosExtras, prazoConcluido: true },
            }
          : current,
      );

      setNotice(C.sucesso);
      // O prazo já foi gravado: uma falha ao reler não pode sugerir tentar de novo.
      await reload().catch((error) => setError(error.message));
    }, 'card.complete');
  }

  async function quickUpdate(card, patch) {
    if (busy) {
      return false;
    }

    setError('');

    setBoard((current) =>
      current
        ? {
            ...current,
            colunas: current.colunas.map((col) => ({
              ...col,
              cards: col.cards.map((item) =>
                item.id === card.id
                  ? {
                      ...item,
                      ...patch,
                      ...(patch.dadosExtras
                        ? { dadosExtras: { ...item.dadosExtras, ...patch.dadosExtras } }
                        : {}),
                    }
                  : item,
              ),
            })),
          }
        : current,
    );

    return runOptimistic(async () => {
      const updated = await authApi.patch(`/kanban/cards/${card.id}`, {
        ...patch,
        expectedUpdatedAt: card.updatedAt,
      });

      if (updated?.updatedAt) {
        setBoard((current) =>
          current
            ? {
                ...current,
                colunas: current.colunas.map((col) => ({
                  ...col,
                  cards: col.cards.map((item) =>
                    item.id === card.id ? { ...item, ...updated } : item,
                  ),
                })),
              }
            : current,
        );
      }
    });
  }

  async function move(card, columnId, position) {
    if (busy) {
      return;
    }

    setError('');
    setNotice('');

    setBoard((current) => {
      if (!current) {
        return current;
      }

      const target = current.colunas.find((c) => c.id === columnId);

      if (!target) {
        return current;
      }

      return {
        ...current,
        colunas: current.colunas.map((c) => {
          const withoutCard = c.cards.filter((k) => k.id !== card.id);

          if (c.id !== columnId) {
            return { ...c, cards: withoutCard };
          }

          const nextCards = [...withoutCard];
          const targetIndex = Math.min(Math.max(0, position), nextCards.length);

          nextCards.splice(targetIndex, 0, { ...card, colunaId: columnId });

          return { ...c, cards: nextCards };
        }),
      };
    });

    const coluna = board.colunas.find((item) => item.id === columnId);

    await runOptimistic(async () => {
      const moved = await authApi.patch(`/kanban/cards/${card.id}/mover`, {
        novaColunaId: columnId,
        novaOrdem: position,
        ...(card.updatedAt ? { expectedUpdatedAt: card.updatedAt } : {}),
      });

      if (moved?.conflito) {
        setNotice('Este card foi alterado por outra pessoa. Sua movimentação foi salva.');
      }

      const updatedCard = moved?.card ?? (moved?.updatedAt ? moved : null);

      if (updatedCard?.updatedAt) {
        setBoard((current) => {
          if (!current) {
            return current;
          }

          return {
            ...current,
            colunas: current.colunas.map((c) => ({
              ...c,
              cards: c.cards.map((k) =>
                k.id === card.id ? { ...k, ...updatedCard, colunaId: columnId } : k,
              ),
            })),
          };
        });
      }

      oferecerConclusao({ ...card, ...updatedCard }, card.colunaId, coluna);
    });
  }

  async function saveColumn(event) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const data = {
      nome: form.get('nome'),
      wipLimit: form.get('wipLimit') ? Number(form.get('wipLimit')) : null,
      regrasFluxo: columnRulesFromForm(form),
    };

    if (
      !data.nome?.trim() ||
      (data.wipLimit !== null &&
        (!Number.isInteger(data.wipLimit) || data.wipLimit < 1 || data.wipLimit > 10000)) ||
      (data.regrasFluxo.diasSemMovimento !== null &&
        (!Number.isInteger(data.regrasFluxo.diasSemMovimento) ||
          data.regrasFluxo.diasSemMovimento < 1 ||
          data.regrasFluxo.diasSemMovimento > 365)) ||
      (data.regrasFluxo.automacao.prazoDias !== null &&
        (!Number.isInteger(data.regrasFluxo.automacao.prazoDias) ||
          data.regrasFluxo.automacao.prazoDias < 0 ||
          data.regrasFluxo.automacao.prazoDias > 365))
    ) {
      setError('Informe um nome e limites válidos para a coluna.');

      return;
    }

    await run(async () => {
      if (editor.id) {
        await authApi.patch(`/kanban/colunas/${editor.id}`, data);
      } else {
        await authApi.post(`/kanban/boards/${boardId}/colunas`, data);
      }

      setEditor(null);
      await reload();
    }, 'column.save');
  }

  async function saveCard(payload) {
    let saved = false;

    await run(async () => {
      if (editor.id) {
        await authApi.patch(`/kanban/cards/${editor.id}`, payload);
      } else {
        await authApi.post(`/kanban/boards/${boardId}/cards`, {
          ...payload,
          colunaId: editor.colunaId,
        });
      }

      // Depois da confirmação da API, uma falha ao recarregar não deve permitir
      // reenviar a criação e duplicar o card.
      saved = true;
      closeCard();
      await reload();
    }, 'card.save');

    if (!saved) {
      // Revalida também quando a API detecta versão antiga antes do socket chegar.
      reload({ clearError: false }).catch((error) => setError(error.message));
    }
  }

  function matchesFilters(card) {
    const details = getCardDetails(card);
    const searchable = [
      card.titulo,
      details.descricao,
      ...details.etiquetas.map((label) => label.nome),
    ]
      .join(' ')
      .toLocaleLowerCase('pt-BR');

    return (
      searchable.includes(query.trim().toLocaleLowerCase('pt-BR')) &&
      (!priorityFilter || details.prioridade === priorityFilter) &&
      (!assigneeFilter ||
        (assigneeFilter === 'unassigned'
          ? !card.responsavelId
          : card.responsavelId === assigneeFilter)) &&
      (!dueFilter ||
        (dueFilter === 'none'
          ? !details.prazo
          : getDueState(details.prazo, details.prazoConcluido)?.key === dueFilter))
    );
  }

  const filtered = Boolean(query || priorityFilter || dueFilter || assigneeFilter);

  async function remove() {
    return run(async () => {
      await authApi.delete(deleting.path);
      // A exclusão já foi confirmada. Uma falha na leitura seguinte não deve
      // oferecer repetir uma mutação que já terminou.
      setDeleting(null);

      if (deleting.kind === 'comment') {
        await loadComments(editor.id);
      } else {
        if (deleting.kind === 'card') {
          closeCard();
          commentsVersion.current++;
        }

        await reload();
      }
    }, `${deleting.kind}.delete`);
  }

  function requestDeletion(target) {
    setError('');
    setDeleting(target);
  }

  async function reorderColumn(index, offset) {
    if (busy || !board) {
      return;
    }

    const nextIndex = index + offset;

    if (nextIndex < 0 || nextIndex >= board.colunas.length) {
      return;
    }

    const ids = board.colunas.map((c) => c.id);

    [ids[index], ids[nextIndex]] = [ids[nextIndex], ids[index]];
    setError('');

    setBoard((current) => {
      if (!current) {
        return current;
      }

      const colunas = [...current.colunas];

      [colunas[index], colunas[nextIndex]] = [colunas[nextIndex], colunas[index]];

      return { ...current, colunas };
    });

    await runOptimistic(async () => {
      await authApi.patch(`/kanban/boards/${boardId}/colunas/reordenar`, { ids });
    });
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <PageTrail
            items={[{ label: 'Quadros', to: '/kanban' }]}
            current={board?.nome ?? 'Quadro'}
          />
          <div className="flex min-w-0 items-center gap-2">
            <h1 className="wrap-anywhere text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {board?.nome ?? 'Quadro Kanban'}
            </h1>
            {board && !canEdit && (
              <span className="flow-aparece inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-muted/60 px-2 py-0.5 text-2xs font-medium text-muted-foreground">
                <Eye className="h-3 w-3" aria-hidden="true" />
                Somente leitura
              </span>
            )}
          </div>
        </div>

        <div
          data-tour="kanban-board-actions"
          className="flex flex-wrap items-center gap-2 lg:shrink-0"
        >
          {board && canEdit && (board.modelos ?? []).length > 0 && (
            <div className="flow-aparece relative">
              <FileText
                className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <NativeSelect
                size="sm"
                aria-label="Criar card a partir de modelo"
                value=""
                disabled={busy}
                onChange={(event) => {
                  const model = board.modelos.find((item) => item.id === event.target.value);

                  if (model) {
                    setEditor({
                      kind: 'card',
                      titulo: model.titulo,
                      responsavelId: model.responsavelId,
                      colunaId: model.colunaId,
                      dadosExtras: { ...model.dadosExtras, modelo: false, seguidores: [] },
                    });
                  }
                }}
                className="pl-8 pr-8 text-xs font-medium hover:bg-accent"
              >
                <option value="">Usar modelo…</option>
                {board.modelos.map((model) => (
                  <option key={model.id} value={model.id}>
                    {model.titulo}
                  </option>
                ))}
              </NativeSelect>
            </div>
          )}
          {board && (
            <Button
              variant="outline"
              size="sm"
              className="flow-aparece"
              onClick={() => setReportOpen(true)}
            >
              <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
              Métricas de fluxo
            </Button>
          )}
          {loading && !board ? (
            // Os lugares das três ações, para o "Mais" não mudar de posição.
            ['w-36', 'w-20', 'w-28'].map((largura) => (
              <Skeleton
                key={largura}
                className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), largura)}
              />
            ))
          ) : (
            <>
              {/* Ações ocasionais ficam no menu para o cabeçalho destacar o que é diário. */}
              <DropdownMenu>
                <DropdownMenuTrigger
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  disabled={loading}
                >
                  <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Mais
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  {board && (
                    <DropdownMenuItem disabled={busy} onClick={() => setArchiveOpen(true)}>
                      <Archive aria-hidden="true" />
                      Cards arquivados
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem onClick={() => setEmailOpen(true)}>
                    <Mail aria-hidden="true" />
                    Avisos por e-mail
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
          {board && canManage && (
            <Button
              size="sm"
              className="flow-aparece"
              disabled={busy}
              onClick={() => setEditor({ kind: 'column' })}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nova coluna
            </Button>
          )}
        </div>
      </header>
      {board && (
        <BoardFilters
          key={`${user?.id}:${boardId}`}
          boardId={boardId}
          userId={user?.id}
          members={members}
          value={{ query, priority: priorityFilter, due: dueFilter, assignee: assigneeFilter }}
          onChange={(value) => {
            setQuery(value.query);
            setPriorityFilter(value.priority);
            setDueFilter(value.due);
            setAssigneeFilter(value.assignee);
          }}
          extraActions={
            <Presenca
              as="span"
              className="inline-flex"
              deslocar={false}
              visivel={canEdit && !selectionMode}
            >
              <Button
                type="button"
                size="xs"
                variant="ghost"
                data-tour="kanban-board-bulk"
                disabled={busy}
                onClick={() => {
                  setSelectionMode(true);
                  setSelection(new Set());
                }}
                className="gap-1.5"
              >
                <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
                Selecionar vários cards
              </Button>
            </Presenca>
          }
          total={board.colunas.reduce((count, column) => count + column.cards.length, 0)}
          visible={board.colunas.reduce(
            (count, column) => count + column.cards.filter(matchesFilters).length,
            0,
          )}
        />
      )}
      <ModalPresence>
        {reportOpen && board && (
          <BoardReport board={board} authApi={authApi} onClose={() => setReportOpen(false)} />
        )}
      </ModalPresence>
      <ModalPresence>
        {archiveOpen && (
          <BoardArchives
            boardId={boardId}
            authApi={authApi}
            canEdit={canEdit}
            columns={board?.colunas ?? []}
            members={members}
            onClose={() => setArchiveOpen(false)}
            onRestored={reload}
          />
        )}
      </ModalPresence>
      <ModalPresence>
        {emailOpen && <EmailPreferences authApi={authApi} onClose={() => setEmailOpen(false)} />}
      </ModalPresence>
      {/* Sem quadro na tela, o motivo já aparece no aviso do lugar dele. */}
      <Surge visivel={Boolean(error) && Boolean(board || loading)}>
        <Alert variant="destructive" role="alert">
          {error}
        </Alert>
      </Surge>
      <StatusToast message={notice} onDismiss={() => setNotice('')} />
      {loading ? (
        <>
          <BarraSkeleton linhasNoCelular={4} />
          <BoardSkeleton label="Carregando quadro…" />
        </>
      ) : !board ? (
        <div role="alert">
          <EmptyState
            icon={Columns3}
            title="Não foi possível abrir o quadro"
            description={error || 'Ele pode ter sido excluído ou você não participa mais dele.'}
            action={
              <Button
                type="button"
                onClick={() => {
                  setError('');
                  setLoading(true);
                  setTentativa((value) => value + 1);
                }}
              >
                Tentar de novo
              </Button>
            }
          >
            <Link className={buttonVariants({ variant: 'outline' })} to="/kanban">
              Ver todos os quadros
            </Link>
          </EmptyState>
        </div>
      ) : (
        <>
          <Surge visivel={canEdit && selectionMode}>
            <BulkCardActions
              enabled={selectionMode}
              onToggle={() => {
                setSelectionMode((value) => !value);
                setSelection(new Set());
              }}
              selected={board.colunas
                .flatMap((column) => column.cards)
                .filter((card) => selection.has(card.id))}
              onSelectVisible={() =>
                setSelection(
                  new Set(
                    board.colunas
                      .flatMap((column) => column.cards)
                      .filter(matchesFilters)
                      .slice(0, 100)
                      .map((card) => card.id),
                  ),
                )
              }
              columns={board.colunas}
              members={members}
              busy={busy}
              onApply={(payload) =>
                run(async () => {
                  const cards = board.colunas
                    .flatMap((column) => column.cards)
                    .filter((card) => selection.has(card.id));

                  await authApi.post(`/kanban/boards/${boardId}/cards/lote`, {
                    ...payload,
                    cards: cards.map((card) => ({
                      id: card.id,
                      expectedUpdatedAt: card.updatedAt,
                    })),
                  });

                  setSelection(new Set());
                  setSelectionMode(false);
                  setNotice(`${cards.length} cards atualizados.`);
                  await reload({ clearError: false });
                }, 'card.batch')
              }
            />
          </Surge>
          <CardsDoQuadro
            chaves={new Set(board.colunas.flatMap((column) => column.cards.map(chaveDoCard)))}
          >
            {/* Colunas criadas e excluídas esmaecem; as reordenadas deslizam. */}
            <ListaAnimada
              as="div"
              entrar={false}
              ordem={board.colunas.map((column) => column.id)}
              className="kb-board relative flow-aparece"
              data-drag-boundary
              data-tour="kanban-board-columns"
              onDragStart={(e) => {
                setArraste(ARRASTANDO);
                // Se o tempo real tirar o card da tela no meio do arraste, o `dragend` não chega
                // ao React: o ouvinte no próprio nó ainda é chamado.
                e.target.addEventListener('dragend', () => setArraste(null), { once: true });
              }}
              onDragEnd={() => setArraste(null)}
            >
              <PresencaDeItens>
                {board.colunas.map((column, index) => {
                  const visibleCards = column.cards.filter(matchesFilters);
                  const wipExceeded = Boolean(
                    column.wipLimit && column.cards.length > column.wipLimit,
                  );

                  return (
                    <ItemPresente
                      className="flex flex-none"
                      data-item-animado={column.id}
                      deslocar={false}
                      key={column.id}
                    >
                      <section
                        className="kb-column group/column"
                        aria-label={column.nome}
                        data-wip-exceeded={wipExceeded ? true : undefined}
                        data-drag-over={dropTarget?.columnId === column.id ? true : undefined}
                        data-drop-end={dropTarget?.columnId === column.id && !dropTarget.cardId}
                        onDragOver={(e) => {
                          if (canEdit && !busy && !selectionMode) {
                            e.preventDefault();
                            updateDropTarget({ columnId: column.id });
                          }
                        }}
                        onDragLeave={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget)) {
                            setDropTarget((current) =>
                              current?.columnId === column.id ? null : current,
                            );
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          setArraste(null);

                          if (!canEdit || busy || selectionMode) {
                            return;
                          }

                          const id = e.dataTransfer.getData('text/plain');
                          const card = board.colunas
                            .flatMap((c) => c.cards)
                            .find((c) => c.id === id);

                          if (card) {
                            if (filtered && card.colunaId === column.id) {
                              updateDropTarget(null);

                              return;
                            }

                            const targetCards = column.cards.filter((c) => c.id !== id);
                            const targetIndex =
                              !filtered && dropTarget?.columnId === column.id && dropTarget.cardId
                                ? targetCards.findIndex((item) => item.id === dropTarget.cardId)
                                : -1;
                            const position =
                              targetIndex < 0
                                ? targetCards.length
                                : targetIndex + (dropTarget.side === 'after' ? 1 : 0);

                            if (dropTarget?.cardId !== id) {
                              setArraste(card.colunaId === column.id ? id : null);
                              move(card, column.id, position);
                            }

                            updateDropTarget(null);
                          }
                        }}
                      >
                        <header className="mb-3 flex items-center justify-between gap-2">
                          <h2 className="flex min-w-0 items-center gap-2 text-sm font-semibold tracking-tight text-foreground">
                            <TextoCortado className="min-w-0 truncate">{column.nome}</TextoCortado>
                            <span
                              className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-2xs font-medium tabular-nums ${
                                wipExceeded
                                  ? 'bg-destructive/15 text-destructive'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {column.cards.length}
                              {column.wipLimit ? `/${column.wipLimit}` : ''}
                            </span>
                          </h2>
                          {canManage && (
                            <div className="-mr-2.5 ml-auto flex shrink-0 items-center transition-opacity sm:mr-0 sm:gap-0.5 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover/column:opacity-100 [@media(hover:hover)]:group-focus-within/column:opacity-100">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label="Mover coluna para esquerda"
                                disabled={busy || index === 0}
                                onClick={() => reorderColumn(index, -1)}
                                className="size-9 text-muted-foreground hover:text-foreground sm:size-6"
                              >
                                <ArrowLeft className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label="Mover coluna para direita"
                                disabled={busy || index === board.colunas.length - 1}
                                onClick={() => reorderColumn(index, 1)}
                                className="size-9 text-muted-foreground hover:text-foreground sm:size-6"
                              >
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label={`Editar ${column.nome}`}
                                disabled={busy}
                                onClick={() => setEditor({ kind: 'column', ...column })}
                                className="size-9 text-muted-foreground hover:text-foreground sm:size-6"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label={`Excluir ${column.nome}`}
                                disabled={busy}
                                onClick={() =>
                                  requestDeletion({
                                    kind: 'column',
                                    id: column.id,
                                    path: `/kanban/colunas/${column.id}`,
                                    name: column.nome,
                                  })
                                }
                                className="size-9 text-muted-foreground hover:bg-destructive/10 hover:text-destructive sm:size-6"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          )}
                        </header>

                        <Recolhivel
                          aberto={
                            Boolean(column.wipLimit) && column.cards.length >= column.wipLimit
                          }
                          className="flow-root shrink-0"
                        >
                          <p className="kb-wip-warning" role="status">
                            {wipExceeded
                              ? 'Limite de trabalho excedido'
                              : 'Limite de trabalho atingido'}
                          </p>
                        </Recolhivel>

                        <ListaAnimada
                          as="div"
                          ordem={visibleCards.map(chaveDoCard)}
                          entrar={false}
                          deslizar={arraste !== ARRASTANDO}
                          className="relative flex flex-1 flex-col gap-2.5 pb-3"
                        >
                          <PresencaDeItens>
                            {visibleCards.map((card) => (
                              <LugarDoCard
                                key={chaveDoCard(card)}
                                chave={chaveDoCard(card)}
                                className="kb-drop-target"
                                data-item-animado={
                                  arraste === card.id ? undefined : chaveDoCard(card)
                                }
                                data-position={
                                  dropTarget?.cardId === card.id &&
                                  dropTarget?.columnId === column.id
                                    ? dropTarget.side
                                    : undefined
                                }
                              >
                                <KanbanCard
                                  card={card}
                                  now={now}
                                  selectionControl={
                                    <Recolhivel aberto={Boolean(selectionMode && canEdit)}>
                                      <label className="relative z-10 flex pb-2 items-center gap-2 text-xs text-muted-foreground">
                                        <Checkbox
                                          aria-label={`Selecionar ${card.titulo}`}
                                          checked={selection.has(card.id)}
                                          disabled={
                                            busy ||
                                            (!selection.has(card.id) && selection.size >= 100)
                                          }
                                          onCheckedChange={(checked) =>
                                            setSelection((current) => {
                                              const next = new Set(current);

                                              if (checked) {
                                                next.add(card.id);
                                              } else {
                                                next.delete(card.id);
                                              }

                                              return next;
                                            })
                                          }
                                        />
                                        Selecionar card
                                      </label>
                                    </Recolhivel>
                                  }
                                  column={column}
                                  columns={board.colunas}
                                  member={members.find(
                                    (member) => member.id === card.responsavelId,
                                  )}
                                  busy={busy}
                                  draggable={canEdit && !busy && !selectionMode}
                                  readOnly={!canEdit}
                                  onDropTarget={(cardId, side) =>
                                    updateDropTarget({ columnId: column.id, cardId, side })
                                  }
                                  onDragStop={() => updateDropTarget(null)}
                                  onOpen={(tab) =>
                                    openCard(card, typeof tab === 'string' ? tab : 'details')
                                  }
                                  members={members}
                                  onQuickUpdate={(patch) => quickUpdate(card, patch)}
                                  onArchive={() => archiveQuickCard(card)}
                                  onMove={(columnId, position) => move(card, columnId, position)}
                                />
                              </LugarDoCard>
                            ))}
                          </PresencaDeItens>
                          {visibleCards.length === 0 && (
                            <div className="flow-aparece flex flex-1 items-start justify-center rounded-lg border border-dashed border-border/70 bg-background/30 px-3 py-8 text-center text-xs text-muted-foreground">
                              {column.cards.length
                                ? 'Nenhum card corresponde aos filtros'
                                : 'Nenhum card nesta coluna'}
                            </div>
                          )}
                        </ListaAnimada>

                        <VazioOuLista
                          vazio={quickAddColumnId === column.id}
                          aviso={
                            <Form
                              noValidate
                              onSubmit={(event) => {
                                event.preventDefault();
                                quickCreateCard(column.id);
                              }}
                              className="space-y-2 rounded-lg border border-primary/35 bg-card p-2.5 shadow-xs"
                            >
                              <Input
                                ref={quickAddInputRef}
                                autoFocus
                                size="sm"
                                maxLength={200}
                                disabled={busy}
                                aria-label={`Título do novo card em ${column.nome}`}
                                placeholder="Digite o título e pressione Enter…"
                                value={quickAddTitle}
                                onChange={(event) => setQuickAddTitle(event.target.value)}
                                onKeyDown={(event) => {
                                  if (event.key === 'Escape') {
                                    setQuickAddColumnId(null);
                                    setQuickAddTitle('');
                                  }
                                }}
                              />
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <div className="flex items-center gap-1.5">
                                  <Button
                                    type="submit"
                                    size="xs"
                                    disabled={busy || !quickAddTitle.trim()}
                                    loading={pendingOperation === 'card.quick-create'}
                                    loadingText="Criando…"
                                  >
                                    Criar
                                  </Button>
                                  <Button
                                    type="button"
                                    size="xs"
                                    variant="ghost"
                                    disabled={busy}
                                    onClick={() => {
                                      setQuickAddColumnId(null);
                                      setQuickAddTitle('');
                                    }}
                                  >
                                    Cancelar
                                  </Button>
                                </div>
                                <Button
                                  type="button"
                                  size="xs"
                                  variant="link"
                                  className="h-auto px-1 text-2xs"
                                  disabled={busy}
                                  onClick={() => {
                                    const draftTitle = quickAddTitle.trim();

                                    setQuickAddColumnId(null);
                                    setQuickAddTitle('');

                                    setEditor({
                                      kind: 'card',
                                      colunaId: column.id,
                                      ...(draftTitle ? { titulo: draftTitle } : {}),
                                    });
                                  }}
                                >
                                  Mais detalhes
                                </Button>
                              </div>
                            </Form>
                          }
                        >
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={busy || !canEdit}
                            onClick={() => {
                              setQuickAddTitle('');
                              setQuickAddColumnId(column.id);
                            }}
                            className="w-full justify-center border-dashed border-border/90 bg-card/60 text-muted-foreground hover:border-border-strong hover:bg-accent hover:text-foreground"
                          >
                            <Plus className="h-4 w-4" aria-hidden="true" />
                            Adicionar card
                          </Button>
                        </VazioOuLista>
                      </section>
                    </ItemPresente>
                  );
                })}
              </PresencaDeItens>
            </ListaAnimada>
          </CardsDoQuadro>
          <Surge visivel={board.colunas.length === 0}>
            <div className="rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
              <p className="text-sm font-medium text-foreground">
                Este quadro ainda não tem colunas.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {canManage
                  ? 'Crie sua primeira coluna para começar a organizar seus cards.'
                  : 'Peça a um gestor para criar as colunas deste quadro.'}
              </p>
              {canManage && (
                <Button
                  type="button"
                  size="sm"
                  className="mt-4"
                  disabled={busy}
                  onClick={() => setEditor({ kind: 'column' })}
                >
                  <Plus className="size-4" aria-hidden="true" />
                  Criar primeira coluna
                </Button>
              )}
            </div>
          </Surge>
        </>
      )}
      <ModalPresence>
        {editor?.kind === 'card' && (
          <CardEditor
            canLink={podeVincular(user, canEdit)}
            onChangeLink={changeLink}
            onMoveColumn={moveEditorCardToColumn}
            key={`${editor.id || 'new'}-${editor.editorRevision ?? editor.colunaId}`}
            card={editor}
            initialTab={editor.initialTab}
            columns={board?.colunas ?? []}
            cards={board?.colunas.flatMap((column) => column.cards) ?? []}
            onDuplicate={duplicateCard}
            onFollow={(seguindo) =>
              run(async () => {
                const updated = await authApi.put(`/kanban/cards/${editor.id}/seguir`, {
                  seguindo,
                });

                setEditor((current) =>
                  current && current.id === updated.id
                    ? {
                        ...current,
                        ...updated,
                        kind: 'card',
                        vinculo: updated.vinculo ?? current.vinculo,
                      }
                    : current,
                );

                await reload();
              }, 'card.follow')
            }
            onCopyLink={() =>
              run(async () => {
                const url = new URL(window.location.href);

                url.searchParams.set('card', editor.id);
                await navigator.clipboard.writeText(url.href);
                setNotice('Link do card copiado.');
              })
            }
            onEditComment={(id, conteudo) =>
              run(async () => {
                await authApi.patch(`/kanban/comments/${id}`, { conteudo });
                await loadComments(editor.id);
              }, 'comment.update')
            }
            authApi={authApi}
            readOnly={!canEdit}
            archiving={pendingOperation === 'card.archive'}
            onArchive={() =>
              run(async () => {
                await authApi.patch(`/kanban/cards/${editor.id}/arquivar`, {
                  expectedUpdatedAt: editor.updatedAt,
                });

                closeCard();
                await reload();
              }, 'card.archive')
            }
            latestCard={board?.colunas
              .flatMap((column) => column.cards)
              .find((card) => card.id === editor.id)}
            columnName={board?.colunas.find((column) => column.id === editor.colunaId)?.nome}
            members={members}
            comments={comments}
            commentsLoading={commentsLoading}
            commentsError={commentsError}
            commentSubmitting={pendingOperation === 'comment.create'}
            saving={pendingOperation === 'card.save'}
            reloading={pendingOperation === 'card.reload'}
            busy={busy}
            error={error}
            user={user}
            onSave={saveCard}
            onClose={closeCard}
            onReload={() =>
              run(async () => {
                const [card] = await Promise.all([
                  authApi.get(`/kanban/cards/${editor.id}`),
                  reload(),
                ]);

                setEditor({ kind: 'card', ...card, editorRevision: card.updatedAt });
              }, 'card.reload')
            }
            onDelete={() =>
              requestDeletion({
                kind: 'card',
                id: editor.id,
                path: `/kanban/cards/${editor.id}`,
                name: editor.titulo,
              })
            }
            onComment={(conteudo, mencionados) =>
              run(async () => {
                const created = await authApi.post(`/kanban/cards/${editor.id}/comments`, {
                  conteudo,
                  mencionados,
                });

                setComments((current) =>
                  current.some((comment) => comment.id === created.id)
                    ? current
                    : [...current, created],
                );

                // O comentário já existe; uma falha na consulta não deve sugerir reenviar.
                await loadComments(editor.id).catch((error) => setCommentsError(error.message));
              }, 'comment.create')
            }
            onDeleteComment={(id) =>
              requestDeletion({
                kind: 'comment',
                id,
                path: `/kanban/comments/${id}`,
                name: 'comentário',
              })
            }
          />
        )}
      </ModalPresence>
      <ModalPresence>
        {deleting && (
          <ConfirmationDialog
            title={
              deleting.kind === 'column'
                ? 'Excluir coluna?'
                : deleting.kind === 'comment'
                  ? 'Excluir comentário?'
                  : 'Excluir card?'
            }
            description={
              deleting.kind === 'card'
                ? `O card “${deleting.name}” e seus comentários serão excluídos. Esta ação não pode ser desfeita.`
                : deleting.kind === 'column'
                  ? `A coluna “${deleting.name}” será excluída. Ela precisa estar vazia para continuar.`
                  : 'O comentário será excluído permanentemente. Esta ação não pode ser desfeita.'
            }
            confirmLabel={
              deleting.kind === 'column'
                ? 'Excluir coluna'
                : deleting.kind === 'comment'
                  ? 'Excluir comentário'
                  : 'Excluir card'
            }
            busy={busy}
            error={error}
            onConfirm={remove}
            onClose={() => setDeleting(null)}
          />
        )}
      </ModalPresence>
      <ModalPresence>
        {concluindo && (
          <ConfirmationDialog
            busy={busy}
            cancelLabel={C.manter}
            confirmLabel={C.confirmar}
            confirmVariant="default"
            description={C.descricao(
              concluindo.card.titulo,
              concluindo.coluna,
              formatDueDate(getCardDetails(concluindo.card).prazo),
            )}
            error={error}
            onClose={() => setConcluindo(null)}
            onConfirm={concluirPrazo}
            pendingLabel={C.confirmando}
            title={C.titulo}
          />
        )}
      </ModalPresence>
      <ModalPresence>
        {editor?.kind === 'column' && (
          <EditorDialog
            busy={busy}
            onClose={() => setEditor(null)}
            className="kb-card-editor kb-card-editor--new"
          >
            <header className="flex shrink-0 items-start justify-between gap-4 border-b border-border bg-card px-6 py-4">
              <div className="flex min-w-0 items-start gap-3">
                <span
                  className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted-foreground"
                  aria-hidden="true"
                >
                  <Columns3 className="size-4" />
                </span>
                <div className="min-w-0 space-y-1">
                  <h2
                    id="kb-editor-title"
                    className="text-base font-semibold tracking-tight text-foreground"
                  >
                    {editor.id ? 'Editar coluna' : 'Nova coluna'}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Defina o nome, limite de trabalho e regras de entrada desta coluna.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Fechar"
                disabled={busy}
                onClick={() => setEditor(null)}
              >
                <X className="size-4" />
              </Button>
            </header>

            <Form className="flex min-h-0 flex-1 flex-col" noValidate onSubmit={saveColumn}>
              <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
                <div className="space-y-3">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1.5fr_1fr]">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="kb-column-name"
                        className="block text-xs font-medium text-muted-foreground"
                      >
                        Nome <span className="text-destructive">*</span>
                      </label>
                      <Input
                        id="kb-column-name"
                        autoFocus
                        name="nome"
                        required
                        maxLength={200}
                        placeholder="Ex.: Em andamento"
                        defaultValue={editor.nome || ''}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="kb-column-wip"
                        className="block text-xs font-medium text-muted-foreground"
                      >
                        Limite de cards (opcional)
                      </label>
                      <Input
                        id="kb-column-wip"
                        type="number"
                        name="wipLimit"
                        min="1"
                        max="10000"
                        defaultValue={editor.wipLimit ?? ''}
                        placeholder="Sem limite"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Exibe um aviso ao ultrapassar o limite, sem bloquear movimentações.
                  </p>
                </div>

                <ColumnFlowFields rules={editor.regrasFluxo} members={members} />

                <Surge gap={5} visivel={Boolean(error)}>
                  <Alert variant="destructive" role="alert">
                    {error}
                  </Alert>
                </Surge>
              </div>

              <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-card px-6 py-3.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  onClick={() => setEditor(null)}
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={busy}
                  loading={pendingOperation === 'column.save'}
                  loadingText="Salvando coluna…"
                >
                  {editor.id ? 'Salvar coluna' : 'Criar coluna'}
                </Button>
              </footer>
            </Form>
          </EditorDialog>
        )}
      </ModalPresence>
    </div>
  );
}
