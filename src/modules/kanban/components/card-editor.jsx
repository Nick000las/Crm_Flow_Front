/**
 * @file Renderiza o editor de cards, preserva rascunhos e valida dados antes do envio.
 */
import { useEffect, useState } from 'react';
import {
  AlignLeft,
  Archive,
  Bell,
  BellRing,
  CalendarDays,
  CheckSquare,
  ChevronDown,
  Columns3,
  Copy,
  Flag,
  Link2,
  Plus,
  Save,
  SlidersHorizontal,
  Tag,
  Trash2,
  User,
  X,
} from 'lucide-react';

import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { ModalPresence } from '@/components/motion/modal-presence';
import { ItemPresente, Presenca, PresencaDeItens } from '@/components/motion/presenca';
import { ItemRecolhivel, ListaRecolhivel, Recolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { TextoCortado } from '@/components/texto-cortado';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { isComposingKeyEvent } from '@/lib/keyboard-shortcuts';
import { semChave } from '@/lib/objetos';

import {
  formatDueDate,
  getCardDetails,
  getDueState,
  hasNewerCardVersion,
  LABEL_COLORS,
  PRIORITIES,
} from '../lib/card-details';
import { CardActivity } from './card-activity';
import { CardComments } from './card-comments';
import { CardExtensions } from './card-extensions';
import { CardFlowFields } from './card-flow-fields';
import { CardVinculo } from './card-vinculo';
import { EditorDialog } from './editor-dialog';

const LABEL_SWATCH = {
  azul: 'bg-[var(--info)]',
  verde: 'bg-[var(--success)]',
  amarelo: 'bg-[var(--warning)]',
  vermelho: 'bg-[var(--destructive)]',
  roxo: 'bg-[var(--chart-4)]',
  cinza: 'bg-muted-foreground',
};

const PRIORITY_ICON_COLOR = {
  sem_prioridade: 'text-muted-foreground',
  baixa: 'text-[var(--info)]',
  media: 'text-[var(--warning)]',
  alta: 'text-[var(--destructive)]',
  urgente: 'text-[var(--destructive)]',
};

export function CardEditor({
  card,
  canLink = false,
  onChangeLink,
  onMoveColumn,
  initialTab = 'details',
  columns = [],
  cards = [],
  onDuplicate,
  onFollow,
  onCopyLink,
  onEditComment,
  authApi,
  readOnly = false,
  onArchive,
  archiving = false,
  latestCard,
  columnName,
  members,
  comments,
  commentsLoading = false,
  commentsError,
  commentSubmitting = false,
  saving = false,
  reloading = false,
  busy,
  error,
  user,
  onSave,
  onClose,
  onReload,
  onDelete,
  onComment,
  onDeleteComment,
}) {
  const isNew = !card.id;
  const cardDetails = getCardDetails(card);
  const hideLegacyLead = Boolean(canLink || card.vinculo || !cardDetails.leadId);
  const [title, setTitle] = useState(card.titulo ?? '');
  const [assignee, setAssignee] = useState(card.responsavelId ?? '');
  const [details, setDetails] = useState(() => cardDetails);
  // Concluído fora do rascunho (ao mover para a coluna final): entra nele sem apagar o resto.
  const [prazoSalvo, setPrazoSalvo] = useState(cardDetails.prazoConcluido);

  if (prazoSalvo !== cardDetails.prazoConcluido) {
    setPrazoSalvo(cardDetails.prazoConcluido);

    // Herda a ordem das chaves do card: a comparação de pendências usa JSON.
    setDetails((previous) => ({
      ...cardDetails,
      ...previous,
      prazoConcluido: cardDetails.prazoConcluido,
    }));
  }

  const [labelName, setLabelName] = useState('');
  const [labelColor, setLabelColor] = useState('azul');
  const [itemTitle, setItemTitle] = useState('');
  const [fieldError, setFieldError] = useState('');
  const [hasCommentDraft, setHasCommentDraft] = useState(false);
  const [hasExtensionDraft, setHasExtensionDraft] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [showExtensions, setShowExtensions] = useState(() =>
    Boolean(
      cardDetails.modelo ||
      cardDetails.proximaAcao ||
      cardDetails.bloqueio ||
      cardDetails.dependencias?.length ||
      (!hideLegacyLead && cardDetails.leadId) ||
      cardDetails.links?.length ||
      cardDetails.anexos?.length ||
      (cardDetails.recorrencia && cardDetails.recorrencia !== 'nenhuma') ||
      cardDetails.automacoes?.length,
    ),
  );

  const initial = {
    title: card.titulo ?? '',
    assignee: card.responsavelId ?? '',
    details: semChave(cardDetails, 'seguidores'),
  };
  const dirty =
    JSON.stringify({ title, assignee, details: semChave(details, 'seguidores') }) !==
      JSON.stringify(initial) ||
    Boolean(labelName || itemTitle || hasCommentDraft || hasExtensionDraft);
  const changedElsewhere = hasNewerCardVersion(card, latestCard);
  const due = getDueState(details.prazo, details.prazoConcluido);
  const completed = details.checklist.filter((item) => item.concluido).length;
  const progress = details.checklist.length
    ? Math.round((completed / details.checklist.length) * 100)
    : 0;
  const canManage = ['DONO', 'MASTER'].includes(user?.role);
  // Seguidores têm rota própria (`PUT /seguir`): lê da prop `card`, não do rascunho.
  const following = Boolean(user?.id && cardDetails.seguidores?.includes(user.id));

  useEffect(() => {
    if (isNew || initialTab !== 'comments') {
      return;
    }

    const frame = requestAnimationFrame(() => {
      const heading = document.getElementById('kb-comments-title');
      const input = document.getElementById('kb-comment-input');

      heading?.scrollIntoView({ block: 'start', behavior: 'smooth' });
      (input ?? heading)?.focus({ preventScroll: true });
    });

    return () => cancelAnimationFrame(frame);
  }, [isNew, initialTab]);

  function updateDetails(patch) {
    setDetails((previous) => ({ ...previous, ...patch }));
  }

  function requestClose() {
    if (dirty) {
      setPendingAction('close');
    } else {
      onClose();
    }
  }

  function addLabel() {
    const nome = labelName.trim();

    if (!nome) {
      return;
    }

    if (
      details.etiquetas.some(
        (label) => label.nome.toLocaleLowerCase('pt-BR') === nome.toLocaleLowerCase('pt-BR'),
      )
    ) {
      setFieldError('Este card já tem uma etiqueta com esse nome.');

      return;
    }

    updateDetails({
      etiquetas: [...details.etiquetas, { id: crypto.randomUUID(), nome, cor: labelColor }],
    });

    setLabelName('');
    setFieldError('');
  }

  function addItem() {
    if (!itemTitle.trim()) {
      return;
    }

    updateDetails({
      checklist: [
        ...details.checklist,
        { id: crypto.randomUUID(), titulo: itemTitle.trim(), concluido: false },
      ],
    });

    setItemTitle('');
    setFieldError('');
  }

  function addOnEnter(event, add) {
    if (
      event.key === 'Enter' &&
      !isComposingKeyEvent(event) &&
      !event.repeat &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      event.preventDefault();
      add();
    }
  }

  function focusField(ids) {
    requestAnimationFrame(() => {
      for (const id of ids) {
        const element = document.getElementById(id);

        if (element) {
          element.scrollIntoView({ block: 'center', behavior: 'smooth' });
          element.focus({ preventScroll: true });

          return;
        }
      }
    });
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!title.trim()) {
      setFieldError('Informe um título para o card.');
      focusField(['kb-card-title']);

      return;
    }

    const pendingLabel = labelName.trim();
    const pendingItem = itemTitle.trim();
    const nextDetails = {
      ...details,
      ...(pendingLabel && details.etiquetas.length < 20
        ? {
            etiquetas: [
              ...details.etiquetas,
              { id: crypto.randomUUID(), nome: pendingLabel, cor: labelColor },
            ],
          }
        : {}),
      ...(pendingItem && details.checklist.length < 100
        ? {
            checklist: [
              ...details.checklist,
              { id: crypto.randomUUID(), titulo: pendingItem, concluido: false },
            ],
          }
        : {}),
    };

    if (hasExtensionDraft) {
      setShowExtensions(true);

      setFieldError(
        hideLegacyLead
          ? 'Conclua ou limpe o link em rascunho nas opções avançadas antes de salvar.'
          : 'Conclua ou limpe o link/lead em rascunho nas opções avançadas antes de salvar.',
      );

      focusField(['kb-link-name', 'kb-link-url', 'kb-lead']);

      return;
    }

    if (hasCommentDraft) {
      setFieldError('Publique ou limpe o comentário em rascunho antes de salvar o card.');
      focusField(['kb-comment-edit', 'kb-comment-input']);

      return;
    }

    if (
      nextDetails.proximaAcao &&
      (!nextDetails.proximaAcao.titulo.trim() || !nextDetails.proximaAcao.data)
    ) {
      setFieldError('Informe o título e a data da próxima ação.');

      return;
    }

    if (
      nextDetails.proximaAcao?.lembrar &&
      !nextDetails.proximaAcao.concluida &&
      !nextDetails.prazoConcluido &&
      !assignee
    ) {
      setFieldError('Defina um responsável para receber o lembrete.');

      return;
    }

    setFieldError('');

    if (pendingLabel) {
      setLabelName('');
    }

    if (pendingItem) {
      setItemTitle('');
    }

    const dadosExtras = {
      ...semChave(nextDetails, 'seguidores'),
      ...('seguidores' in cardDetails && { seguidores: cardDetails.seguidores }),
      prazo: nextDetails.prazo || null,
    };

    onSave({
      titulo: title.trim(),
      responsavelId: assignee || null,
      dadosExtras,
      ...(card.updatedAt && { expectedUpdatedAt: card.updatedAt }),
    });
  }

  return (
    <EditorDialog
      busy={busy}
      onClose={requestClose}
      className={`kb-card-editor ${isNew ? 'kb-card-editor--new' : 'kb-card-editor--edit'}`}
    >
      <header className="relative flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-4 sm:px-6">
        <div className="min-w-0 flex-1 space-y-1 pr-12 sm:pr-0">
          <div className="flex flex-wrap items-center gap-2">
            {!isNew && !readOnly && columns.length > 1 && onMoveColumn ? (
              <div className="inline-flex items-center gap-1.5">
                <Columns3
                  className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <NativeSelect
                  aria-label="Coluna do card"
                  size="sm"
                  disabled={busy}
                  value={card.colunaId ?? ''}
                  onChange={(event) => {
                    if (event.target.value && event.target.value !== card.colunaId) {
                      onMoveColumn(event.target.value);
                    }
                  }}
                  className="h-7 w-auto max-w-48 pr-7 text-xs font-medium"
                >
                  {columns.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.nome}
                    </option>
                  ))}
                </NativeSelect>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                <Columns3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <TextoCortado className="truncate">{columnName || 'Card do quadro'}</TextoCortado>
              </span>
            )}
          </div>
          <h2
            id="kb-editor-title"
            className="text-base font-semibold tracking-tight text-foreground"
          >
            {isNew ? 'Novo card' : 'Detalhes do card'}
          </h2>
        </div>

        <div className="flex min-w-0 w-full flex-wrap items-center gap-1.5 sm:w-auto sm:pr-11">
          {!isNew && onFollow && (
            <Button
              type="button"
              variant={following ? 'secondary' : 'outline'}
              size="sm"
              disabled={busy}
              onClick={() => onFollow(!following)}
            >
              {following ? (
                <BellRing className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              ) : (
                <Bell className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {following ? 'Seguindo' : 'Seguir'}
            </Button>
          )}
          {!isNew && !readOnly && onDuplicate && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => (dirty ? setPendingAction('duplicate') : onDuplicate(false))}
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              Duplicar
            </Button>
          )}
          {!isNew && onCopyLink && (
            <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onCopyLink}>
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              Copiar link
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Fechar card"
            className="absolute top-3 right-3"
            disabled={busy}
            onClick={requestClose}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <ModalPresence>
        {pendingAction && (
          <ConfirmationDialog
            title="Descartar alterações?"
            description={
              pendingAction === 'archive'
                ? 'O card será arquivado e suas alterações não salvas serão descartadas. Você poderá restaurar o card no arquivo.'
                : pendingAction === 'duplicate'
                  ? 'Uma cópia será criada a partir da versão salva do card e suas alterações não salvas serão descartadas.'
                  : 'As alterações não salvas deste card serão descartadas. Esta ação não pode ser desfeita.'
            }
            confirmLabel={
              pendingAction === 'archive'
                ? 'Descartar e arquivar'
                : pendingAction === 'duplicate'
                  ? 'Descartar e duplicar'
                  : 'Descartar alterações'
            }
            pendingLabel="Descartando…"
            cancelLabel="Continuar editando"
            busy={busy}
            error={error}
            onConfirm={() =>
              pendingAction === 'close'
                ? onClose()
                : pendingAction === 'archive'
                  ? onArchive()
                  : pendingAction === 'duplicate'
                    ? onDuplicate(false)
                    : onReload()
            }
            onClose={() => setPendingAction(null)}
          />
        )}
      </ModalPresence>

      <Recolhivel aberto={changedElsewhere} className="flow-root shrink-0">
        <div className="kb-card-conflict" role="status">
          <p>Este card foi atualizado enquanto você editava. Seu rascunho foi mantido.</p>
          <Button
            variant="outline"
            size="sm"
            type="button"
            disabled={busy}
            loading={reloading}
            loadingText="Carregando versão atual…"
            onClick={() => {
              if (dirty) {
                setPendingAction('reload');
              } else {
                onReload();
              }
            }}
          >
            Carregar versão atual
          </Button>
        </div>
      </Recolhivel>

      <Recolhivel aberto={Boolean(error)} className="shrink-0">
        <div className="px-6 pt-4">
          <Alert variant="destructive" role="alert" className="m-0">
            {error}
          </Alert>
        </div>
      </Recolhivel>

      <div
        className={`grid min-h-0 flex-1 overflow-y-auto lg:overflow-hidden ${
          isNew ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-[minmax(0,1.55fr)_minmax(19rem,1fr)]'
        }`}
      >
        <Form className="flex min-w-0 flex-col lg:min-h-0" noValidate onSubmit={handleSubmit}>
          <div className="px-4 py-4 sm:px-6 sm:py-5 lg:flex-1 lg:overflow-y-auto">
            <fieldset disabled={busy || readOnly} className="min-w-0 space-y-5">
              {/* Bloco principal: Título + Descrição */}
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="kb-card-title"
                    className="block text-xs font-medium text-muted-foreground"
                  >
                    Título <span className="text-destructive">*</span>
                  </label>
                  <Input
                    size="lg"
                    id="kb-card-title"
                    autoFocus={initialTab !== 'comments'}
                    required
                    maxLength={200}
                    value={title}
                    onChange={(event) => {
                      setTitle(event.target.value);

                      if (fieldError) {
                        setFieldError('');
                      }
                    }}
                    placeholder="O que precisa ser feito?"
                    className="text-base font-semibold tracking-tight placeholder:font-normal"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="kb-card-description"
                    className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
                  >
                    <AlignLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    Descrição
                  </label>
                  <Textarea
                    id="kb-card-description"
                    maxLength={20000}
                    rows={3}
                    value={details.descricao}
                    onChange={(event) => updateDetails({ descricao: event.target.value })}
                    placeholder="Detalhe o objetivo, o contexto e os critérios de entrega…"
                    className="h-24 resize-none py-2.5 leading-relaxed"
                  />
                </div>
              </div>

              {/* Propriedades: Prioridade, Responsável, Prazo */}
              <div className="space-y-3 rounded-xl border border-border/80 bg-muted/25 p-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="kb-card-priority"
                      className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
                    >
                      <Flag
                        className={`h-3.5 w-3.5 ${PRIORITY_ICON_COLOR[details.prioridade] || 'text-muted-foreground'}`}
                        aria-hidden="true"
                      />
                      Prioridade
                    </label>
                    <div className="relative">
                      <NativeSelect
                        id="kb-card-priority"
                        value={details.prioridade}
                        onChange={(event) => updateDetails({ prioridade: event.target.value })}
                      >
                        {PRIORITIES.map((priority) => (
                          <option key={priority.value} value={priority.value}>
                            {priority.label}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="kb-card-assignee"
                      className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
                    >
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                      Responsável
                    </label>
                    <div className="relative">
                      <NativeSelect
                        id="kb-card-assignee"
                        value={assignee}
                        onChange={(event) => setAssignee(event.target.value)}
                      >
                        <option value="">Sem responsável</option>
                        {assignee && !members.some((member) => member.id === assignee) && (
                          <option value={assignee} disabled>
                            Participante indisponível
                          </option>
                        )}
                        {members.map((member) => (
                          <option key={member.id} value={member.id}>
                            {member.nome}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="kb-card-due"
                      className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
                    >
                      <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                      Prazo de entrega
                    </label>
                    <Input
                      id="kb-card-due"
                      type="date"
                      min="0001-01-01"
                      max="9999-12-31"
                      value={details.prazo}
                      onInput={(event) =>
                        updateDetails({ prazo: event.target.value, prazoConcluido: false })
                      }
                    />
                  </div>
                </div>

                <Surge gap={3} visivel={!isNew || Boolean(details.prazo)}>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                    <label
                      className={`inline-flex items-center gap-2 text-xs font-medium ${
                        details.prazo
                          ? 'cursor-pointer text-foreground'
                          : 'cursor-not-allowed text-muted-foreground'
                      }`}
                    >
                      <Checkbox
                        disabled={!details.prazo || busy}
                        checked={details.prazoConcluido}
                        onCheckedChange={(checkedValue) =>
                          updateDetails({ prazoConcluido: checkedValue })
                        }
                      />
                      Entrega concluída
                      {!details.prazo && (
                        <span className="flow-aparece font-normal text-muted-foreground/75">
                          (defina um prazo acima)
                        </span>
                      )}
                    </label>
                    <Presenca as="span" deslocar={false} visivel={Boolean(due)}>
                      {due && (
                        <span className="kb-due" data-state={due.key}>
                          {due.label} · {formatDueDate(details.prazo)}
                        </span>
                      )}
                    </Presenca>
                  </div>
                </Surge>
              </div>

              {/* Etiquetas */}
              <section className="space-y-2" aria-labelledby="kb-labels-title">
                <div className="flex items-center justify-between">
                  <h3
                    id="kb-labels-title"
                    className="eyebrow flex items-center gap-1.5 text-muted-foreground"
                  >
                    <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                    Etiquetas
                  </h3>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {details.etiquetas.length}/12
                  </span>
                </div>

                <Surge
                  className="relative flex flex-wrap items-center gap-1.5"
                  gap={2}
                  visivel={details.etiquetas.length > 0}
                >
                  <PresencaDeItens>
                    {details.etiquetas.map((label) => (
                      <ItemPresente
                        as="span"
                        className="kb-label"
                        data-color={label.cor}
                        deslocar={false}
                        key={label.id}
                      >
                        {label.nome}
                        <button
                          type="button"
                          aria-label={`Remover etiqueta ${label.nome}`}
                          onClick={() =>
                            updateDetails({
                              etiquetas: details.etiquetas.filter((item) => item.id !== label.id),
                            })
                          }
                          className="ml-0.5 inline-flex rounded p-0.5 transition-opacity hover:opacity-75"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </ItemPresente>
                    ))}
                  </PresencaDeItens>
                </Surge>

                <Surge gap={2} visivel={details.etiquetas.length < 12}>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input
                      id="kb-new-label"
                      aria-label="Nome da etiqueta"
                      placeholder="Ex.: Cliente, Financeiro…"
                      maxLength={30}
                      value={labelName}
                      onChange={(event) => setLabelName(event.target.value)}
                      onKeyDown={(event) => addOnEnter(event, addLabel)}
                      className="flex-1"
                    />
                    <div className="flex items-center justify-between gap-2 sm:justify-start">
                      <div
                        role="radiogroup"
                        aria-label="Cor da etiqueta"
                        className="flex items-center gap-1.5 rounded-lg border border-border/80 bg-muted/25 px-2.5 py-1.5"
                      >
                        {LABEL_COLORS.map((color) => {
                          const active = labelColor === color.value;

                          return (
                            <button
                              key={color.value}
                              type="button"
                              role="radio"
                              aria-checked={active}
                              aria-label={`Cor ${color.label}`}
                              title={color.label}
                              onClick={() => setLabelColor(color.value)}
                              className="group/cor grid size-6 cursor-pointer place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                            >
                              <span
                                aria-hidden="true"
                                className={`size-4 rounded-full transition-[opacity,box-shadow] duration-(--motion-duration-fast) ${
                                  LABEL_SWATCH[color.value] || 'bg-muted-foreground'
                                } ${
                                  active
                                    ? 'ring-2 ring-foreground/80 ring-offset-2 ring-offset-card'
                                    : 'opacity-65 group-hover/cor:opacity-100'
                                }`}
                              />
                            </button>
                          );
                        })}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="default"
                        disabled={!labelName.trim()}
                        onClick={addLabel}
                        className="shrink-0 px-3"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Etiqueta
                      </Button>
                    </div>
                  </div>
                </Surge>
              </section>

              {/* Checklist */}
              <section className="space-y-2" aria-labelledby="kb-checklist-title">
                <div className="flex items-center justify-between">
                  <h3
                    id="kb-checklist-title"
                    className="eyebrow flex items-center gap-1.5 text-muted-foreground"
                  >
                    <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    Checklist
                  </h3>
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {completed}/{details.checklist.length}
                    {details.checklist.length > 0 ? ` · ${progress}%` : ''}
                  </span>
                </div>

                <Surge gap={2} visivel={details.checklist.length > 0}>
                  <div
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                    aria-label={`${progress}% do checklist concluído`}
                    className="h-1.5 w-full overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary transition-[width] duration-(--motion-duration-standard)"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </Surge>

                {/* Fica montado mesmo vazio (e sem margem), para o último item sair animado. */}
                <div className="mb-0 empty:hidden">
                  <ListaRecolhivel ids={details.checklist.map((item) => item.id)}>
                    {details.checklist.map((item, index) => (
                      <ItemRecolhivel className="flow-root" key={item.id}>
                        <div className="group mb-2 flex items-center gap-2.5 rounded-lg border border-border/70 bg-card/60 px-2.5 py-1.5 transition-colors focus-within:border-primary/50">
                          <Checkbox
                            aria-label={`Concluir ${item.titulo}`}
                            checked={item.concluido}
                            onCheckedChange={(checkedValue) =>
                              updateDetails({
                                checklist: details.checklist.map((row) =>
                                  row.id === item.id ? { ...row, concluido: checkedValue } : row,
                                ),
                              })
                            }
                            className="shrink-0"
                          />
                          <Input
                            aria-label={`Texto do item ${index + 1}`}
                            required
                            maxLength={200}
                            value={item.titulo}
                            onChange={(event) =>
                              updateDetails({
                                checklist: details.checklist.map((row) =>
                                  row.id === item.id ? { ...row, titulo: event.target.value } : row,
                                ),
                              })
                            }
                            className={` min-w-0 flex-1 text-sm ${
                              item.concluido ? 'text-muted-foreground line-through' : ''
                            }  `}
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Remover item ${item.titulo}`}
                            onClick={() =>
                              updateDetails({
                                checklist: details.checklist.filter((row) => row.id !== item.id),
                              })
                            }
                            className="opacity-60 transition-opacity hover:text-destructive group-hover:opacity-100"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </ItemRecolhivel>
                    ))}
                  </ListaRecolhivel>
                </div>

                <Surge gap={2} visivel={details.checklist.length < 100}>
                  <div className="flex items-center gap-2">
                    <Input
                      id="kb-new-checklist-item"
                      aria-label="Novo item do checklist"
                      maxLength={200}
                      placeholder="Adicionar item ao checklist…"
                      value={itemTitle}
                      onChange={(event) => setItemTitle(event.target.value)}
                      onKeyDown={(event) => addOnEnter(event, addItem)}
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="default"
                      disabled={!itemTitle.trim()}
                      onClick={addItem}
                      className="shrink-0 px-3"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Item
                    </Button>
                  </div>
                </Surge>
              </section>

              {/* Opções avançadas (Modelo, Fluxo, Links, Anexos, Recorrência, Automações) */}
              <div className="space-y-3 border-t border-border/70 pt-4">
                <div className="flex items-center justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setShowExtensions((open) => {
                        if (open) {
                          setHasExtensionDraft(false);
                        }

                        return !open;
                      })
                    }
                    className="gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                    {showExtensions ? 'Ocultar opções avançadas' : 'Mais opções'}
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${showExtensions ? 'rotate-180' : ''}`}
                      aria-hidden="true"
                    />
                  </Button>
                </div>

                <Surge className="space-y-4" gap={3} visivel={showExtensions}>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                    <Checkbox
                      checked={details.modelo === true}
                      onCheckedChange={(checkedValue) => updateDetails({ modelo: checkedValue })}
                    />
                    Salvar como modelo reutilizável
                  </label>
                  <CardFlowFields
                    cardId={card.id}
                    details={details}
                    onChange={updateDetails}
                    cards={[
                      ...cards,
                      ...(
                        latestCard?.dependenciasResolvidas ??
                        card.dependenciasResolvidas ??
                        []
                      ).filter((item) => !cards.some((existing) => existing.id === item.id)),
                    ]}
                    members={members}
                  />
                  <CardExtensions
                    details={details}
                    onChange={updateDetails}
                    columns={columns}
                    members={members}
                    authApi={authApi}
                    hideLegacyLead={hideLegacyLead}
                    onDraftChange={setHasExtensionDraft}
                  />
                </Surge>
              </div>
            </fieldset>
          </div>

          {/* Fora da rolagem: quem clica em Salvar vê o erro sem procurar. */}
          <Recolhivel aberto={Boolean(fieldError)} className="shrink-0">
            <div className="px-4 pb-3 pt-1 sm:px-6">
              <Alert variant="destructive" role="alert">
                {fieldError}
              </Alert>
            </div>
          </Recolhivel>

          <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-6 py-3.5">
            <TrocaDeConteudo
              chave={dirty ? 'alterado' : 'salvo'}
              className="flex items-center gap-2 text-xs text-muted-foreground"
              deslocar={false}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  dirty ? 'bg-[var(--warning)]' : 'bg-muted-foreground/40'
                }`}
                aria-hidden="true"
              />
              {dirty
                ? 'Alterações não salvas'
                : isNew
                  ? 'Preencha o título para criar'
                  : 'Nenhuma alteração pendente'}
            </TrocaDeConteudo>
            <div className="flex items-center gap-2">
              <Button type="button" variant="outline" disabled={busy} onClick={requestClose}>
                Cancelar
              </Button>
              <Button
                type="submit"
                loading={saving}
                loadingText={isNew ? 'Criando card…' : 'Salvando card…'}
                disabled={
                  busy || readOnly || changedElsewhere || !title.trim() || (!isNew && !dirty)
                }
              >
                {isNew ? (
                  <>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Criar card
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" aria-hidden="true" />
                    Salvar card
                  </>
                )}
              </Button>
            </div>
          </footer>
        </Form>

        {!isNew && (
          <aside
            className="min-w-0 space-y-6 border-t border-border bg-muted/25 p-4 sm:p-5 lg:min-h-0 lg:overflow-y-auto lg:border-l lg:border-t-0"
            aria-label="Conversa e ações do card"
          >
            <CardVinculo
              vinculo={card.vinculo}
              canLink={canLink && !readOnly}
              disabled={busy}
              onLink={onChangeLink}
              onUnlink={() => onChangeLink(null)}
            />
            <CardComments
              comments={comments}
              members={members}
              readOnly={readOnly}
              loading={commentsLoading}
              error={commentsError}
              submitting={commentSubmitting}
              busy={busy}
              canManage={canManage}
              userId={user?.id}
              onComment={onComment}
              onEdit={onEditComment}
              onDelete={onDeleteComment}
              onDraftChange={setHasCommentDraft}
            />
            <CardActivity
              cardId={card.id}
              authApi={authApi}
              columns={columns}
              revision={`${latestCard?.updatedAt}:${comments.map((comment) => comment.id).join(',')}`}
            />
            {!readOnly && (
              <div className="space-y-1.5 border-t border-border pt-4">
                <Button
                  variant="outline"
                  className="w-full justify-center"
                  loading={archiving}
                  loadingText="Arquivando…"
                  disabled={busy}
                  onClick={() => (dirty ? setPendingAction('archive') : onArchive())}
                >
                  <Archive className="h-4 w-4" aria-hidden="true" />
                  Arquivar card
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-full justify-center text-destructive hover:bg-destructive/10 hover:text-destructive"
                  disabled={busy}
                  onClick={onDelete}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Excluir card
                </Button>
              </div>
            )}
          </aside>
        )}
      </div>
    </EditorDialog>
  );
}
