/**
 * @file Organiza a tela de boards gallery page, na área de Kanban, e coordena navegação,
 * consultas e ações do usuário.
 */
import './kanban.css';

import { useEffect, useState } from 'react';
import { KanbanSquare, Plus, RefreshCw, Search, Settings2 } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';

import { EmptyState } from '@/components/empty-state';
import { AsyncContent, CardGridSkeleton } from '@/components/loading-skeletons';
import { ModalPresence } from '@/components/motion/modal-presence';
import { StaggerItem, StaggerList } from '@/components/motion/stagger-list';
import { PageHeader } from '@/components/page-header';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';

import { AvailableBoardCard } from '../components/available-board-card';
import { BoardSettingsForm } from '../components/board-settings-form';
import { useAvailableBoards } from '../hooks/use-available-boards';

export default function BoardsGalleryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { authApi, user } = useAuth();
  const { boards, loading, refreshing, error, refresh } = useAvailableBoards();
  const [query, setQuery] = useState('');
  const [creatingOpen, setCreatingOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const [membersLoaded, setMembersLoaded] = useState(false);
  const [membersError, setMembersError] = useState('');
  const [membersRevision, setMembersRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const canManage = ['DONO', 'MASTER'].includes(user?.role);
  const creating = canManage && (creatingOpen || searchParams.get('novo') === '1');
  const membersLoading = creating && !membersLoaded && !membersError;
  const normalizedQuery = query.trim().toLocaleLowerCase('pt-BR');
  const visibleBoards = boards.filter((board) =>
    board.nome.toLocaleLowerCase('pt-BR').includes(normalizedQuery),
  );

  function closeCreating() {
    setCreatingOpen(false);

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
    if (!creating || !canManage) {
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
  }, [authApi, creating, canManage, membersRevision]);

  async function handleCreateBoard(payload) {
    setSaving(true);
    setFormError('');

    try {
      const created = await authApi.post('/kanban/boards', payload);

      closeCreating();

      if (created?.id) {
        navigate(`/kanban?quadro=${encodeURIComponent(created.id)}`);

        return;
      }

      refresh();
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kanban"
        actions={
          canManage ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                data-tour="kanban-gallery-manage"
                variant="outline"
                nativeButton={false}
                render={<Link to="/kanban/quadros" />}
              >
                <Settings2 className="size-4" aria-hidden="true" />
                Gerenciar quadros
              </Button>
              <Button
                type="button"
                onClick={() => {
                  setFormError('');
                  setCreatingOpen(true);
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                Novo quadro
              </Button>
            </div>
          ) : null
        }
      />

      <div data-tour="kanban-gallery-search" className="flex flex-wrap items-center gap-3">
        <label className="flex min-w-[min(100%,14rem)] flex-1 items-center gap-2.5 text-muted-foreground duration-150 sm:max-w-md">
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

      {error && (
        <Alert variant="destructive" role="alert">
          {error}
        </Alert>
      )}

      <AsyncContent
        loading={loading}
        skeleton={
          <CardGridSkeleton
            cards={6}
            columnsClass="grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))]"
            label="Carregando seus quadros…"
          />
        }
      >
        {error && boards.length === 0 ? (
          <EmptyState
            icon={KanbanSquare}
            title="Não foi possível carregar os quadros"
            description="Use Atualizar para tentar novamente."
            action={
              <Button type="button" variant="outline" onClick={refresh}>
                <RefreshCw className="size-4" aria-hidden="true" />
                Tentar novamente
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
                <Button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setCreatingOpen(true);
                  }}
                >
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
                  : `${boards.length} ${boards.length === 1 ? 'quadro disponível' : 'quadros disponíveis'}`}
              </p>
            </div>

            {visibleBoards.length > 0 ? (
              <StaggerList
                data-tour="kanban-gallery-grid"
                className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4"
              >
                {visibleBoards.map((board) => (
                  <StaggerItem key={board.id ?? board.quadroRef} className="h-full">
                    <AvailableBoardCard board={board} />
                  </StaggerItem>
                ))}
              </StaggerList>
            ) : (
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
        {creating && (
          <BoardSettingsForm
            board={{ participantes: [] }}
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
            onSave={handleCreateBoard}
            onClose={closeCreating}
          />
        )}
      </ModalPresence>
    </div>
  );
}
