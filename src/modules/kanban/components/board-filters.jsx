/**
 * @file Renderiza board filters, na área de Kanban, expondo os estados e eventos necessários à
 * interface.
 */
import { useId, useState } from 'react';
import { Bookmark, ChevronDown, ListFilter, Save, Search, X } from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { ModalPresence } from '@/components/motion/modal-presence';
import { ItemPresente, Presenca, PresencaDeItens } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { cn } from '@/lib/utils';
import { AlturaNaTroca } from '@/modules/crm/components/altura-na-troca';
import { Surge } from '@/modules/crm/components/surge';

import { PRIORITIES } from '../lib/card-details';

const EMPTY = { query: '', priority: '', due: '', assignee: '' };
const MAX_VIEWS = 10;
const CHIP_ON = 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15';

function Chip({ pressed, onClick, children, tone = CHIP_ON }) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn('h-8 rounded-full px-3 font-normal', pressed && tone)}
    >
      {children}
    </Button>
  );
}

export function BoardFilters({
  value,
  onChange,
  members,
  userId,
  boardId,
  total,
  visible,
  extraActions = null,
}) {
  const savedPanelId = useId();
  const storageKey = `kanban:views:${userId}:${boardId}`;
  const [views, setViews] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');

      return Array.isArray(saved)
        ? saved
            .filter(
              (v) =>
                v &&
                typeof v.id === 'string' &&
                typeof v.nome === 'string' &&
                v.filters &&
                Object.values(v.filters).every((item) => typeof item === 'string'),
            )
            .slice(0, MAX_VIEWS)
        : [];
    } catch {
      return [];
    }
  });
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [removingView, setRemovingView] = useState(null);
  const [savedOpen, setSavedOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const morePanelId = useId();
  const chipsId = useId();
  const [chipsOpen, setChipsOpen] = useState(false);

  const active = Object.values(value).filter(Boolean).length;
  // A busca já está à vista no campo: não conta como filtro.
  const activeFilters = [value.priority, value.due, value.assignee].filter(Boolean).length;
  const isMine = value.assignee === userId;
  const isOverdue = value.due === 'overdue';
  const isHigh = value.priority === 'alta';
  // Filtros que os atalhos não mostram: mantêm o painel aberto para ficarem visíveis.
  const hiddenActive = [
    value.priority && !isHigh,
    value.assignee && !isMine,
    value.due && !isOverdue,
  ].filter(Boolean).length;
  const showMore = moreOpen || hiddenActive > 0;

  function persist(next) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setViews(next);
      setError('');
    } catch {
      setError('Não foi possível salvar o filtro neste navegador.');
    }
  }

  const patch = (values) => onChange({ ...value, ...values });

  return (
    <section
      className="flow-aparece"
      data-tour="kanban-board-filters"
      aria-label="Busca e filtros de cards"
    >
      {/* "Limpar" e o contador podem quebrar a linha: o quadro desce junto. */}
      <AlturaNaTroca chave={String(active > 0)}>
        <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-40 flex-1 sm:w-64 sm:flex-none">
            <Input
              startIcon={Search}
              type="search"
              aria-label="Buscar cards"
              placeholder="Buscar cards…"
              value={value.query}
              onChange={(e) => patch({ query: e.target.value })}
              className="h-8 text-sm"
            />
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            aria-controls={chipsId}
            aria-expanded={chipsOpen}
            className="h-8 sm:hidden"
            onClick={() => setChipsOpen((open) => !open)}
          >
            <ListFilter className="size-3.5" aria-hidden="true" />
            Filtros{activeFilters > 0 ? ` (${activeFilters})` : ''}
          </Button>

          <div
            id={chipsId}
            // No celular os atalhos abrem e fecham por CSS: no computador são os mesmos, sempre à vista.
            className={cn(
              'flex flex-wrap items-center gap-1.5 duration-(--motion-duration-fast) motion-safe:max-sm:transition-[opacity,display] motion-safe:max-sm:transition-discrete max-sm:starting:opacity-0',
              !chipsOpen && 'max-sm:hidden max-sm:opacity-0',
            )}
            role="group"
            aria-label="Atalhos de filtro"
          >
            <Chip pressed={isMine} onClick={() => patch({ assignee: isMine ? '' : userId })}>
              Meus cards
            </Chip>
            <Chip
              pressed={isOverdue}
              tone="border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive/15"
              onClick={() => patch({ due: isOverdue ? '' : 'overdue' })}
            >
              Atrasados
            </Chip>
            <Chip pressed={isHigh} onClick={() => patch({ priority: isHigh ? '' : 'alta' })}>
              Prioridade alta
            </Chip>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-expanded={showMore}
              aria-controls={morePanelId}
              disabled={hiddenActive > 0}
              onClick={() => setMoreOpen((open) => !open)}
              className="h-8 gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <ListFilter className="size-3.5" aria-hidden="true" />
              Mais filtros{hiddenActive > 0 ? ` (${hiddenActive})` : ''}
            </Button>
            <Presenca as="span" className="inline-flex" deslocar={false} visivel={active > 0}>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-8 text-muted-foreground hover:text-foreground"
                onClick={() => {
                  onChange(EMPTY);
                  setMoreOpen(false);
                }}
              >
                <X className="size-3.5" aria-hidden="true" />
                Limpar
              </Button>
            </Presenca>
          </div>

          <div className="ml-auto flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            <span role="status" className="px-1 tabular-nums">
              {active ? `${visible} de ${total}` : total} {total === 1 ? 'card' : 'cards'}
            </span>
            <Button
              type="button"
              size="xs"
              variant={savedOpen ? 'secondary' : 'ghost'}
              aria-expanded={savedOpen}
              aria-controls={savedPanelId}
              onClick={() => setSavedOpen((open) => !open)}
              className="gap-1.5"
            >
              <Bookmark className="size-3.5" aria-hidden="true" />
              Filtros salvos{views.length > 0 ? ` (${views.length})` : ''}
              <ChevronDown
                className={cn('size-3.5 transition-transform', savedOpen && 'rotate-180')}
                aria-hidden="true"
              />
            </Button>
            {extraActions}
          </div>
        </div>
      </AlturaNaTroca>

      <Recolhivel id={morePanelId} aberto={showMore} className={cn(!chipsOpen && 'max-sm:hidden')}>
        <div className="grid gap-2 pt-2.5 sm:max-w-2xl sm:grid-cols-3">
          <NativeSelect
            size="sm"
            aria-label="Filtrar por prioridade"
            value={value.priority}
            onChange={(e) => patch({ priority: e.target.value })}
          >
            <option value="">Qualquer prioridade</option>
            {PRIORITIES.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            size="sm"
            aria-label="Filtrar por responsável"
            value={value.assignee}
            onChange={(e) => patch({ assignee: e.target.value })}
          >
            <option value="">Qualquer responsável</option>
            <option value="unassigned">Sem responsável</option>
            {members.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </NativeSelect>
          <NativeSelect
            size="sm"
            aria-label="Filtrar por prazo"
            value={value.due}
            onChange={(e) => patch({ due: e.target.value })}
          >
            <option value="">Qualquer prazo</option>
            <option value="overdue">Atrasados</option>
            <option value="today">Vencem hoje</option>
            <option value="scheduled">No prazo</option>
            <option value="done">Concluídos</option>
            <option value="none">Sem prazo</option>
          </NativeSelect>
        </div>
      </Recolhivel>

      <Recolhivel id={savedPanelId} aberto={savedOpen}>
        <div className="pt-2.5">
          <div className="space-y-3 rounded-xl border border-border bg-card p-3 shadow-2xs">
            <p className="text-xs text-muted-foreground">
              Salve a combinação de filtros atual para reaplicar com um clique. Fica neste
              navegador, até 10 por quadro.
            </p>
            <TrocaDeConteudo chave={active > 0 ? 'form' : 'dica'} deslocar={false}>
              {active > 0 ? (
                <Form
                  noValidate
                  className="flex flex-col gap-2 sm:flex-row sm:items-center"
                  onSubmit={(e) => {
                    e.preventDefault();

                    if (name.trim() && views.length < MAX_VIEWS) {
                      persist([
                        ...views,
                        { id: crypto.randomUUID(), nome: name.trim(), filters: value },
                      ]);

                      setName('');
                    }
                  }}
                >
                  <Input
                    size="sm"
                    aria-label="Nome do filtro"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={40}
                    required
                    placeholder="Nome, ex.: Minhas entregas"
                    className="flex-1 text-xs"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    type="submit"
                    className="shrink-0 px-3"
                    disabled={!name.trim() || views.length >= MAX_VIEWS}
                  >
                    <Save className="size-3.5" aria-hidden="true" />
                    Salvar filtro
                  </Button>
                </Form>
              ) : (
                <p className="text-xs text-muted-foreground">
                  Aplique um filtro para poder salvá-lo.
                </p>
              )}
            </TrocaDeConteudo>

            <Surge gap={3} visivel={views.length > 0}>
              <ListaAnimada
                as="div"
                className="relative flex flex-wrap items-center gap-1.5"
                entrar={false}
                ordem={views.map((view) => view.id)}
              >
                <PresencaDeItens>
                  {views.map((view) => (
                    <ItemPresente
                      deslocar={false}
                      data-item-animado={view.id}
                      key={view.id}
                      className="inline-flex items-center overflow-hidden rounded-full border border-border bg-muted/40"
                    >
                      <button
                        type="button"
                        onClick={() => onChange({ ...EMPTY, ...view.filters })}
                        className="cursor-pointer px-3 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent"
                      >
                        {view.nome}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remover filtro ${view.nome}`}
                        onClick={() => setRemovingView(view)}
                        className="cursor-pointer border-l border-border/70 px-2 py-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                      >
                        <X className="size-3" />
                      </button>
                    </ItemPresente>
                  ))}
                </PresencaDeItens>
              </ListaAnimada>
            </Surge>

            <Surge gap={3} visivel={Boolean(error)}>
              <p role="alert" className="text-xs text-destructive">
                {error}
              </p>
            </Surge>
          </div>
        </div>
      </Recolhivel>

      <ModalPresence>
        {removingView && (
          <ConfirmationDialog
            title="Remover filtro salvo?"
            description={`O filtro "${removingView.nome}" será removido deste navegador.`}
            confirmLabel="Remover filtro"
            pendingLabel="Removendo…"
            onConfirm={() => persist(views.filter((v) => v.id !== removingView.id))}
            onClose={() => setRemovingView(null)}
          />
        )}
      </ModalPresence>
    </section>
  );
}
