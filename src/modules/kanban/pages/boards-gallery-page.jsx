/**
 * @file Quadros: a única tela de quadros. Todos abrem os seus; a gestão também cria, configura e
 * exclui (menu "⋯" de cada quadro nativo).
 */
import './kanban.css';

import { useEffect, useState } from 'react';
import { KanbanSquare, Plus, RefreshCw, Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { GaleriaSkeleton } from '@/components/loading-skeletons-telas';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { ModalPresence } from '@/components/motion/modal-presence';
import { ItemPresente, PresencaDeItens } from '@/components/motion/presenca';
import { Surge } from '@/components/motion/surge';
import { PageHeader } from '@/components/page-header';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';

import { AvailableBoardCard } from '../components/available-board-card';
import { BoardSettingsForm } from '../components/board-settings-form';
import { useAvailableBoards } from '../hooks/use-available-boards';
import { useKanbanEvents } from '../hooks/use-kanban-events';
import { ehQuadroDeEntidade } from '../lib/board-modo';

const NOVO_QUADRO = Object.freeze({ participantes: [] });

export default function BoardsGalleryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { authApi, user } = useAuth();
  const { boards, loading, refreshing, error, refresh } = useAvailableBoards();
  const [query, setQuery] = useState('');
  // `null` = fechado; sem `id` = criando; com `id` = configurando.
  const [editing, setEditing] = useState(null);
  const [preparing, setPreparing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [members, setMembers] = useState([]);
  const [membersLoaded, setMembersLoaded] = useState(false);
  const [membersError, setMembersError] = useState('');
  const [membersRevision, setMembersRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const canManage = ['DONO', 'MASTER'].includes(user?.role);
  const formBoard = canManage
    ? (editing ?? (searchParams.get('novo') === '1' ? NOVO_QUADRO : null))
    : null;
  const formOpen = Boolean(formBoard);
  const membersLoading = formOpen && !membersLoaded && !membersError;
  const normalizedQuery = query.trim().toLocaleLowerCase('pt-BR');
  const visibleBoards = boards.filter((board) =>
    board.nome.toLocaleLowerCase('pt-BR').includes(normalizedQuery),
  );

  function openNew() {
    setFormError('');
    setEditing(NOVO_QUADRO);
  }

  function closeForm() {
    setEditing(null);

    if (searchParams.get('novo') === '1') {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);

          next.delete('novo');

          return next;
        },
        { replace: true },
      );
    }
  }

  useEffect(() => {
    if (!formOpen) {
      return;
    }

    let active = true;

    authApi
      .get('/kanban/membros')
      .then((users) => {
        if (active) {
          setMembers(users ?? []);
          setMembersError('');
          setMembersLoaded(true);
        }
      })
      .catch((requestError) => {
        if (active) {
          setMembersError(requestError.message);
        }
      });

    return () => {
      active = false;
    };
  }, [authApi, formOpen, membersRevision]);

  /** A lista não traz os participantes: busca antes de abrir. */
  async function configure(board) {
    setPreparing(board.id);
    setActionError('');
    setFormError('');

    try {
      const participantes = await authApi.get(`/kanban/boards/${board.id}/membros`);

      setEditing({ ...board, participantes });
    } catch (requestError) {
      setActionError(requestError.message);
    } finally {
      setPreparing(null);
    }
  }

  async function save(payload) {
    setSaving(true);
    setFormError('');

    try {
      if (formBoard.id) {
        await authApi.patch(`/kanban/boards/${formBoard.id}`, payload);
        closeForm();
        setNotice('Quadro salvo.');
      } else {
        const created = await authApi.post('/kanban/boards', payload);

        closeForm();

        if (created?.id) {
          navigate(`/kanban?quadro=${encodeURIComponent(created.id)}`);

          return;
        }
      }

      refresh();
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(board) {
    await authApi.delete(`/kanban/boards/${board.id}`);
    setNotice('Quadro excluído.');
    refresh();
  }

  useKanbanEvents((event) => {
    if (event.type !== 'board.delete') {
      return;
    }

    if (event.boardId === deleting?.id) {
      setDeleting(null);
    }

    if (event.boardId === editing?.id) {
      setEditing(null);
      setNotice('Este quadro foi excluído por outra pessoa.');
    }
  });

  return (
    <div className="mx-auto w-full max-w-painel space-y-6">
      <PageHeader
        title="Quadros"
        actions={
          canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button type="button" data-tour="kanban-gallery-manage" onClick={openNew}>
                <Plus className="size-4" aria-hidden="true" />
                Novo quadro
              </Button>
            </div>
          ) : null
        }
      />

      <div data-tour="kanban-gallery-search" className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-[min(100%,14rem)] flex-1 items-center gap-2.5 text-muted-foreground sm:max-w-md">
          <span className="sr-only">Buscar quadros por nome</span>
          <Input
            startIcon={Search}
            type="search"
            placeholder="Buscar um quadro…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="w-full min-w-0 text-sm placeholder:text-muted-foreground/75"
          />
        </label>

        <Button
          type="button"
          variant="outline"
          disabled={loading}
          loading={refreshing}
          loadingText="Atualizando…"
          onClick={refresh}
        >
          <RefreshCw className="size-4" aria-hidden="true" />
          Atualizar
        </Button>
      </div>

      <Surge gap={6} visivel={Boolean((boards.length > 0 && error) || actionError)}>
        <Alert variant="destructive" role="alert">
          {(boards.length > 0 && error) || actionError}
        </Alert>
      </Surge>

      <StatusToast message={notice} onDismiss={() => setNotice('')} />

      <AsyncContent
        loading={loading}
        skeleton={<GaleriaSkeleton label="Carregando seus quadros…" />}
      >
        {error && boards.length === 0 ? (
          <EmptyState
            icon={KanbanSquare}
            title="Não foi possível carregar os quadros"
            description={error}
            action={
              <Button type="button" variant="outline" onClick={refresh}>
                <RefreshCw className="size-4" aria-hidden="true" />
                Tentar de novo
              </Button>
            }
          />
        ) : boards.length === 0 ? (
          <EmptyState
            icon={KanbanSquare}
            title="Nenhum quadro disponível"
            description={
              canManage
                ? 'Crie seu primeiro quadro em poucos segundos e convide a equipe.'
                : 'Peça ao administrador para incluir você na equipe de um quadro.'
            }
            action={
              canManage ? (
                <Button type="button" onClick={openNew}>
                  <Plus className="size-4" aria-hidden="true" />
                  Novo quadro
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <p role="status" className="text-xs font-medium text-muted-foreground">
                {normalizedQuery
                  ? `${visibleBoards.length} de ${boards.length} quadros`
                  : `${boards.length} ${boards.length === 1 ? 'quadro' : 'quadros'}`}
              </p>
            </div>

            {/* Fica montada mesmo sem resultado (e sem margem), para o último quadro sair animado. */}
            <ListaAnimada
              as="div"
              entrar={false}
              ordem={visibleBoards.map((board) => String(board.id ?? board.quadroRef))}
              data-tour="kanban-gallery-grid"
              className="relative mb-0 grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4 empty:hidden"
            >
              <PresencaDeItens>
                {visibleBoards.map((board) => (
                  <ItemPresente
                    key={board.id ?? board.quadroRef}
                    className="h-full"
                    data-item-animado={String(board.id ?? board.quadroRef)}
                  >
                    <AvailableBoardCard
                      board={board}
                      busy={preparing === board.id}
                      onConfigure={
                        canManage && !ehQuadroDeEntidade(board) ? () => configure(board) : undefined
                      }
                      onDelete={
                        canManage && !ehQuadroDeEntidade(board)
                          ? () => setDeleting(board)
                          : undefined
                      }
                    />
                  </ItemPresente>
                ))}
              </PresencaDeItens>
            </ListaAnimada>
            {visibleBoards.length === 0 && (
              <EmptyState
                icon={Search}
                title="Nenhum quadro encontrado"
                description="Tente buscar por outro nome ou limpe o filtro atual."
                action={
                  <Button type="button" variant="outline" onClick={() => setQuery('')}>
                    Limpar busca
                  </Button>
                }
              />
            )}
          </div>
        )}
      </AsyncContent>

      <ModalPresence>
        {deleting && (
          <ConfirmationDialog
            title="Excluir quadro?"
            description={`O quadro “${deleting.nome}”, seus cards e comentários serão excluídos. Esta ação não pode ser desfeita.`}
            confirmLabel="Excluir quadro"
            onConfirm={() => remove(deleting)}
            onClose={() => setDeleting(null)}
          />
        )}
      </ModalPresence>

      <ModalPresence>
        {formBoard && (
          <BoardSettingsForm
            board={formBoard}
            currentUser={user}
            members={members}
            busy={saving}
            saving={saving}
            membersLoading={membersLoading}
            membersError={membersError}
            onRetryMembers={() => {
              setMembersError('');
              setMembersLoaded(false);
              setMembersRevision((value) => value + 1);
            }}
            error={formError}
            onSave={save}
            onClose={closeForm}
          />
        )}
      </ModalPresence>
    </div>
  );
}
